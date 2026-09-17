import { db } from '../db';
import { User } from '../types';

export class UserRepository {
  findByUsername(username: string): User | null {
    const stmt = db.prepare('SELECT * FROM users WHERE username = ? AND is_active = 1');
    const user = stmt.get(username) as User | undefined;
    return user || null;
  }

  findById(id: number): User | null {
    const stmt = db.prepare('SELECT * FROM users WHERE id = ? AND is_active = 1');
    const user = stmt.get(id) as User | undefined;
    return user || null;
  }

  findAll(): User[] {
    const stmt = db.prepare('SELECT id, username, full_name, role, is_active, created_at FROM users WHERE is_active = 1 ORDER BY id ASC');
    return stmt.all() as User[];
  }
}
