import { DatabaseClient } from '@/data/database/client';
import { seededCategories, seededCategoryAliases } from '@/domain/constants';
import type { Category, CategoryAlias } from '@/domain/models';
import { optionalString, requiredString } from '@/data/repositories/helpers';

export class CategoriesRepository {
  constructor(private readonly client: DatabaseClient) {}

  async ensureSeeded() {
    const existing = await this.client.query('SELECT COUNT(*) AS count FROM categories');
    const total = Number(existing[0]?.count ?? 0);
    if (total > 0) {
      return;
    }

    await this.client.transaction(async () => {
      for (const category of seededCategories) {
        await this.client.run(
          'INSERT INTO categories(id, name, kind, color, icon, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [category.id, category.name, category.kind, category.color, category.icon, category.createdAt, category.updatedAt],
        );
      }

      for (const alias of seededCategoryAliases) {
        await this.client.run(
          'INSERT INTO category_aliases(id, category_id, alias, created_at) VALUES (?, ?, ?, ?)',
          [alias.id, alias.categoryId, alias.alias, alias.createdAt],
        );
      }
    });
  }

  async listCategories() {
    const rows = await this.client.query('SELECT * FROM categories ORDER BY name ASC');
    return rows.map<Category>((row) => ({
      id: requiredString(row, 'id'),
      name: requiredString(row, 'name'),
      kind: requiredString(row, 'kind') as Category['kind'],
      color: requiredString(row, 'color'),
      icon: requiredString(row, 'icon'),
      createdAt: requiredString(row, 'created_at'),
      updatedAt: requiredString(row, 'updated_at'),
    }));
  }

  async listAliases() {
    const rows = await this.client.query('SELECT * FROM category_aliases ORDER BY alias ASC');
    return rows.map<CategoryAlias>((row) => ({
      id: requiredString(row, 'id'),
      categoryId: requiredString(row, 'category_id'),
      alias: requiredString(row, 'alias'),
      createdAt: requiredString(row, 'created_at'),
    }));
  }

  async addAlias(categoryId: string, alias: string) {
    await this.client.run(
      'INSERT INTO category_aliases(id, category_id, alias, created_at) VALUES (?, ?, ?, ?)',
      [crypto.randomUUID(), categoryId, alias.toLowerCase(), new Date().toISOString()],
    );
  }

  async findCategoryName(categoryId: string) {
    const rows = await this.client.query('SELECT name FROM categories WHERE id = ?', [categoryId]);
    return optionalString(rows[0] ?? {}, 'name');
  }
}
