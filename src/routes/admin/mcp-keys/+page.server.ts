import { mcpKeyService } from '$lib/server/services/mcp_key.service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	return { keys: await mcpKeyService.listKeys() };
};