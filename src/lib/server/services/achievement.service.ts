import { cached, revalidateTag } from '$lib/cache';
import { NotFoundError } from '$lib/server/errors';
import {
	AchievementRepository,
	type AchievementData,
} from '$lib/server/repositories/achievement.repository';

export interface AchievementRepositoryPort {
	findAll(sort?: 'newest' | 'oldest'): Promise<AchievementData[]>;
	findById(id: string): Promise<AchievementData | null>;
	findBySlug(slug: string): Promise<AchievementData | null>;
	findSlugByHistory(oldSlug: string): Promise<string | null>;
	addSlugHistory(achievementId: string, oldSlug: string): Promise<void>;
	create(data: AchievementData): Promise<AchievementData>;
	update(id: string, data: Partial<AchievementData>): Promise<AchievementData | null>;
	delete(id: string): Promise<boolean>;
}

export type AchievementSlugResolution =
	| { kind: 'found'; achievement: AchievementData }
	| { kind: 'redirect'; slug: string };

const defaultRepo: AchievementRepositoryPort = {
	findAll: (sort) => AchievementRepository.findAll(sort),
	findById: (id) => AchievementRepository.findById(id),
	findBySlug: (slug) => AchievementRepository.findBySlug(slug),
	findSlugByHistory: (oldSlug) => AchievementRepository.findSlugByHistory(oldSlug),
	addSlugHistory: (achievementId, oldSlug) => AchievementRepository.addSlugHistory(achievementId, oldSlug),
	create: (data) => AchievementRepository.create(data),
	update: (id, data) => AchievementRepository.update(id, data),
	delete: (id) => AchievementRepository.delete(id),
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createAchievementService(repo: AchievementRepositoryPort = defaultRepo) {
	return {
		async getAllAchievements(bypassCache = false, sort: 'newest' | 'oldest' = 'newest'): Promise<AchievementData[]> {
			if (bypassCache) {
				return repo.findAll(sort);
			}
			return cached(`achievements_all_${sort}`, () => repo.findAll(sort), {
				ttl: 3600,
				tags: ['achievements'],
			});
		},

		async getAchievementById(id: string, bypassCache = false): Promise<AchievementData> {
			const achievement = bypassCache
				? await repo.findById(id)
				: await cached(`achievement_id_${id}`, () => repo.findById(id), {
						ttl: 3600,
						tags: ['achievements', `achievement_id_${id}`],
					});

			if (!achievement) {
				throw new NotFoundError('Achievement not found');
			}
			return achievement;
		},

		async resolveAchievementBySlug(slug: string, bypassCache = false): Promise<AchievementSlugResolution> {
			const achievement = bypassCache
				? await repo.findBySlug(slug)
				: await cached(`achievement_slug_${slug}`, () => repo.findBySlug(slug), {
						ttl: 3600,
						tags: ['achievements', `achievement_slug_${slug}`],
					});

			if (achievement) {
				return { kind: 'found', achievement };
			}

			if (UUID_REGEX.test(slug)) {
				const byId = await repo.findById(slug);
				if (byId?.slug) {
					return { kind: 'redirect', slug: byId.slug };
				}
			}

			const currentSlug = await repo.findSlugByHistory(slug);
			if (currentSlug) {
				return { kind: 'redirect', slug: currentSlug };
			}

			throw new NotFoundError('Achievement not found');
		},

		async createAchievement(data: AchievementData): Promise<AchievementData> {
			const achievement = await repo.create(data);
			revalidateTag('achievements');
			return achievement;
		},

		async updateAchievement(id: string, data: Partial<AchievementData>): Promise<AchievementData> {
			const existing = await repo.findById(id);
			if (!existing) {
				throw new NotFoundError('Achievement not found');
			}

			if (data.slug && existing.slug && data.slug !== existing.slug) {
				await repo.addSlugHistory(id, existing.slug);
			}

			const achievement = await repo.update(id, data);
			if (!achievement) {
				throw new NotFoundError('Failed to update achievement');
			}

			revalidateTag('achievements');
			revalidateTag(`achievement_id_${id}`);
			if (achievement.slug) {
				revalidateTag(`achievement_slug_${achievement.slug}`);
			}
			if (existing.slug && existing.slug !== achievement.slug) {
				revalidateTag(`achievement_slug_${existing.slug}`);
			}

			return achievement;
		},

		async deleteAchievement(id: string): Promise<void> {
			const achievement = await repo.findById(id);
			const success = await repo.delete(id);
			if (!success) {
				throw new NotFoundError('Achievement not found');
			}

			revalidateTag('achievements');
			revalidateTag(`achievement_id_${id}`);
			if (achievement?.slug) {
				revalidateTag(`achievement_slug_${achievement.slug}`);
			}
		},
	};
}

export const achievementService = createAchievementService();
