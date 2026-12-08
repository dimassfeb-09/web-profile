import { educationService } from '$lib/server/services/education.service';
import { projectService } from '$lib/server/services/project.service';
import { certificateService } from '$lib/server/services/certificate.service';
import { achievementService } from '$lib/server/services/achievement.service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const [educations, projects, certificatesRes, achievementsRes] = await Promise.all([
		educationService.getAllEducations(true),
		projectService.getAllProjects(true),
		certificateService.getAllCertificates(true),
		achievementService.getAllAchievements(true)
	]);

	const formatDate = (date: string | Date | null | undefined) => {
		if (!date) return null;
		return date instanceof Date ? date.toISOString() : date;
	};

	const mappedData = educations.map((edu) => ({
		id: edu.id || '',
		slug: edu.slug || '',
		institution: edu.institution,
		degree: edu.degree || null,
		major: edu.major || null,
		start_date: formatDate(edu.start_date) || '',
		end_date: formatDate(edu.end_date),
		is_current: edu.is_current || false,
		description: edu.description || null,
		logo_url: edu.logo_url || null,
		location: edu.location || null,
		gpa: edu.gpa ?? null,
		gallery: edu.gallery || [],
		activities: edu.activities || [],
		project_ids: edu.project_ids || [],
		certificate_ids: edu.certificate_ids || [],
		achievement_ids: edu.achievement_ids || []
	}));

	return {
		educations: mappedData,
		projects: projects.map((p) => ({ id: String(p.id), title: p.title })),
		certificates: certificatesRes.map((c) => ({ id: String(c.id), title: c.title })),
		achievements: achievementsRes.map((a) => ({ id: String(a.id), title: a.title }))
	};
};