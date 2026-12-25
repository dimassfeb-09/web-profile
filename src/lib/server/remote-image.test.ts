import { describe, expect, it, vi } from 'vitest';
import { Readable } from 'node:stream';
import type { IncomingMessage } from 'node:http';
import { fetchRemoteImage, isPublicAddress, parseRemoteImageUrl } from './remote-image';
import { MAX_FILE_SIZE } from '../upload';

const publicAddress = { address: '93.184.216.34', family: 4 };
const privateAddress = { address: '10.1.2.3', family: 4 };
const image = Buffer.from([0xff, 0xd8, 0xff, 0x00]);

function response(statusCode: number, headers: IncomingMessage['headers'], chunks: Buffer[] = []) {
	return Object.assign(Readable.from(chunks), { statusCode, headers }) as unknown as IncomingMessage;
}

describe('remote image destination policy', () => {
	it('allows globally routable addresses and rejects non-public ranges', () => {
		expect(isPublicAddress(publicAddress)).toBe(true);
		expect(isPublicAddress({ address: '2606:4700::1111', family: 6 })).toBe(true);
		for (const address of ['127.0.0.1', '10.1.2.3', '169.254.169.254', '100.64.0.1', '192.168.1.1', '198.18.0.1', '224.0.0.1']) {
			expect(isPublicAddress({ address, family: 4 })).toBe(false);
		}
		for (const address of ['::1', '::ffff:127.0.0.1', 'fc00::1', 'fe80::1', '2001:db8::1']) {
			expect(isPublicAddress({ address, family: 6 })).toBe(false);
		}
	});
	it('rejects literal IPs, credentials, unusual ports and non-HTTP protocols before DNS', () => {
		for (const url of [
			'http://127.0.0.1/x', 'http://[::1]/x', 'https://user:pass@example.com/x',
			'https://example.com:8443/x', 'file:///tmp/example.jpg'
		]) expect(() => parseRemoteImageUrl(url)).toThrow();
	});
	it('passes the vetted address to the connector and preserves the original URL', async () => {
		const resolve = vi.fn().mockResolvedValue([publicAddress]);
		const connect = vi.fn().mockResolvedValue(response(200, { 'content-type': 'image/jpeg' }, [image]));
		const result = await fetchRemoteImage('https://example.com/photo.jpg?size=1', { resolve, connect });
		expect(result.buffer).toEqual(image);
		expect(result.contentType).toBe('image/jpeg');
		expect(resolve).toHaveBeenCalledWith('example.com');
		expect(connect).toHaveBeenCalledWith(expect.objectContaining({ hostname: 'example.com' }), publicAddress, expect.any(AbortSignal));
	});
	it('blocks mixed public/private DNS results before connection', async () => {
		const connect = vi.fn();
		await expect(fetchRemoteImage('https://example.com/photo.jpg', {
			resolve: vi.fn().mockResolvedValue([publicAddress, privateAddress]), connect
		})).rejects.toThrow('non-public');
		expect(connect).not.toHaveBeenCalled();
	});
	it('validates every redirect destination before connecting', async () => {
		const resolve = vi.fn().mockResolvedValueOnce([publicAddress]).mockResolvedValueOnce([privateAddress]);
		const connect = vi.fn().mockResolvedValueOnce(response(302, { location: 'https://other.example.com/image.jpg' }));
		await expect(fetchRemoteImage('https://example.com/photo.jpg', { resolve, connect })).rejects.toThrow('non-public');
		expect(resolve).toHaveBeenCalledTimes(2);
		expect(connect).toHaveBeenCalledTimes(1);
	});
	it('blocks HTTPS downgrade, and revalidates a permitted HTTPS redirect', async () => {
		const resolve = vi.fn().mockResolvedValue([publicAddress]);
		const connect = vi.fn().mockResolvedValueOnce(response(302, { location: 'http://other.example.com/image.jpg' }));
		await expect(fetchRemoteImage('https://example.com/photo.jpg', { resolve, connect })).rejects.toThrow('downgrade');
		const good = vi.fn().mockResolvedValueOnce(response(302, { location: 'https://other.example.com/image.jpg' }))
			.mockResolvedValueOnce(response(200, { 'content-type': 'image/jpeg' }, [image]));
		await expect(fetchRemoteImage('https://example.com/photo.jpg', { resolve, connect: good })).resolves.toMatchObject({ buffer: image });
		expect(good).toHaveBeenCalledTimes(2);
	});
	it('rejects declared and streamed oversized images, even without content-length', async () => {
		const resolve = vi.fn().mockResolvedValue([publicAddress]);
		const big = vi.fn().mockResolvedValue(response(200, { 'content-type': 'image/jpeg', 'content-length': String(MAX_FILE_SIZE + 1) }));
		await expect(fetchRemoteImage('https://example.com/image.jpg', { resolve, connect: big })).rejects.toThrow('too large');
		const streamed = vi.fn().mockResolvedValue(response(200, { 'content-type': 'image/jpeg' }, [Buffer.alloc(MAX_FILE_SIZE), Buffer.alloc(1)]));
		await expect(fetchRemoteImage('https://example.com/image.jpg', { resolve, connect: streamed })).rejects.toThrow('too large');
	});
	it('rejects non-image responses and an already-aborted request', async () => {
		const resolve = vi.fn().mockResolvedValue([publicAddress]);
		const connect = vi.fn().mockResolvedValue(response(200, { 'content-type': 'text/html' }));
		await expect(fetchRemoteImage('https://example.com/image.jpg', { resolve, connect })).rejects.toThrow('Invalid remote image type');
		const controller = new AbortController();
		controller.abort();
		await expect(fetchRemoteImage('https://example.com/image.jpg', { resolve, connect, signal: controller.signal })).rejects.toThrow();
	});
});
