import { cached, revalidateTag } from '$lib/cache';
import { AppError, NotFoundError } from '$lib/server/errors';
import {
	experienceRepository,
	type ExperienceData,
	type ExperienceRepositoryPort,
} from '$lib/server/repositories/experience.repository';

function assertValidDateRange(startDate?: string | Date, endDate?: string | Date | null) {
	if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
		throw new AppError('VALIDATION_ERROR', 'End date cannot be earlier than start date');
	}
}

export function createExperienceService(repo: ExperienceRepositoryPort = experienceRepository) {
	return {
		async getAllExperiences(bypassCache = false, limit?: number, offset?: number): Promise<ExperienceData[]> {
			if (bypassCache) {
				return repo.findAll(limit, offset);
			}
			return cached(`experience_v2_${limit}_${offset}`, () => repo.findAll(limit, offset), {
				ttl: 3600,
				tags: ['experience', 'experience_v2'],
			});
		},

		async createExperience(data: ExperienceData): Promise<ExperienceData> {
			assertValidDateRange(data.start_date, data.end_date);
			const experience = await repo.create(data);
			revalidateTag('experience');
			return experience;
		},

		async updateExperience(id: number, data: Partial<ExperienceData>): Promise<ExperienceData> {
			assertValidDateRange(data.start_date, data.end_date);
			const experience = await repo.update(id, data);
			if (!experience) {
				throw new NotFoundError('Experience not found');
			}
			revalidateTag('experience');
			return experience;
		},

		async deleteExperience(id: number): Promise<void> {
			const success = await repo.delete(id);
			if (!success) {
				throw new NotFoundError('Experience not found');
			}
			revalidateTag('experience');
		},
	};
}

export const experienceService = createExperienceService();
