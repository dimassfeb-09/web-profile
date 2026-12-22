import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createAchievementService, type AchievementRepositoryPort } from './achievement.service';
import { NotFoundError } from '$lib/server/errors';
import type { AchievementData } from '$lib/server/repositories/achievement.repository';
import * as cache from '$lib/cache';

vi.mock('$lib/cache', () => ({
	cached: vi.fn((_key: string, fn: () => Promise<unknown>) => fn()),
	revalidateTag: vi.fn(),
}));

const sampleAchievement: AchievementData = {
	id: 'a1',
	title: '1st Place Hackathon',
	event_organizer: 'TechConf',
	date: '2025-01-01',
	description: 'Won 1st place',
	image_url: null,
	slug: '1st-place-hackathon',
};

function makeMockRepo(overrides: Partial<AchievementRepositoryPort> = {}): AchievementRepositoryPort {
	return {
		findAll: vi.fn().mockResolvedValue([sampleAchievement]),
		findById: vi.fn().mockResolvedValue(sampleAchievement),
		findBySlug: vi.fn().mockResolvedValue(sampleAchievement),
		findSlugByHistory: vi.fn().mockResolvedValue(null),
		addSlugHistory: vi.fn().mockResolvedValue(undefined),
		create: vi.fn().mockResolvedValue(sampleAchievement),
		update: vi.fn().mockResolvedValue(sampleAchievement),
		delete: vi.fn().mockResolvedValue(true),
		...overrides,
	};
}

describe('achievementService', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('returns all achievements directly', async () => {
		const repo = makeMockRepo();
		const service = createAchievementService(repo);

		const result = await service.getAllAchievements(true, 'newest');
		expect(result).toEqual([sampleAchievement]);
	});

	it('resolves slug history to a redirect result', async () => {
		const repo = makeMockRepo({
			findBySlug: vi.fn().mockResolvedValue(null),
			findSlugByHistory: vi.fn().mockResolvedValue('new-slug'),
		});
		const service = createAchievementService(repo);

		const result = await service.resolveAchievementBySlug('old-slug', true);
		expect(result).toEqual({ kind: 'redirect', slug: 'new-slug' });
	});

	it('throws NotFoundError when slug cannot be resolved', async () => {
		const repo = makeMockRepo({
			findBySlug: vi.fn().mockResolvedValue(null),
			findSlugByHistory: vi.fn().mockResolvedValue(null),
		});
		const service = createAchievementService(repo);

		await expect(service.resolveAchievementBySlug('missing', true)).rejects.toThrow(NotFoundError);
	});

	it('records slug history and revalidates old + new slug tags on update', async () => {
		const repo = makeMockRepo({
			findById: vi.fn().mockResolvedValue(sampleAchievement),
			update: vi.fn().mockResolvedValue({ ...sampleAchievement, slug: 'updated-slug' }),
		});
		const service = createAchievementService(repo);

		await service.updateAchievement('a1', { slug: 'updated-slug' });
		expect(repo.addSlugHistory).toHaveBeenCalledWith('a1', '1st-place-hackathon');
		expect(cache.revalidateTag).toHaveBeenCalledWith('achievement_slug_updated-slug');
		expect(cache.revalidateTag).toHaveBeenCalledWith('achievement_slug_1st-place-hackathon');
	});
});
