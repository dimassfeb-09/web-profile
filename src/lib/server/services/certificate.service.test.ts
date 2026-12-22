import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createCertificateService, type CertificateRepositoryPort } from './certificate.service';
import { NotFoundError } from '$lib/server/errors';
import type { CertificateData } from '$lib/server/repositories/certificate.repository';
import * as cache from '$lib/cache';

vi.mock('$lib/cache', () => ({
	cached: vi.fn((_key: string, fn: () => Promise<unknown>) => fn()),
	revalidateTag: vi.fn(),
}));

const sampleCertificate: CertificateData = {
	id: 'c1',
	title: 'AWS Solutions Architect',
	issuer: 'Amazon',
	issue_date: '2025-01-01',
	credential_url: 'https://example.com/cert',
	image_url: null,
};

function makeMockRepo(overrides: Partial<CertificateRepositoryPort> = {}): CertificateRepositoryPort {
	return {
		findAll: vi.fn().mockResolvedValue([sampleCertificate]),
		findById: vi.fn().mockResolvedValue(sampleCertificate),
		create: vi.fn().mockResolvedValue(sampleCertificate),
		update: vi.fn().mockResolvedValue(sampleCertificate),
		delete: vi.fn().mockResolvedValue(true),
		...overrides,
	};
}

describe('certificateService', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('returns all certificates directly', async () => {
		const repo = makeMockRepo();
		const service = createCertificateService(repo);

		const result = await service.getAllCertificates(true, 'newest');
		expect(result).toEqual([sampleCertificate]);
	});

	it('throws NotFoundError when certificate by id is missing', async () => {
		const repo = makeMockRepo({ findById: vi.fn().mockResolvedValue(null) });
		const service = createCertificateService(repo);

		await expect(service.getCertificateById('missing', true)).rejects.toThrow(NotFoundError);
	});

	it('revalidates certificates tag on create', async () => {
		const repo = makeMockRepo();
		const service = createCertificateService(repo);

		const created = await service.createCertificate(sampleCertificate);
		expect(created).toEqual(sampleCertificate);
		expect(cache.revalidateTag).toHaveBeenCalledWith('certificates');
	});

	it('throws NotFoundError when deleting missing certificate', async () => {
		const repo = makeMockRepo({ delete: vi.fn().mockResolvedValue(false) });
		const service = createCertificateService(repo);

		await expect(service.deleteCertificate('missing')).rejects.toThrow(NotFoundError);
	});
});
