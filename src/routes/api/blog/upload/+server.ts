import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { requireAuth } from '$lib/auth';
import { StorageService } from '$lib/server/services/storage.service';
import { BlogImageRepository } from '$lib/server/repositories/blog_image.repository';
import { BlogRepository } from '$lib/server/repositories/blog.repository';
import { v4 as uuidv4 } from 'uuid';
import sharp from 'sharp';
import { validateUploadFile } from '$lib/upload';

const AVIF_QUALITY = 65;
const MAX_DIMENSION = 1920;

export const POST: RequestHandler = async ({ request, cookies }) => {
	try {
		await requireAuth(cookies);

		const formData = await request.formData();
		const file = formData.get('file');
		const blogId = formData.get('blogId') as string;

		if (!file || !(file instanceof File) || !blogId) {
			return json({ message: 'Missing file or blogId' }, { status: 400 });
		}

		// blogId becomes a storage path prefix; keep it to a safe slug/uuid shape.
		if (!/^[A-Za-z0-9_-]{1,64}$/.test(blogId)) {
			return json({ message: 'Invalid blogId' }, { status: 400 });
		}

		const buffer = Buffer.from(await file.arrayBuffer());

		// MIME allowlist + size + magic bytes (client-declared type alone is not trusted).
		const validationError = validateUploadFile(buffer, file.type, file.size);
		if (validationError) {
			return json({ message: validationError }, { status: 400 });
		}
		const imageId = uuidv4();

		// ── Convert to AVIF ──────────────────────────────────────
		// No fallback to the original bytes: if sharp cannot decode it, it is
		// not a valid image and must not reach storage.
		let avifBuffer: Buffer;
		try {
			avifBuffer = await sharp(buffer, { limitInputPixels: 25_000_000 })
				.resize(MAX_DIMENSION, MAX_DIMENSION, { fit: 'inside', withoutEnlargement: true })
				.avif({ quality: AVIF_QUALITY, effort: 2, chromaSubsampling: '4:2:0' })
				.toBuffer();
		} catch (err) {
			console.error('[Blog Upload] Image decode/AVIF conversion failed:', err);
			return json({ message: 'Invalid image file' }, { status: 400 });
		}
		const extension = 'avif';
		const contentType = 'image/avif';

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
		return json({ message: 'Internal Server Error' }, { status: 500 });
	}
};
