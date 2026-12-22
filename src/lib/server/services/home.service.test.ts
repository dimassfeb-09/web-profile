import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createHomeService, type HomeRepositoryPort } from './home.service';
import { NotFoundError } from '$lib/server/errors';
import type { HomeData } from '$lib/server/repositories/home.repository';
import * as cache from '$lib/cache';

vi.mock('$lib/cache', () => ({
	cached: vi.fn((_key: string, fn: () => Promise<unknown>) => fn()),
	revalidateTag: vi.fn(),
}));

const sampleHome: HomeData = {
	badge_text: 'Based in Bekasi, Indonesia',
	headline: 'Dimas Febriyanto',
	subheadline: 'Software Engineer',
	description: 'Building clean systems',
	cv_url: 'https://example.com/cv.pdf',
};

function makeMockRepo(overrides: Partial<HomeRepositoryPort> = {}): HomeRepositoryPort {
	return {
		findFirst: vi.fn().mockResolvedValue(sampleHome),
		update: vi.fn().mockResolvedValue(sampleHome),
		...overrides,
	};
}

describe('homeService', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('returns home data directly', async () => {
		const repo = makeMockRepo();
		const service = createHomeService(repo);

		const result = await service.getHomeData(true);
		expect(result).toEqual(sampleHome);
	});

	it('throws NotFoundError when home data is missing', async () => {
		const repo = makeMockRepo({ findFirst: vi.fn().mockResolvedValue(null) });
		const service = createHomeService(repo);

		await expect(service.getHomeData(true)).rejects.toThrow(NotFoundError);
	});

	it('revalidates home tag on update', async () => {
		const repo = makeMockRepo();
		const service = createHomeService(repo);

		const updated = await service.updateHomeData(sampleHome);
		expect(updated).toEqual(sampleHome);
		expect(cache.revalidateTag).toHaveBeenCalledWith('home');
	});
});
