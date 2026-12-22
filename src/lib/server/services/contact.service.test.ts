import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createContactService, type ContactRepositoryPort } from './contact.service';
import { NotFoundError } from '$lib/server/errors';
import type { ContactData } from '$lib/server/repositories/contact.repository';
import * as cache from '$lib/cache';

vi.mock('$lib/cache', () => ({
	cached: vi.fn((_key: string, fn: () => Promise<unknown>) => fn()),
	revalidateTag: vi.fn(),
}));

const sampleContact: ContactData = {
	headline: 'Get in touch',
	description: 'Hello',
	email: 'hello@example.com',
	github_url: 'https://github.com/example',
	linkedin_url: 'https://linkedin.com/in/example',
};

function makeMockRepo(overrides: Partial<ContactRepositoryPort> = {}): ContactRepositoryPort {
	return {
		findFirst: vi.fn().mockResolvedValue(sampleContact),
		update: vi.fn().mockResolvedValue(sampleContact),
		...overrides,
	};
}

describe('contactService', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('returns contact data directly', async () => {
		const repo = makeMockRepo();
		const service = createContactService(repo);

		const result = await service.getContactData(true);
		expect(result).toEqual(sampleContact);
	});

	it('throws NotFoundError when contact data is missing', async () => {
		const repo = makeMockRepo({ findFirst: vi.fn().mockResolvedValue(null) });
		const service = createContactService(repo);

		await expect(service.getContactData(true)).rejects.toThrow(NotFoundError);
	});

	it('revalidates contact tag on update', async () => {
		const repo = makeMockRepo();
		const service = createContactService(repo);

		const updated = await service.updateContactData(sampleContact);
		expect(updated).toEqual(sampleContact);
		expect(cache.revalidateTag).toHaveBeenCalledWith('contact');
	});
});
