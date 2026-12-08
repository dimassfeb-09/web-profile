import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createExperienceService } from './experience.service';
import { AppError, NotFoundError } from '$lib/server/errors';
import type { ExperienceData, ExperienceRepositoryPort } from '$lib/server/repositories/experience.repository';
import * as cache from '$lib/cache';

vi.mock('$lib/cache', () => ({
	cached: vi.fn((_key: string, fn: () => Promise<unknown>) => fn()),
	revalidateTag: vi.fn(),
}));

const sampleExperience: ExperienceData = {
	id: 1,
	role: 'Software Engineer',
	company: 'Acme',
	start_date: '2024-01-01',
	end_date: '2025-01-01',
	description: ['Built things'],
	tags: ['TypeScript'],
};

function makeMockRepo(overrides: Partial<ExperienceRepositoryPort> = {}): ExperienceRepositoryPort {
	return {
		findAll: vi.fn().mockResolvedValue([sampleExperience]),
		create: vi.fn().mockResolvedValue(sampleExperience),
		update: vi.fn().mockResolvedValue(sampleExperience),
		delete: vi.fn().mockResolvedValue(true),
		...overrides,
	};
}

describe('experienceService', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('returns all experiences directly', async () => {
		const repo = makeMockRepo();
		const service = createExperienceService(repo);

		const result = await service.getAllExperiences(true, 10, 0);
		expect(result).toEqual([sampleExperience]);
		expect(repo.findAll).toHaveBeenCalledWith(10, 0);
	});

	it('rejects end_date earlier than start_date on create', async () => {
		const repo = makeMockRepo();
		const service = createExperienceService(repo);

		await expect(
			service.createExperience({
				...sampleExperience,
				start_date: '2025-05-01',
				end_date: '2024-01-01',
			})
		).rejects.toThrow(AppError);
		expect(repo.create).not.toHaveBeenCalled();
	});

	it('revalidates experience tag on create', async () => {
		const repo = makeMockRepo();
		const service = createExperienceService(repo);

		const created = await service.createExperience(sampleExperience);
		expect(created).toEqual(sampleExperience);
		expect(cache.revalidateTag).toHaveBeenCalledWith('experience');
	});

	it('throws NotFoundError when updating missing experience', async () => {
		const repo = makeMockRepo({ update: vi.fn().mockResolvedValue(null) });
		const service = createExperienceService(repo);

		await expect(service.updateExperience(999, { role: 'Lead' })).rejects.toThrow(NotFoundError);
	});

	it('throws NotFoundError when deleting missing experience', async () => {
		const repo = makeMockRepo({ delete: vi.fn().mockResolvedValue(false) });
		const service = createExperienceService(repo);

		await expect(service.deleteExperience(999)).rejects.toThrow(NotFoundError);
	});
});
