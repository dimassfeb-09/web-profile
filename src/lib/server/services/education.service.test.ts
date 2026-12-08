import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createEducationService, type EducationRepositoryPort } from './education.service';
import { NotFoundError } from '$lib/server/errors';
import type { EducationData } from '$lib/server/repositories/education.repository';
import * as cache from '$lib/cache';

vi.mock('$lib/cache', () => ({
	cached: vi.fn((_key: string, fn: () => Promise<unknown>) => fn()),
	revalidateTag: vi.fn(),
}));

const sampleEducation: EducationData = {
	id: 'e1',
	institution: 'University',
	slug: 'university',
	start_date: '2020-09-01',
	end_date: '2024-06-01',
	is_current: false,
	gallery: [],
	activities: [],
	project_ids: [],
	certificate_ids: [],
	achievement_ids: [],
	created_at: new Date(),
	updated_at: new Date(),
};

function makeMockRepo(overrides: Partial<EducationRepositoryPort> = {}): EducationRepositoryPort {
	return {
		findAll: vi.fn().mockResolvedValue([sampleEducation]),
		findById: vi.fn().mockResolvedValue(sampleEducation),
		findBySlug: vi.fn().mockResolvedValue(sampleEducation),
		create: vi.fn().mockResolvedValue(sampleEducation),
		update: vi.fn().mockResolvedValue(sampleEducation),
		delete: vi.fn().mockResolvedValue(true),
		...overrides,
	};
}

describe('educationService', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('returns all educations directly', async () => {
		const repo = makeMockRepo();
		const service = createEducationService(repo);

		const result = await service.getAllEducations(true, 'newest');
		expect(result).toEqual([sampleEducation]);
		expect(repo.findAll).toHaveBeenCalledWith('newest');
	});

	it('throws NotFoundError when education by id is missing', async () => {
		const repo = makeMockRepo({ findById: vi.fn().mockResolvedValue(null) });
		const service = createEducationService(repo);

		await expect(service.getEducationById('missing', true)).rejects.toThrow(NotFoundError);
	});

	it('revalidates educations tag on create', async () => {
		const repo = makeMockRepo();
		const service = createEducationService(repo);

		const created = await service.createEducation(sampleEducation);
		expect(created).toEqual(sampleEducation);
		expect(cache.revalidateTag).toHaveBeenCalledWith('educations');
	});

	it('throws NotFoundError when deleting missing education', async () => {
		const repo = makeMockRepo({ delete: vi.fn().mockResolvedValue(false) });
		const service = createEducationService(repo);

		await expect(service.deleteEducation('missing')).rejects.toThrow(NotFoundError);
	});
});
