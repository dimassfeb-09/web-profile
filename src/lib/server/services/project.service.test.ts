import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createProjectService } from './project.service';
import { NotFoundError } from '$lib/server/errors';
import type { ProjectData, ProjectRepositoryPort } from '$lib/server/repositories/project.repository';
import * as cache from '$lib/cache';

vi.mock('$lib/cache', () => ({
	cached: vi.fn((_key: string, fn: () => Promise<unknown>) => fn()),
	revalidateTag: vi.fn(),
}));

const sampleProject: ProjectData = {
	id: 'p1',
	title: 'Portfolio',
	description: 'Personal site',
	image_url: 'https://example.com/img.png',
	features: ['SvelteKit'],
	link_url: 'https://example.com',
	link_text: 'Visit',
	slug: 'portfolio',
};

function makeMockRepo(overrides: Partial<ProjectRepositoryPort> = {}): ProjectRepositoryPort {
	return {
		findAll: vi.fn().mockResolvedValue([sampleProject]),
		findById: vi.fn().mockResolvedValue(sampleProject),
		findBySlug: vi.fn().mockResolvedValue(sampleProject),
		create: vi.fn().mockResolvedValue(sampleProject),
		update: vi.fn().mockResolvedValue(sampleProject),
		delete: vi.fn().mockResolvedValue(true),
		...overrides,
	};
}

describe('projectService', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('returns all projects directly without HTTP wrapper', async () => {
		const repo = makeMockRepo();
		const service = createProjectService(repo);

		const result = await service.getAllProjects(true, 'newest', 10, 0);
		expect(result).toEqual([sampleProject]);
		expect(repo.findAll).toHaveBeenCalledWith('newest', 10, 0);
	});

	it('throws NotFoundError when project by id is missing', async () => {
		const repo = makeMockRepo({ findById: vi.fn().mockResolvedValue(null) });
		const service = createProjectService(repo);

		await expect(service.getProjectById('missing', true)).rejects.toThrow(NotFoundError);
	});

	it('throws NotFoundError when project by slug is missing', async () => {
		const repo = makeMockRepo({ findBySlug: vi.fn().mockResolvedValue(null) });
		const service = createProjectService(repo);

		await expect(service.getProjectBySlug('missing', true)).rejects.toThrow(NotFoundError);
	});

	it('revalidates projects tag on create', async () => {
		const repo = makeMockRepo();
		const service = createProjectService(repo);

		const created = await service.createProject(sampleProject);
		expect(created).toEqual(sampleProject);
		expect(cache.revalidateTag).toHaveBeenCalledWith('projects');
	});

	it('revalidates project and slug tags on update', async () => {
		const repo = makeMockRepo();
		const service = createProjectService(repo);

		await service.updateProject('p1', { slug: 'new-slug' });
		expect(cache.revalidateTag).toHaveBeenCalledWith('projects');
		expect(cache.revalidateTag).toHaveBeenCalledWith('project_p1');
		expect(cache.revalidateTag).toHaveBeenCalledWith('project_slug_new-slug');
	});

	it('throws NotFoundError on delete when record does not exist', async () => {
		const repo = makeMockRepo({ delete: vi.fn().mockResolvedValue(false) });
		const service = createProjectService(repo);

		await expect(service.deleteProject('missing')).rejects.toThrow(NotFoundError);
	});
});
