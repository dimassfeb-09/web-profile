import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { NotFoundError } from '$lib/server/errors';
import { aboutService } from '$lib/server/services/about.service';
import { skillService } from '$lib/server/services/skill.service';
import { experienceService } from '$lib/server/services/experience.service';
import { projectService } from '$lib/server/services/project.service';
import { educationService } from '$lib/server/services/education.service';
import { achievementService } from '$lib/server/services/achievement.service';
import { certificateService } from '$lib/server/services/certificate.service';
import { BlogService } from '$lib/server/services/blog.service';

const sort = 'newest' as const;

const handlers: Record<string, () => Promise<{ data: unknown }>> = {
	about: async () => {
		const data = await aboutService.getAboutData().catch((err) => {
			if (err instanceof NotFoundError) return null;
			throw err;
		});
		return { data };
	},
	skills: async () => {
		const data = await skillService.getAllSkills();
		return { data };
	},
	experience: async () => {
		const data = await experienceService.getAllExperiences();
		return { data };
	},
	projects: async () => {
		const projects = await projectService.getAllProjects(false, sort);
		return {
			data: projects.map((p) => ({ ...p, tech_stack: p.tech_stack || [], categories: p.categories || [] }))
		};
	},
	education: async () => {
		const items = await educationService.getAllEducations(false, sort);
		return {
			data: items.map((edu) => ({
				...edu,
				id: edu.id || '',
				degree: edu.degree || null,
				major: edu.major || null,
				description: edu.description || null,
				logo_url: edu.logo_url || null,
				location: edu.location || null,
				gpa: edu.gpa || null,
				projects: edu.projects || [],
				certificates: edu.certificates || []
			}))
		};
	},
	achievements: async () => {
		const items = await achievementService.getAllAchievements(false, sort);
		return {
			data: items.map((ach) => ({
				...ach,
				id: ach.id || '',
				slug: ach.slug || '',
				image_hash: ach.image_hash || null
			}))
		};
	},
	certificates: async () => {
		const data = await certificateService.getAllCertificates(false, sort);
		return { data };
	},
	blog: async () => {
		const r = await BlogService.getAllBlogs({ onlyPublished: true });
		return { data: r.blogs || [] };
	}
};

export const GET: RequestHandler = async ({ params, setHeaders }) => {
	const handler = handlers[params.key];
	if (!handler) {
		return json({ status: 404, message: 'Unknown section', data: null }, { status: 404 });
	}
	try {
		const { data } = await handler();
		// ponytail: section payloads are ISR-cached server-side (1h TTL) — mark them public so
		// repeat visits + the SW networkFirst layer serve them without re-download.
		setHeaders({ 'cache-control': 'public, max-age=3600, stale-while-revalidate=86400' });
		return json({ status: 200, message: 'OK', data });
	} catch (err) {
		console.error(`Error loading section "${params.key}":`, err);
		return json({ status: 500, message: 'Failed to load section', data: null }, { status: 500 });
	}
};