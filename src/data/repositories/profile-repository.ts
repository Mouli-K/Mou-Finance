import { DatabaseClient } from '@/data/database/client';
import type { UserProfile } from '@/domain/models';
import { optionalString, requiredString } from '@/data/repositories/helpers';

export interface CreateProfileInput {
  name: string;
  email: string;
  avatarUrl?: string;
  passwordHash: string;
  passwordSalt: string;
  defaultCurrency: 'INR';
}

export class ProfileRepository {
  constructor(private readonly client: DatabaseClient) {}

  async getProfile() {
    const rows = await this.client.query('SELECT * FROM user_profile WHERE id = ?', ['primary']);
    if (rows.length === 0) {
      return null;
    }

    return mapProfile(rows[0]);
  }

  async createProfile(input: CreateProfileInput) {
    const now = new Date().toISOString();
    await this.client.run(
      `
      INSERT INTO user_profile (
        id, name, email, avatar_url, password_hash, password_salt, default_currency, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      ['primary', input.name, input.email, input.avatarUrl || null, input.passwordHash, input.passwordSalt, input.defaultCurrency, now, now],
    );

    return this.getProfile();
  }

  async updateProfile(values: Pick<UserProfile, 'name' | 'email' | 'avatarUrl' | 'defaultCurrency'>) {
    const now = new Date().toISOString();
    await this.client.run(
      'UPDATE user_profile SET name = ?, email = ?, avatar_url = ?, default_currency = ?, updated_at = ? WHERE id = ?',
      [values.name, values.email, values.avatarUrl || null, values.defaultCurrency, now, 'primary'],
    );
    return this.getProfile();
  }
}

function mapProfile(row: Record<string, string | number | null>): UserProfile {
  return {
    id: 'primary',
    name: requiredString(row, 'name'),
    email: requiredString(row, 'email'),
    avatarUrl: optionalString(row, 'avatar_url'),
    passwordHash: requiredString(row, 'password_hash'),
    passwordSalt: requiredString(row, 'password_salt'),
    defaultCurrency: 'INR',
    createdAt: requiredString(row, 'created_at'),
    updatedAt: requiredString(row, 'updated_at'),
  };
}
