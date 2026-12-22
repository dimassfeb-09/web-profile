import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { requireAuth } from '$lib/auth';
import { StorageService } from '$lib/server/services/storage.service';
import { BlogImageRepository } from '$lib/server/repositories/blog_image.repository';
import { BlogRepository } from '$lib/server/repositories/blog.repository';
import { v4 as uuidv4 } from 'uuid';
import sharp from 'sharp';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const AVIF_QUALITY = 65;

export const POST: RequestHandler = async ({ request, cookies }) => {
	try {
		await requireAuth(cookies);

		const formData = await request.formData();
		const file = formData.get('file');
		const blogId = formData.get('blogId') as string;

		if (!file || !(file instanceof File) || !blogId) {
			return json({ message: 'Missing file or blogId' }, { status: 400 });
		}

		if (!ALLOWED_MIME_TYPES.includes(file.type)) {
			return json({ message: 'Invalid file type' }, { status: 400 });
		}

		if (file.size > MAX_FILE_SIZE) {
			return json({ message: 'File too large (max 5MB)' }, { status: 400 });
		}

		const buffer = Buffer.from(await file.arrayBuffer());
		const imageId = uuidv4();

		// ── Convert to AVIF ──────────────────────────────────────
		let avifBuffer: Buffer;
		let extension = 'avif';
		let contentType = 'image/avif';

		try {
			avifBuffer = await sharp(buffer)
				.avif({ quality: AVIF_QUALITY, effort: 6, chromaSubsampling: '4:2:0' })
				.toBuffer();
		} catch (err) {
			console.error('[Blog Upload] AVIF conversion failed, using original:', err);
			avifBuffer = buffer;
			const MIME_TO_EXT: Record<string, string> = {
				'image/jpeg': 'jpg',
				'image/png': 'png',
				'image/webp': 'webp',
				'image/gif': 'gif',
				'image/avif': 'avif'
			};
			extension = MIME_TO_EXT[file.type] || 'webp';
			contentType = file.type || 'image/webp';
		}

		const filePath = `${blogId}/${imageId}.${extension}`;
		const publicUrl = await StorageService.uploadFile(filePath, avifBuffer, contentType);

		const existingBlog = await BlogRepository.findById(blogId);
		if (!existingBlog) {
			await BlogRepository.create({
				id: blogId,
				title: 'Draft Post',
				slug: `draft-${blogId}`,
				content: {},
				is_published: false
			});
		}

		await BlogImageRepository.create({
			blog_id: blogId,
			file_path: filePath,
			storage_url: publicUrl,
			status: 'unused'
		});

		const originalKB = (buffer.length / 1024).toFixed(1);
		const avifKB = (avifBuffer.length / 1024).toFixed(1);
		const savings = ((1 - avifBuffer.length / buffer.length) * 100).toFixed(0);
		console.log(`[Blog Upload] ${file.name} → ${extension.toUpperCase()} (${originalKB}KB → ${avifKB}KB, -${savings}%)`);

		return json({ url: publicUrl, id: imageId, format: extension });
	} catch (error) {
		if (error instanceof Error && error.message === 'UNAUTHORIZED') {
			return json({ message: 'Unauthorized' }, { status: 401 });
		}
		console.error('Blog Upload Error:', error);
		return json(
			{ message: error instanceof Error ? error.message : 'Internal Server Error' },
			{ status: 500 }
		);
	}
};
