import { describe, expect, it } from 'vitest';

import { seededCategories, seededCategoryAliases } from '@/domain/constants';
import { suggestCategories } from '@/domain/services/category-suggestion';

describe('category suggestions', () => {
  it('prefers alias and fuzzy matches for expense descriptions', () => {
    const suggestions = suggestCategories(
      'Uber airport ride',
      'expense',
      seededCategories,
      seededCategoryAliases,
      [],
      3,
    );

    expect(suggestions[0]?.name).toBe('Travel');
  });
});
