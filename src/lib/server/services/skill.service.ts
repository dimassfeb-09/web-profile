import { cached, revalidateTag } from '$lib/cache';
import { NotFoundError } from '$lib/server/errors';
import {
	SkillRepository,
	type SkillCategoryData,
} from '$lib/server/repositories/skill.repository';

export interface SkillRepositoryPort {
	findAll(): Promise<SkillCategoryData[]>;
	create(data: SkillCategoryData): Promise<SkillCategoryData>;
	update(id: number, data: Partial<SkillCategoryData>): Promise<SkillCategoryData | null>;
	delete(id: number): Promise<boolean>;
}

const defaultRepo: SkillRepositoryPort = {
	findAll: () => SkillRepository.findAll(),
	create: (data) => SkillRepository.create(data),
	update: (id, data) => SkillRepository.update(id, data),
	delete: (id) => SkillRepository.delete(id),
};

export function createSkillService(repo: SkillRepositoryPort = defaultRepo) {
	return {
		async getAllSkills(bypassCache = false): Promise<SkillCategoryData[]> {
			if (bypassCache) {
				return repo.findAll();
			}
			return cached('skills_data', () => repo.findAll(), { ttl: 3600, tags: ['skills'] });
		},

		async createSkill(data: SkillCategoryData): Promise<SkillCategoryData> {
			const skill = await repo.create(data);
			revalidateTag('skills');
			return skill;
		},

		async updateSkill(id: number, data: Partial<SkillCategoryData>): Promise<SkillCategoryData> {
			const skill = await repo.update(id, data);
			if (!skill) {
				throw new NotFoundError('Skill category not found');
			}
			revalidateTag('skills');
			return skill;
		},

		async deleteSkill(id: number): Promise<void> {
			const success = await repo.delete(id);
			if (!success) {
				throw new NotFoundError('Skill category not found');
			}
			revalidateTag('skills');
		},
	};
}

export const skillService = createSkillService();
