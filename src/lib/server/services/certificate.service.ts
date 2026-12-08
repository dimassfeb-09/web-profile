import { cached, revalidateTag } from '$lib/cache';
import { NotFoundError } from '$lib/server/errors';
import {
	CertificateRepository,
	type CertificateData,
} from '$lib/server/repositories/certificate.repository';

export interface CertificateRepositoryPort {
	findAll(sort?: 'newest' | 'oldest'): Promise<CertificateData[]>;
	findById(id: string): Promise<CertificateData | null>;
	create(data: CertificateData): Promise<CertificateData>;
	update(id: string, data: Partial<CertificateData>): Promise<CertificateData | null>;
	delete(id: string): Promise<boolean>;
}

const defaultRepo: CertificateRepositoryPort = {
	findAll: (sort) => CertificateRepository.findAll(sort),
	findById: (id) => CertificateRepository.findById(id),
	create: (data) => CertificateRepository.create(data),
	update: (id, data) => CertificateRepository.update(id, data),
	delete: (id) => CertificateRepository.delete(id),
};

export function createCertificateService(repo: CertificateRepositoryPort = defaultRepo) {
	return {
		async getAllCertificates(bypassCache = false, sort: 'newest' | 'oldest' = 'newest'): Promise<CertificateData[]> {
			if (bypassCache) {
				return repo.findAll(sort);
			}
			return cached(`certificates_all_${sort}`, () => repo.findAll(sort), {
				ttl: 3600,
				tags: ['certificates'],
			});
		},

		async getCertificateById(id: string, bypassCache = false): Promise<CertificateData> {
			const certificate = bypassCache
				? await repo.findById(id)
				: await cached(`certificate_${id}`, () => repo.findById(id), {
						ttl: 3600,
						tags: ['certificates', `certificate_${id}`],
					});

			if (!certificate) {
				throw new NotFoundError('Certificate not found');
			}
			return certificate;
		},

		async createCertificate(data: CertificateData): Promise<CertificateData> {
			const certificate = await repo.create(data);
			revalidateTag('certificates');
			return certificate;
		},

		async updateCertificate(id: string, data: Partial<CertificateData>): Promise<CertificateData> {
			const certificate = await repo.update(id, data);
			if (!certificate) {
				throw new NotFoundError('Certificate not found');
			}
			revalidateTag('certificates');
			revalidateTag(`certificate_${id}`);
			return certificate;
		},

		async deleteCertificate(id: string): Promise<void> {
			const success = await repo.delete(id);
			if (!success) {
				throw new NotFoundError('Certificate not found');
			}
			revalidateTag('certificates');
			revalidateTag(`certificate_${id}`);
		},
	};
}

export const certificateService = createCertificateService();
