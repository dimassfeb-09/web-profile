import { skillService } from '$lib/server/services/skill.service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const skills = await skillService.getAllSkills(true);

	const mappedData = skills.map((skill) => ({
		id: skill.id || 0,
		icon: skill.icon,
		title: skill.title,
		skills: skill.skills,
		color_class: skill.color_class,
		delay_class: skill.delay_class
	}));

	return { skills: mappedData };
};