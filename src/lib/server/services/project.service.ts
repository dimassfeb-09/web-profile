import { cached, revalidateTag } from '$lib/cache';
import { NotFoundError } from '$lib/server/errors';
import {
	projectRepository,
	type ProjectData,
	type ProjectRepositoryPort,
} from '$lib/server/repositories/project.repository';

export function createProjectService(repo: ProjectRepositoryPort = projectRepository) {
	return {
		async getAllProjects(
			bypassCache = false,
			sort: 'newest' | 'oldest' = 'newest',
			limit?: number,
			offset?: number
		): Promise<ProjectData[]> {
			if (bypassCache) {
				return repo.findAll(sort, limit, offset);
			}
			return cached(
				`projects_all_${sort}_${limit}_${offset}`,
				() => repo.findAll(sort, limit, offset),
				{ ttl: 3600, tags: ['projects'] }
			);
		},

		async getProjectById(id: string, bypassCache = false): Promise<ProjectData> {
			const project = bypassCache
				? await repo.findById(id)
				: await cached(`project_${id}`, () => repo.findById(id), {
						ttl: 3600,
						tags: ['projects', `project_${id}`],
					});

			if (!project) {
				throw new NotFoundError('Project not found');
			}
			return project;
		},

		async getProjectBySlug(slug: string, bypassCache = false): Promise<ProjectData> {
			const project = bypassCache
				? await repo.findBySlug(slug)
				: await cached(`project_slug_${slug}`, () => repo.findBySlug(slug), {
						ttl: 3600,
						tags: ['projects', `project_slug_${slug}`],
					});

			if (!project) {
				throw new NotFoundError('Project not found');
			}
			return project;
		},

		async createProject(data: ProjectData): Promise<ProjectData> {
			const project = await repo.create(data);
			revalidateTag('projects');
			return project;
		},

		async updateProject(id: string, data: Partial<ProjectData>): Promise<ProjectData> {
			const project = await repo.update(id, data);
			if (!project) {
				throw new NotFoundError('Project not found');
			}

			revalidateTag('projects');
			revalidateTag(`project_${id}`);
			if (data.slug) revalidateTag(`project_slug_${data.slug}`);

			return project;
		},

		async deleteProject(id: string): Promise<void> {
			const success = await repo.delete(id);
			if (!success) {
				throw new NotFoundError('Project not found');
			}

			revalidateTag('projects');
			revalidateTag(`project_${id}`);
		},
	};
}

export const projectService = createProjectService();
