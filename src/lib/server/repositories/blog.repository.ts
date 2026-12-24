import pool from '$lib/db';
import type { JSONContent } from '@tiptap/core';

export interface BlogData {
  id: string;
  title: string;
  slug: string;
  excerpt?: string;
  content: JSONContent;
  is_published: boolean;
  published_at?: Date;
  created_at?: Date;
  updated_at?: Date;
  rank?: number;
}

export type BlogSummary = Pick<BlogData, "id" | "title" | "slug" | "excerpt" | "published_at">;

export class BlogRepository {
  static async findPublishedPage(page: number, pageSize: number): Promise<BlogSummary[]> {
    const { rows } = await pool.query(`
      SELECT id, title, slug, excerpt, published_at
      FROM blogs WHERE is_published = true
      ORDER BY published_at DESC NULLS LAST, id DESC
      LIMIT $1 OFFSET $2
    `, [pageSize + 1, (page - 1) * pageSize]);
    return rows;
  }

  static async findLatestPublishedSummaries(): Promise<BlogSummary[]> {
    const { rows } = await pool.query(`
      SELECT id, title, slug, excerpt, published_at
      FROM blogs
      WHERE is_published = true
      ORDER BY published_at DESC, id DESC
      LIMIT 3
    `);
    return rows;
  }

  static async findAll(options: { 
    onlyPublished?: boolean; 
    cursor?: Date | string | null; 
    limit?: number;
    sort?: 'newest' | 'oldest';
    search?: string;
  } = {}): Promise<BlogData[]> {
    const { 
      onlyPublished = false, 
      cursor, 
      limit = 9, 
      sort = 'newest',
      search = ''
    } = options;
    
    const conditions: string[] = [];
    const values: unknown[] = [];
    let i = 1;

    if (onlyPublished) {
      conditions.push(`is_published = true`);
    }

    if (search) {
      conditions.push(`(title ILIKE $${i} OR slug ILIKE $${i})`);
      values.push(`%${search}%`);
      i++;
    }

    const timestampColumn = onlyPublished ? 'published_at' : 'created_at';
    
    if (cursor) {
      const operator = sort === 'oldest' ? '>' : '<';
      // Use tuple comparison for stable cursor pagination if possible, 
      // but for simplicity and compatibility, we stick to timestamp for now.
      // However, we ensure the placeholder index is correct.
      conditions.push(`${timestampColumn} ${operator} $${i++}`);
      values.push(cursor);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderBy = `ORDER BY ${timestampColumn} ${sort === 'oldest' ? 'ASC' : 'DESC'}, id ${sort === 'oldest' ? 'ASC' : 'DESC'}`;
    
    const limitPlaceholder = `$${i++}`;
    // Hard cap regardless of caller: a huge limit must never reach SQL.
    values.push(Math.min(50, Math.max(1, Math.floor(limit) || 9)));
    
    const query = `
      SELECT * FROM blogs 
      ${whereClause}
      ${orderBy}
      LIMIT ${limitPlaceholder}
    `;

    const { rows } = await pool.query(query, values);
    return rows;
  }

  static async findRelated(
    currentSlug: string,
    limit: number = 3
  ): Promise<BlogData[]> {
    const query = `
      WITH source AS (
        -- Get the title and excerpt of the current article to use as our search query
        SELECT title, excerpt
        FROM   blogs
        WHERE  slug = $1
          AND  is_published = true
        LIMIT  1
      )
      SELECT
        b.id,
        b.title,
        b.slug,
        b.excerpt,
        b.published_at,
        b.created_at,
        b.updated_at,
        ts_rank(b.search_vector, plainto_tsquery('english', source.title || ' ' || COALESCE(source.excerpt, ''))) AS rank
      FROM   blogs b, source
      WHERE  b.is_published  = true
        AND  b.slug          <> $1
        AND  b.search_vector @@ plainto_tsquery('english', source.title || ' ' || COALESCE(source.excerpt, ''))
      ORDER BY rank DESC, b.published_at DESC
      LIMIT  $2
    `;

    const { rows } = await pool.query(query, [currentSlug, limit]);
    return rows;
  }

  static async findById(id: string): Promise<BlogData | null> {
    const query = 'SELECT * FROM blogs WHERE id = $1';
    const { rows } = await pool.query(query, [id]);
    return rows[0] || null;
  }

  static async findBySlug(slug: string): Promise<BlogData | null> {
    const query = 'SELECT * FROM blogs WHERE slug = $1';
    const { rows } = await pool.query(query, [slug]);
    return rows[0] || null;
  }

  static async create(data: BlogData): Promise<BlogData> {
    const query = `
      INSERT INTO blogs (id, title, slug, excerpt, content, is_published, published_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        slug = EXCLUDED.slug,
        excerpt = EXCLUDED.excerpt,
        content = EXCLUDED.content,
        is_published = EXCLUDED.is_published,
        published_at = EXCLUDED.published_at,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `;
    const rawContent = typeof data.content === 'string' ? data.content : JSON.stringify(data.content ?? {});
    const values = [
      data.id,
      data.title,
      data.slug,
      data.excerpt || null,
      rawContent,
      data.is_published,
      data.is_published ? new Date() : null
    ];
    // ponytail: explicit ::jsonb agar pg tidak simpan "[object Object]"
    const castQuery = query.replace(/\$5(?![0-9])/, '$5::jsonb');
    const { rows } = await pool.query(castQuery, values);
    return rows[0];
  }

  static async update(id: string, data: Partial<BlogData>): Promise<BlogData | null> {
    const { rows: currentRows } = await pool.query('SELECT is_published FROM blogs WHERE id = $1', [id]);
    const wasPublished = currentRows[0]?.is_published;

    // Build dynamic update query
    const fields: string[] = [];
    const values: unknown[] = [];
    let i = 1;

    if (data.title !== undefined) { fields.push(`title = $${i++}`); values.push(data.title); }
    if (data.slug !== undefined) { fields.push(`slug = $${i++}`); values.push(data.slug); }
    if (data.excerpt !== undefined) { fields.push(`excerpt = $${i++}`); values.push(data.excerpt); }
    if (data.content !== undefined) { fields.push(`content = $${i++}::jsonb`); values.push(typeof data.content === 'string' ? data.content : JSON.stringify(data.content)); }
    if (data.is_published !== undefined) { 
      fields.push(`is_published = $${i++}`); 
      values.push(data.is_published);
      if (data.is_published && !wasPublished) {
        fields.push(`published_at = $${i++}`);
        values.push(new Date());
      }
    }

    if (fields.length === 0) return this.findById(id);

    // ponytail: selalu bump updated_at agar cache & sort konsisten tanpa trigger DB
    fields.push(`updated_at = CURRENT_TIMESTAMP`);

    values.push(id);
    const query = `
      UPDATE blogs 
      SET ${fields.join(', ')} 
      WHERE id = $${i} 
      RETURNING *
    `;
    
    const { rows } = await pool.query(query, values);
    return rows[0] || null;
  }

  static async delete(id: string): Promise<boolean> {
    const query = 'DELETE FROM blogs WHERE id = $1';
    const { rowCount } = await pool.query(query, [id]);
    return (rowCount ?? 0) > 0;
  }
}
