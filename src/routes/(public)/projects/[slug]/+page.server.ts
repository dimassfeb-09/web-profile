import { error } from '@sveltejs/kit';
import { NotFoundError } from '$lib/server/errors';
import { projectService } from '$lib/server/services/project.service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	try {
		const data = await projectService.getProjectBySlug(params.slug);
		return {
			project: {
				...data,
				tech_stack: data.tech_stack || [],
				screenshots: data.screenshots || [],
				features: data.features || [],
				external_links: data.external_links || null,
			},
		};
	} catch (err) {
		if (err instanceof NotFoundError) error(404, 'Project not found');
		throw err;
	}
};