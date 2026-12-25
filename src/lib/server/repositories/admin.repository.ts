import pool from '$lib/db';

export interface AdminData {
	id: number;
	email: string;
	password?: string;
	role?: string;
}

export class AdminRepository {
	static async findByEmail(email: string): Promise<AdminData | null> {
		const query =
			'SELECT id, email, password, role FROM admins WHERE LOWER(email) = LOWER($1) LIMIT 1';
		const { rows } = await pool.query(query, [email]);
		return rows[0] || null;
	}
}
