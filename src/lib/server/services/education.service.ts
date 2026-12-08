import { cached, revalidateTag } from '$lib/cache';
import type { EducationInput } from '$lib/schemas/education.schema';
import { NotFoundError } from '$lib/server/errors';
import {
	EducationRepository,
	type EducationData,
} from '$lib/server/repositories/education.repository';

export interface EducationRepositoryPort {
	findAll(sort?: 'newest' | 'oldest'): Promise<EducationData[]>;
	findById(id: string): Promise<EducationData | null>;
	findBySlug(slug: string): Promise<EducationData | null>;
	create(data: EducationInput): Promise<EducationData>;
	update(id: string, data: Partial<EducationInput>): Promise<EducationData | null>;
	delete(id: string): Promise<boolean>;
}

const defaultRepo: EducationRepositoryPort = {
	findAll: (sort) => EducationRepository.findAll(sort),
	findById: (id) => EducationRepository.findById(id),
	findBySlug: (slug) => EducationRepository.findBySlug(slug),
	create: (data) => EducationRepository.create(data),
	update: (id, data) => EducationRepository.update(id, data),
	delete: (id) => EducationRepository.delete(id),
};

export function createEducationService(repo: EducationRepositoryPort = defaultRepo) {
	return {
		async getAllEducations(bypassCache = false, sort: 'newest' | 'oldest' = 'newest'): Promise<EducationData[]> {
			if (bypassCache) {
				return repo.findAll(sort);
			}
			return cached(`educations_all_${sort}`, () => repo.findAll(sort), {
				ttl: 3600,
				tags: ['educations'],
			});
		},

		async getEducationById(id: string, bypassCache = false): Promise<EducationData> {
			const education = bypassCache
				? await repo.findById(id)
				: await cached(`education_${id}`, () => repo.findById(id), {
						ttl: 3600,
						tags: ['educations', `education_${id}`],
					});

			if (!education) {
				throw new NotFoundError('Education not found');
			}
			return education;
		},

		async getEducationBySlug(slug: string, bypassCache = false): Promise<EducationData> {
			const education = bypassCache
				? await repo.findBySlug(slug)
				: await cached(`education_slug_${slug}`, () => repo.findBySlug(slug), {
						ttl: 3600,
						tags: ['educations', `education_slug_${slug}`],
					});

			if (!education) {
				throw new NotFoundError('Education not found');
			}
			return education;
		},

		async createEducation(data: EducationInput): Promise<EducationData> {
			const education = await repo.create(data);
			revalidateTag('educations');
			return education;
		},

		async updateEducation(id: string, data: Partial<EducationInput>): Promise<EducationData> {
			const education = await repo.update(id, data);
			if (!education) {
				throw new NotFoundError('Education not found');
			}

			revalidateTag('educations');
			revalidateTag(`education_${id}`);
			if (data.slug) revalidateTag(`education_slug_${data.slug}`);

			return education;
		},

		async deleteEducation(id: string): Promise<void> {
			const success = await repo.delete(id);
			if (!success) {
				throw new NotFoundError('Education not found');
			}

			revalidateTag('educations');
			revalidateTag(`education_${id}`);
		},
	};
}

export const educationService = createEducationService();
