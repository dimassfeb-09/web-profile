import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createAboutService, type AboutRepositoryPort } from './about.service';
import { NotFoundError } from '$lib/server/errors';
import type { AboutData } from '$lib/server/repositories/about.repository';
import * as cache from '$lib/cache';

vi.mock('$lib/cache', () => ({
	cached: vi.fn((_key: string, fn: () => Promise<unknown>) => fn()),
	revalidateTag: vi.fn(),
}));

const sampleAbout: AboutData = {
	id: 1,
	title: 'About Me',
	description: 'Hello world',
	highlights: ['TypeScript'],
};

function makeMockRepo(overrides: Partial<AboutRepositoryPort> = {}): AboutRepositoryPort {
	return {
		findFirst: vi.fn().mockResolvedValue(sampleAbout),
		update: vi.fn().mockResolvedValue(sampleAbout),
		...overrides,
	};
}

describe('aboutService', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('returns about data directly', async () => {
		const repo = makeMockRepo();
		const service = createAboutService(repo);

		const result = await service.getAboutData(true);
		expect(result).toEqual(sampleAbout);
	});

	it('throws NotFoundError when about data is missing', async () => {
		const repo = makeMockRepo({ findFirst: vi.fn().mockResolvedValue(null) });
		const service = createAboutService(repo);

		await expect(service.getAboutData(true)).rejects.toThrow(NotFoundError);
	});

	it('revalidates about tag on update', async () => {
		const repo = makeMockRepo();
		const service = createAboutService(repo);

		const updated = await service.updateAboutData(sampleAbout);
		expect(updated).toEqual(sampleAbout);
		expect(cache.revalidateTag).toHaveBeenCalledWith('about');
	});
});
