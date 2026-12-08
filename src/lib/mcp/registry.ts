import { z } from 'zod';
import { homeService } from '$lib/server/services/home.service';
import { aboutService } from '$lib/server/services/about.service';
import { contactService } from '$lib/server/services/contact.service';
import { NotFoundError } from '$lib/server/errors';
import { projectService } from '$lib/server/services/project.service';
import { achievementService } from '$lib/server/services/achievement.service';
import { educationService } from '$lib/server/services/education.service';
import { experienceService } from '$lib/server/services/experience.service';
import { skillService } from '$lib/server/services/skill.service';
import { certificateService } from '$lib/server/services/certificate.service';
import { BlogService } from '$lib/server/services/blog.service';
import {
	HomeSchema,
	ProjectSchema,
	AchievementSchema,
	ExperienceSchema,
	SkillSchema,
	CertificateSchema
} from '$lib/schemas/admin.schemas';
import { EducationSchema } from '$lib/schemas/education.schema';

export type McpDomain =
	| 'home'
	| 'about'
	| 'contact'
	| 'projects'
	| 'achievements'
	| 'educations'
	| 'experience'
	| 'skills'
	| 'certificates'
	| 'blog';

export type McpData = Record<string, unknown>;

export interface McpEntry {
	/** 'single' domains (home/about/contact) hold one row: no create, no delete, no id. */
	kind: 'single' | 'collection';
	/** Field list for the tool description, derived from the schema so it cannot drift. */
	fields: string;
	/** null when the admin API has no schema for this domain (about/contact/blog). */
	schema: z.ZodType | null;
	list(limit?: number): Promise<unknown[]>;
	get(id: string): Promise<unknown>;
	create(data: McpData): Promise<unknown>;
	update(id: string, data: McpData): Promise<unknown>;
	remove(id: string): Promise<void>;
}

/** Most services answer with a {status,message,data} envelope; blog answers with the raw row. */
const unwrap = (result: unknown): unknown =>
	result !== null && typeof result === 'object' && 'status' in result && 'data' in result
		? (result as { data: unknown }).data
		: result;

/** Pull just the rows out of whichever shape a service returns. */
const rows = async (result: unknown): Promise<unknown[]> => {
	const value = unwrap(result);
	return Array.isArray(value) ? value : [];
};

const cap = (list: unknown[], limit?: number): unknown[] =>
	limit === undefined ? list : list.slice(0, limit);

/** Field names straight from the zod shape, `?` marking optional. Public API only. */
const describeShape = (schema: z.ZodType | null): string => {
	const shape = (schema as z.ZodObject<z.ZodRawShape> | null)?.shape;
	if (!shape) return "unvalidated - use the service's own field names";
	return Object.keys(shape)
		.map((key) => `${key}${(shape[key] as z.ZodType).safeParse(undefined).success ? '?' : ''}`)
		.join(', ');
};

const single = (
	schema: z.ZodType | null,
	read: () => Promise<unknown>,
	write: (data: McpData) => Promise<unknown>
): McpEntry => ({
	kind: 'single',
	fields: describeShape(schema),
	schema,
	list: async () => [unwrap(await read())],
	get: async () => unwrap(await read()),
	create: async () => {
		throw new Error('This section is a singleton and always exists - use update_content instead.');
	},
	update: async (_id, data) => await write(data),
	remove: async () => {
		throw new Error('This section is a singleton and cannot be deleted.');
	}
});

/** Domains with no getById service (experience, skills) resolve an id against their list. */
const resolveById = async (list: () => Promise<unknown[]>, id: string): Promise<unknown> =>
	(await list()).find((row) => String((row as { id?: unknown } | null)?.id) === id) ?? null;

const listProjects = async (): Promise<unknown[]> => projectService.getAllProjects();
const listAchievements = async (): Promise<unknown[]> => achievementService.getAllAchievements();
const listEducations = async (): Promise<unknown[]> => educationService.getAllEducations();
const listExperience = async (): Promise<unknown[]> => experienceService.getAllExperiences();
const listSkills = async (): Promise<unknown[]> => skillService.getAllSkills();
const listCertificates = async (): Promise<unknown[]> => certificateService.getAllCertificates();

