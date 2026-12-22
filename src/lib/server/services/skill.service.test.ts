import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createSkillService, type SkillRepositoryPort } from './skill.service';
import { NotFoundError } from '$lib/server/errors';
import type { SkillCategoryData } from '$lib/server/repositories/skill.repository';
import * as cache from '$lib/cache';

vi.mock('$lib/cache', () => ({
	cached: vi.fn((_key: string, fn: () => Promise<unknown>) => fn()),
	revalidateTag: vi.fn(),
}));

const sampleSkill: SkillCategoryData = {
	id: 1,
	icon: 'code',
	title: 'Backend',
	skills: ['TypeScript', 'PostgreSQL'],
	color_class: 'text-primary',
	delay_class: 'mt-0',
};

function makeMockRepo(overrides: Partial<SkillRepositoryPort> = {}): SkillRepositoryPort {
	return {
		findAll: vi.fn().mockResolvedValue([sampleSkill]),
		create: vi.fn().mockResolvedValue(sampleSkill),
		update: vi.fn().mockResolvedValue(sampleSkill),
		delete: vi.fn().mockResolvedValue(true),
		...overrides,
	};
}

describe('skillService', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('returns all skills directly', async () => {
		const repo = makeMockRepo();
		const service = createSkillService(repo);

		const result = await service.getAllSkills(true);
		expect(result).toEqual([sampleSkill]);
	});

	it('revalidates skills tag on create', async () => {
		const repo = makeMockRepo();
		const service = createSkillService(repo);

		const created = await service.createSkill(sampleSkill);
		expect(created).toEqual(sampleSkill);
		expect(cache.revalidateTag).toHaveBeenCalledWith('skills');
	});

	it('throws NotFoundError when updating missing skill category', async () => {
		const repo = makeMockRepo({ update: vi.fn().mockResolvedValue(null) });
		const service = createSkillService(repo);

		await expect(service.updateSkill(999, { title: 'Other' })).rejects.toThrow(NotFoundError);
	});

	it('throws NotFoundError when deleting missing skill category', async () => {
		const repo = makeMockRepo({ delete: vi.fn().mockResolvedValue(false) });
		const service = createSkillService(repo);

		await expect(service.deleteSkill(999)).rejects.toThrow(NotFoundError);
	});
});
