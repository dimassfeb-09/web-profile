export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
export const ALLOWED_BUCKETS = ['projects', 'achievements', 'certificates', 'project-screenshots'];

const MAGIC_BYTES: Record<string, number[][]> = {
	'image/jpeg': [[0xff, 0xd8, 0xff]],
	'image/png': [[0x89, 0x50, 0x4e, 0x47]],
	'image/gif': [[0x47, 0x49, 0x46, 0x38]],
};

const ascii = (buffer: Uint8Array, start: number, end: number) =>
	String.fromCharCode(...buffer.slice(start, end));

export function validateMagicBytes(buffer: Uint8Array, mimeType: string): boolean {
	if (mimeType === 'image/webp') {
		// RIFF container with WEBP form type at offset 8.
		return buffer.length >= 12 && ascii(buffer, 0, 4) === 'RIFF' && ascii(buffer, 8, 12) === 'WEBP';
	}
	if (mimeType === 'image/avif') {
		// ISO-BMFF ftyp box with an AVIF brand.
		return (
			buffer.length >= 12 &&
			ascii(buffer, 4, 8) === 'ftyp' &&
			['avif', 'avis', 'mif1', 'msf1'].includes(ascii(buffer, 8, 12))
		);
	}
	const signatures = MAGIC_BYTES[mimeType];
	if (!signatures) return false;

	for (const sig of signatures) {
		const matches = sig.every((byte, i) => buffer[i] === byte);
		if (matches) return true;
	}
	return false;
}

/** Returns an error message when the file is rejected, otherwise null. */
export function validateUploadFile(buffer: Uint8Array, mimeType: string, size: number): string | null {
	if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
		return 'Invalid file type';
	}
	if (size > MAX_FILE_SIZE) {
		return 'File too large (max 5MB)';
	}
	if (!validateMagicBytes(buffer, mimeType)) {
		return 'Invalid file content - file may be corrupted or disguised';
	}
	return null;
}

export function isValidBucket(bucketName: string): boolean {
	return ALLOWED_BUCKETS.includes(bucketName);
}