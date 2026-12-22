import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { z } from 'zod';
import { skillService } from '$lib/server/services/skill.service';
import { SkillSchema } from '$lib/schemas/admin.schemas';

export const GET: RequestHandler = async () => {
	try {
		const data = await skillService.getAllSkills(true);
		return json({ status: 200, message: 'Skills retrieved successfully', data }, { status: 200 });
	} catch (error) {
		console.error('[Admin Skill GET] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};

export const POST: RequestHandler = async ({ request }) => {
	try {
		const body = await request.json();
		const parsed = SkillSchema.parse(body);
		const data = await skillService.createSkill(parsed);
		return json({ status: 201, message: 'Skill category created successfully', data }, { status: 201 });
	} catch (error) {
		if (error instanceof z.ZodError) {
			return json({ status: 400, message: error.issues[0].message }, { status: 400 });
		}
		console.error('[Admin Skill POST] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};
