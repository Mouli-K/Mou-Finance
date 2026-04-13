import Fuse from 'fuse.js';

import type { Category, CategoryAlias, Transaction } from '@/domain/models';

interface Suggestion {
  categoryId: string;
  name: string;
  score: number;
  reason: string;
}

export function suggestCategories(
  query: string,
  direction: 'expense' | 'income',
  categories: Category[],
  aliases: CategoryAlias[],
  recentTransactions: Transaction[],
  limit = 5,
) {
  const normalized = query.trim().toLowerCase();
  const scopedCategories = categories.filter((category) => category.kind === direction);
  const fuse = new Fuse(
    [
      ...scopedCategories.map((category) => ({
        categoryId: category.id,
        name: category.name,
        alias: category.name,
        scoreBoost: 16,
      })),
      ...aliases.map((alias) => {
        const category = scopedCategories.find((entry) => entry.id === alias.categoryId);
        return {
          categoryId: alias.categoryId,
          name: category?.name ?? alias.alias,
          alias: alias.alias,
          scoreBoost: 32,
        };
      }),
      ...recentTransactions
        .filter((transaction) => transaction.direction === direction)
        .map((transaction) => ({
          categoryId: transaction.categoryId,
          name: transaction.categoryName,
          alias: transaction.description,
          scoreBoost: 24,
        })),
    ],
    {
      keys: ['name', 'alias'],
      threshold: 0.42,
      ignoreLocation: true,
    },
  );

  if (!normalized) {
    return scopedCategories.slice(0, limit).map((category) => ({
      categoryId: category.id,
      name: category.name,
      score: 0,
      reason: 'default',
    }));
  }

  const suggestions = new Map<string, Suggestion>();

  for (const alias of aliases) {
    if (normalized.includes(alias.alias.toLowerCase())) {
      const category = scopedCategories.find((entry) => entry.id === alias.categoryId);
      if (!category) {
        continue;
      }

      suggestions.set(category.id, {
        categoryId: category.id,
        name: category.name,
        score: 100 - normalized.indexOf(alias.alias.toLowerCase()),
        reason: `alias:${alias.alias}`,
      });
    }
  }

  for (const transaction of recentTransactions) {
    if (transaction.direction !== direction) {
      continue;
    }

    const haystack = transaction.description.toLowerCase();
    if (!haystack.includes(normalized) && !normalized.includes(haystack)) {
      continue;
    }

    const category = scopedCategories.find((entry) => entry.id === transaction.categoryId);
    if (!category) {
      continue;
    }

    const previous = suggestions.get(category.id);
    const score = 80 - Math.abs(haystack.length - normalized.length);
    if (!previous || previous.score < score) {
      suggestions.set(category.id, {
        categoryId: category.id,
        name: category.name,
        score,
        reason: `recent:${transaction.description}`,
      });
    }
  }

  for (const category of scopedCategories) {
    const name = category.name.toLowerCase();
    if (name.includes(normalized) || normalized.includes(name)) {
      const previous = suggestions.get(category.id);
      const score = 60 - Math.abs(name.length - normalized.length);
      if (!previous || previous.score < score) {
        suggestions.set(category.id, {
          categoryId: category.id,
          name: category.name,
          score,
          reason: 'name-match',
        });
      }
    }
  }

  for (const match of fuse.search(normalized, { limit })) {
    const previous = suggestions.get(match.item.categoryId);
    const score = Math.round((1 - (match.score ?? 0.5)) * 50) + match.item.scoreBoost;
    if (!previous || previous.score < score) {
      suggestions.set(match.item.categoryId, {
        categoryId: match.item.categoryId,
        name: match.item.name,
        score,
        reason: `fuse:${match.item.alias}`,
      });
    }
  }

  return [...suggestions.values()]
    .sort((left, right) => right.score - left.score)
    .slice(0, limit);
}
