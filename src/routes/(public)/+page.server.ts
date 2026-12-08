import { homeService } from '$lib/server/services/home.service';
import { sectionOrderService } from '$lib/server/services/section_order.service';
import { NotFoundError } from '$lib/server/errors';
import { aboutService } from '$lib/server/services/about.service';
import { contactService } from '$lib/server/services/contact.service';
import { skillService } from '$lib/server/services/skill.service';
import { experienceService } from '$lib/server/services/experience.service';
import { projectService } from '$lib/server/services/project.service';
import { educationService } from '$lib/server/services/education.service';
import { achievementService } from '$lib/server/services/achievement.service';
import { certificateService } from '$lib/server/services/certificate.service';
import { BlogService } from '$lib/server/services/blog.service';

export const config = {
	isr: {
		expiration: 3600
	}
};

// SSR homepage: every section is rendered server-side so crawlers / agents that
// don't run JS (curl, search indexers, AI fetchers) get the full content in the
// initial HTML instead of shimmer placeholders. Payloads mirror
// src/routes/api/section/[key]/+server.ts exactly, so the rendered output is
// identical to what SectionLoader used to fetch client-side.
const sort = 'newest' as const;

export async function load() {
	const [homeData, sectionOrderResult, aboutData, contactResult, skillsResult] = await Promise.all([
		homeService.getHomeData().catch((err) => {
			if (err instanceof NotFoundError) return null;
			throw err;
		}),
		sectionOrderService.getAllSections(),
		aboutService.getAboutData().catch((err) => {
			if (err instanceof NotFoundError) return null;
			throw err;
		}),
		contactService.getContactData().catch((err) => {
			if (err instanceof NotFoundError) return null;
			throw err;
		}),
		skillService.getAllSkills(),
	]);

	if (!homeData) {
		throw new Error('Home data not found');
	}

	const visibleSections = (sectionOrderResult || [])
		.filter((s) => s.is_visible)
		.sort((a, b) => a.order_index - b.order_index);

	// allSettled: one failing section must not 500 the whole homepage — it
	// renders the same "failed to load" fallback the client loader used to show.
	const [experience, projects, education, achievements, certificates, blog] =
		await Promise.allSettled([
			experienceService.getAllExperiences(),
			projectService.getAllProjects(false, sort).then((items) =>
				items.map((p) => ({ ...p, tech_stack: p.tech_stack || [], categories: p.categories || [] }))
			),
			educationService.getAllEducations(false, sort).then((items) =>
				items.map((edu) => ({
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
			),
			achievementService.getAllAchievements(false, sort).then((items) =>
				items.map((ach) => ({
					...ach,
					id: ach.id || '',
					slug: ach.slug || '',
					image_hash: ach.image_hash || null
				}))
			),
			certificateService.getAllCertificates(false, sort),
			BlogService.getAllBlogs({ onlyPublished: true }).then((r) => r.blogs || [])
		]);

	const sections = {
		experience: experience.status === 'fulfilled' ? experience.value : [],
		projects: projects.status === 'fulfilled' ? projects.value : [],
		education: education.status === 'fulfilled' ? education.value : [],
		achievements: achievements.status === 'fulfilled' ? achievements.value : [],
		certificates: certificates.status === 'fulfilled' ? certificates.value : [],
		blog: blog.status === 'fulfilled' ? blog.value : []
	} as const;

	const failedSections: string[] = [];
	for (const [key, result] of Object.entries({
		experience,
		projects,
		education,
		achievements,
		certificates,
		blog
	})) {
		if (result.status === 'rejected') {
			console.error(`Error loading homepage section "${key}" (SSR):`, result.reason);
			failedSections.push(key);
		}
	}

	return {
		homeData,
		visibleSections,
		aboutData,
		contactData: contactResult,
		skillsData: skillsResult || [],
		sections,
		failedSections
	};
}
