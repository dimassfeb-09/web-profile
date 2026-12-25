import { lookup } from 'node:dns/promises';
import { request as httpRequest, type IncomingMessage } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { BlockList, isIP } from 'node:net';
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE } from '../upload';

type Address = { address: string; family: number };
type Resolve = (hostname: string) => Promise<Address[]>;
type Connect = (url: URL, address: Address, signal: AbortSignal) => Promise<IncomingMessage>;

const blockedV4 = new BlockList();
for (const [address, prefix] of [
	['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
	['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24],
	['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
	['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]
] as const) blockedV4.addSubnet(address, prefix, 'ipv4');

const globalV6 = new BlockList();
globalV6.addSubnet('2000::', 3, 'ipv6');
const blockedV6 = new BlockList();
for (const [address, prefix] of [
	['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]
] as const) blockedV6.addSubnet(address, prefix, 'ipv6');

export function isPublicAddress(address: Address): boolean {
	const family = isIP(address.address);
	if (family !== address.family) return false;
	if (family === 4) return !blockedV4.check(address.address, 'ipv4');
	if (family === 6) return globalV6.check(address.address, 'ipv6') && !blockedV6.check(address.address, 'ipv6');
	return false;
}

export function parseRemoteImageUrl(raw: string): URL {
	const url = new URL(raw);
	const hostname = url.hostname.replace(/\.$/, '');
	if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port ||
		!hostname.includes('.') || isIP(hostname) || hostname.startsWith('[')) {
		throw new Error('Image URL must use a public HTTP(S) hostname and standard port');
	}
	url.hostname = hostname;
	url.hash = '';
	return url;
}

function abortable<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
	signal.throwIfAborted();
	return new Promise((resolve, reject) => {
		const abort = () => reject(signal.reason);
		signal.addEventListener('abort', abort, { once: true });
		promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
	});
}

// Connect to the vetted address itself, never resolve the hostname again in the
// HTTP client. Preserve the original Host header and TLS server name so HTTPS
// still verifies the certificate for the URL's domain.
const connectPinned: Connect = (url, address, signal) => new Promise((resolve, reject) => {
	const secure = url.protocol === 'https:';
	const request = secure ? httpsRequest : httpRequest;
	const req = request({
		hostname: address.address,
		family: address.family,
		port: secure ? 443 : 80,
		path: url.pathname + url.search,
		method: 'GET',
		agent: false,
		signal,
		headers: { host: url.host, accept: ALLOWED_MIME_TYPES.join(', '), 'accept-encoding': 'identity' },
		...(secure ? { servername: url.hostname, rejectUnauthorized: true } : {})
	}, resolve);
	req.on('error', reject);
	req.end();
});

export async function fetchRemoteImage(raw: string, deps: {
	resolve?: Resolve;
	connect?: Connect;
	signal?: AbortSignal;
} = {}): Promise<{ buffer: Buffer; contentType: string }> {
	const resolve = deps.resolve ?? ((hostname) => lookup(hostname, { all: true, verbatim: true }));
	const connect = deps.connect ?? connectPinned;
	const signal = deps.signal ?? AbortSignal.timeout(8_000);
	let current = parseRemoteImageUrl(raw);

	for (let hop = 0; hop <= 3; hop++) {
		signal.throwIfAborted();
		const addresses = await abortable(resolve(current.hostname), signal);
		if (!addresses.length || addresses.some((address) => !isPublicAddress(address))) {
			throw new Error('Image host resolves to a non-public address');
		}
		const response = await connect(current, addresses[0], signal);
		try {
			if ([301, 302, 303, 307, 308].includes(response.statusCode ?? 0)) {
				const location = response.headers.location;
				if (!location || hop === 3) throw new Error('Invalid or excessive image redirects');
				const next = parseRemoteImageUrl(new URL(location, current).toString());
				if (current.protocol === 'https:' && next.protocol !== 'https:') throw new Error('HTTPS downgrade rejected');
				current = next;
				continue;
			}
			if (response.statusCode !== 200) throw new Error('Unable to fetch remote image');
			const contentType = response.headers['content-type']?.split(';')[0].trim().toLowerCase() ?? '';
			if (!ALLOWED_MIME_TYPES.includes(contentType)) throw new Error('Invalid remote image type');
			if (response.headers['content-encoding'] && response.headers['content-encoding'] !== 'identity') {
				throw new Error('Encoded remote image responses are not supported');
			}
			const length = Number(response.headers['content-length']);
			if (Number.isFinite(length) && length > MAX_FILE_SIZE) throw new Error('Image too large (max 5MB)');
			const chunks: Buffer[] = [];
			let total = 0;
			for await (const chunk of response) {
				signal.throwIfAborted();
				const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
				total += buffer.length;
				if (total > MAX_FILE_SIZE) throw new Error('Image too large (max 5MB)');
				chunks.push(buffer);
			}
			return { buffer: Buffer.concat(chunks, total), contentType };
		} finally {
			response.destroy();
		}
	}
	throw new Error('Too many image redirects');
}
