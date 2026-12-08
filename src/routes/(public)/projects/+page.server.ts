import { projectService } from '$lib/server/services/project.service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	const sort = url.searchParams.get('sort') === 'oldest' ? 'oldest' : 'newest';
	const projects = await projectService.getAllProjects(false, sort);
	return {
		projects: projects.map((p) => ({
			...p,
			tech_stack: p.tech_stack || [],
		})),
	};
};