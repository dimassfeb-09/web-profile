import pool from '$lib/db';

export interface ProjectData {
	id?: string;
	title: string;
	description: string;
	image_url: string;
	features: string[];
	link_url: string;
	link_text: string;
	// Detail fields
	slug?: string;
	long_description?: string | null;
	tech_stack?: string[];
	screenshots?: string[];
	status?: string;
	date?: string | Date | null;
	external_links?: Record<string, string> | null;
	image_hash?: string | null;
	categories?: string[] | null;
	created_at?: Date;
}

export interface ProjectRepositoryPort {
	findAll(sort?: 'newest' | 'oldest', limit?: number, offset?: number): Promise<ProjectData[]>;
	findById(id: string): Promise<ProjectData | null>;
	findBySlug(slug: string): Promise<ProjectData | null>;
	create(data: ProjectData): Promise<ProjectData>;
	update(id: string, data: Partial<ProjectData>): Promise<ProjectData | null>;
	delete(id: string): Promise<boolean>;
}

export const projectRepository: ProjectRepositoryPort = {
	async findAll(sort: 'newest' | 'oldest' = 'newest', limit?: number, offset?: number): Promise<ProjectData[]> {
		const order = sort === 'oldest' ? 'ASC' : 'DESC';
		// "Newest" means latest completion date, not latest CMS entry: a project
		// entered today (e.g. eFilm, completed 2022) must not outrank one
		// finished in 2026. Rows without a date fall back to created_at.
		let query = `SELECT * FROM projects ORDER BY COALESCE(date, created_at) ${order}, id ${order}`;
		const values: unknown[] = [];

		if (limit !== undefined) {
			query += ` LIMIT $${values.length + 1}`;
			values.push(limit);
		}
		if (offset !== undefined) {
			query += ` OFFSET $${values.length + 1}`;
			values.push(Math.min(10_000, Math.max(0, Math.floor(offset) || 0)));
		}

		const { rows } = await pool.query(query, values);
		return rows;
	},

	async findById(id: string): Promise<ProjectData | null> {
		const { rows } = await pool.query('SELECT * FROM projects WHERE id = $1', [id]);
		return rows[0] || null;
	},

	async findBySlug(slug: string): Promise<ProjectData | null> {
		const { rows } = await pool.query('SELECT * FROM projects WHERE slug = $1', [slug]);
		return rows[0] || null;
	},

	async create(data: ProjectData): Promise<ProjectData> {
		const query = `
      INSERT INTO projects (
        title, description, image_url, features, link_url, link_text,
        slug, long_description, tech_stack, screenshots, status, date, external_links, image_hash, categories
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      RETURNING *
    `;
		const values = [
			data.title,
			data.description,
			data.image_url,
			data.features,
			data.link_url,
			data.link_text,
			data.slug || null,
			data.long_description || null,
			data.tech_stack || [],
			data.screenshots || [],
			data.status || 'completed',
			data.date || null,
			data.external_links ? JSON.stringify(data.external_links) : null,
			data.image_hash || null,
			data.categories || [],
		];
		const { rows } = await pool.query(query, values);
		return rows[0];
	},

	async update(id: string, data: Partial<ProjectData>): Promise<ProjectData | null> {
		const query = `
      UPDATE projects 
      SET 
        title = $1, description = $2, image_url = $3, features = $4,
        link_url = $5, link_text = $6, slug = $7, long_description = $8,
        tech_stack = $9, screenshots = $10, status = $11, date = $12,
        external_links = $13, image_hash = $14, categories = $15
      WHERE id = $16
      RETURNING *
    `;
		const values = [
			data.title,
			data.description,
			data.image_url,
			data.features,
			data.link_url,
			data.link_text,
			data.slug || null,
			data.long_description || null,
			data.tech_stack || [],
			data.screenshots || [],
			data.status || 'completed',
			data.date || null,
			data.external_links ? JSON.stringify(data.external_links) : null,
			data.image_hash || null,
			data.categories || [],
			id,
		];
		const { rows } = await pool.query(query, values);
		return rows[0] || null;
	},

	async delete(id: string): Promise<boolean> {
		const { rowCount } = await pool.query('DELETE FROM projects WHERE id = $1', [id]);
		return (rowCount ?? 0) > 0;
	},
};
