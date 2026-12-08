import { cached, revalidateTag } from '$lib/cache';
import { NotFoundError } from '$lib/server/errors';
import {
	ContactRepository,
	type ContactData,
} from '$lib/server/repositories/contact.repository';

export interface ContactRepositoryPort {
	findFirst(): Promise<ContactData | null>;
	update(data: ContactData): Promise<ContactData | null>;
}

const defaultRepo: ContactRepositoryPort = {
	findFirst: () => ContactRepository.findFirst(),
	update: (data) => ContactRepository.update(data),
};

export function createContactService(repo: ContactRepositoryPort = defaultRepo) {
	return {
		async getContactData(bypassCache = false): Promise<ContactData> {
			const contact = bypassCache
				? await repo.findFirst()
				: await cached('contact_data', () => repo.findFirst(), { ttl: 3600, tags: ['contact'] });

			if (!contact) {
				throw new NotFoundError('Contact data not found');
			}
			return contact;
		},

		async updateContactData(data: ContactData): Promise<ContactData> {
			const contact = await repo.update(data);
			if (!contact) {
				throw new NotFoundError('Contact data not found');
			}
			revalidateTag('contact');
			return contact;
		},
	};
}

export const contactService = createContactService();
