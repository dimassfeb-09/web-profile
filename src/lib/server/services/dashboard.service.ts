import { projectService } from '$lib/server/services/project.service';
import { experienceService } from '$lib/server/services/experience.service';
import { skillService } from '$lib/server/services/skill.service';
import { BlogService } from '$lib/server/services/blog.service';
import { achievementService } from '$lib/server/services/achievement.service';
import { certificateService } from '$lib/server/services/certificate.service';

export const DashboardService = {
	async getStats() {
		// bypassCache=true for admin
		const [projects, experience, skills, blogs, achievements, certificates] = await Promise.all([
			projectService.getAllProjects(true),
			experienceService.getAllExperiences(true),
			skillService.getAllSkills(true),
			BlogService.getAllBlogs({ bypassCache: true }),
			achievementService.getAllAchievements(true),
			certificateService.getAllCertificates(true),
		]);

		return {
			projects: projects.length || 0,
			experience: experience.length || 0,
			skills: skills.length || 0,
			blogs: blogs.blogs?.length || 0,
			achievements: achievements.length || 0,
			certificates: certificates.length || 0,
		};
	},
};