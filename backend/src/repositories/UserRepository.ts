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

  findByEmail(email: string): User | null {
    const stmt = db.prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?) AND is_active = 1');
    const user = stmt.get(email.trim()) as User | undefined;
    return user || null;
  }

  updateProfile(id: number, data: { fullName: string; email?: string | null; phone?: string | null; profilePicture?: string | null }): User {
    const stmt = db.prepare(`
      UPDATE users 
      SET full_name = ?, email = ?, phone = ?, profile_picture = ?
      WHERE id = ?
    `);
    stmt.run(data.fullName.trim(), data.email?.trim() || null, data.phone?.trim() || null, data.profilePicture || null, id);
    const updated = this.findById(id);
    if (!updated) throw new Error('User not found after update');
    return updated;
  }

  setResetToken(userId: number, token: string, expires: string): void {
    const stmt = db.prepare('UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE id = ?');
    stmt.run(token, expires, userId);
  }

  findByResetToken(token: string): User | null {
    const stmt = db.prepare("SELECT * FROM users WHERE reset_token = ? AND reset_token_expires > datetime('now') AND is_active = 1");
    const user = stmt.get(token) as User | undefined;
    return user || null;
  }

  updatePassword(userId: number, passwordHash: string): void {
    const stmt = db.prepare('UPDATE users SET password_hash = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?');
    stmt.run(passwordHash, userId);
  }

  findAll(): User[] {
    const stmt = db.prepare('SELECT id, username, full_name, role, email, phone, profile_picture, is_active, created_at FROM users WHERE is_active = 1 ORDER BY id ASC');
    return stmt.all() as User[];
  }
}
