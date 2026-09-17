import { db } from '../db';
import { Customer } from '../types';

export class CustomerRepository {
  findAll(): Customer[] {
    const stmt = db.prepare('SELECT * FROM customers ORDER BY name ASC');
    return stmt.all() as Customer[];
  }

  findById(id: number): Customer | null {
    const stmt = db.prepare('SELECT * FROM customers WHERE id = ?');
    const customer = stmt.get(id) as Customer | undefined;
    return customer || null;
  }

  findByPhone(phone: string): Customer | null {
    const stmt = db.prepare('SELECT * FROM customers WHERE phone = ?');
    const customer = stmt.get(phone) as Customer | undefined;
    return customer || null;
  }

  create(data: { name: string; phone?: string | null; email?: string | null }, dbInstance = db): Customer {
    const stmt = dbInstance.prepare(`
      INSERT INTO customers (name, phone, email)
      VALUES (?, ?, ?)
    `);

    const result = stmt.run(data.name, data.phone || null, data.email || null);
    const id = Number(result.lastInsertRowid);
    return dbInstance.prepare('SELECT * FROM customers WHERE id = ?').get(id) as Customer;
  }
}