export const REGISTRY = {
	home: single(
		HomeSchema,
		async () =>
			await homeService.getHomeData().catch((err) => {
				if (err instanceof NotFoundError) return null;
				throw err;
			}),
		async (data) => await homeService.updateHomeData(data as never)
	),
	about: single(
		null,
		async () =>
			await aboutService.getAboutData().catch((err) => {
				if (err instanceof NotFoundError) return null;
				throw err;
			}),
		async (data) => await aboutService.updateAboutData(data as never)
	),
	contact: single(
		null,
		async () =>
			await contactService.getContactData().catch((err) => {
				if (err instanceof NotFoundError) return null;
				throw err;
			}),
		async (data) => await contactService.updateContactData(data as never)
	),

	projects: {
		kind: 'collection',
		fields: describeShape(ProjectSchema),
		schema: ProjectSchema,
		list: async (limit) => cap(await listProjects(), limit),
		get: async (id) =>
			projectService.getProjectById(id).catch((err) => {
				if (err instanceof NotFoundError) return null;
				throw err;
			}),
		create: async (data) => projectService.createProject(data as never),
		update: async (id, data) => projectService.updateProject(id, data as never),
		remove: async (id) => {
			await projectService.deleteProject(id);
		}
	},

	achievements: {
		kind: 'collection',
		fields: describeShape(AchievementSchema),
		schema: AchievementSchema,
		list: async (limit) => cap(await listAchievements(), limit),
		get: async (id) =>
			achievementService.getAchievementById(id).catch((err) => {
				if (err instanceof NotFoundError) return null;
				throw err;
			}),
		create: async (data) => achievementService.createAchievement(data as never),
		update: async (id, data) => achievementService.updateAchievement(id, data as never),
		remove: async (id) => {
			await achievementService.deleteAchievement(id);
		}
	},

	educations: {
		kind: 'collection',
		fields: describeShape(EducationSchema),
		schema: EducationSchema,
		list: async (limit) => cap(await listEducations(), limit),
		get: async (id) =>
			educationService.getEducationById(id).catch((err) => {
				if (err instanceof NotFoundError) return null;
				throw err;
			}),
		create: async (data) => educationService.createEducation(data as never),
		update: async (id, data) => educationService.updateEducation(id, data as never),
		remove: async (id) => {
			await educationService.deleteEducation(id);
		}
	},

	experience: {
		kind: 'collection',
		fields: describeShape(ExperienceSchema),
		schema: ExperienceSchema,
		list: async (limit) => cap(await listExperience(), limit),
		get: async (id) => await resolveById(listExperience, id),
		create: async (data) => experienceService.createExperience(data as never),
		update: async (id, data) =>
			experienceService.updateExperience(Number(id), data as never),
		remove: async (id) => {
			await experienceService.deleteExperience(Number(id));
		}
	},

	skills: {
		kind: 'collection',
		fields: describeShape(SkillSchema),
		schema: SkillSchema,
		list: async (limit) => cap(await listSkills(), limit),
		get: async (id) => await resolveById(listSkills, id),
		create: async (data) => skillService.createSkill(data as never),
		update: async (id, data) =>
			skillService.updateSkill(Number(id), data as never),
		remove: async (id) => {
			await skillService.deleteSkill(Number(id));
		}
	},

	certificates: {
		kind: 'collection',
		fields: describeShape(CertificateSchema),
		schema: CertificateSchema,
		list: async (limit) => cap(await listCertificates(), limit),
		get: async (id) =>
			certificateService.getCertificateById(id).catch((err) => {
				if (err instanceof NotFoundError) return null;
				throw err;
			}),
		create: async (data) => certificateService.createCertificate(data as never),
		update: async (id, data) =>
			certificateService.updateCertificate(id, data as never),
		remove: async (id) => {
			await certificateService.deleteCertificate(id);
		}
	},

	blog: {
		kind: 'collection',
		// ponytail: no schema here, matching the admin API. `content` must be Tiptap
		// JSONContent - authoring rich text through MCP is the weak spot, not validation.
		fields: describeShape(null),
		schema: null,
		list: async (limit) => cap((await BlogService.getAllBlogs({ limit: limit ?? 50 })).blogs, limit),
		get: async (id) => await BlogService.getBlogById(id),
		create: async (data) => await BlogService.createBlog(data as never),
		update: async (id, data) => await BlogService.updateBlog(id, data as never),
		remove: async (id) => {
			const ok = await BlogService.deleteBlog(id);
			if (!ok) throw new Error('Blog post not found');
		}
	}
} satisfies Record<McpDomain, McpEntry>;

export const DOMAINS = Object.keys(REGISTRY) as McpDomain[];

export const SINGLETONS = DOMAINS.filter((domain) => REGISTRY[domain].kind === 'single');

export const isDomain = (value: unknown): value is McpDomain =>
	typeof value === 'string' && Object.hasOwn(REGISTRY, value);