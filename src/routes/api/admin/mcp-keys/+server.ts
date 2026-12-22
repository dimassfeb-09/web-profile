import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { mcpKeyService } from '$lib/server/services/mcp_key.service';
import { AppError, toPublicMessage } from '$lib/server/errors';
import { PREFIX_LEN, EXPECTED_PREFIX } from '$lib/mcp/keys';

// Auth is free here: hooks.server.ts already guards every /api/admin path with the admin cookie.

export const GET: RequestHandler = async () => {
	try {
		return json({ status: 200, message: 'Keys retrieved successfully', data: await mcpKeyService.listKeys() });
	} catch (error) {
		console.error('[Admin MCP Key GET] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};

export const POST: RequestHandler = async ({ request }) => {
	try {
		const body = await request.json();
		const { name, scope } = mcpKeyService.validate(body.name, body.scope);
		const key = await mcpKeyService.mintKey(name, scope);

		// The raw key is in this response and nowhere else. Deliberately not logged.
		return json(
			{ status: 201, message: 'Key created. Copy it now - it is not shown again.', data: key },
			{ status: 201 }
		);
	} catch (error) {
		// Only typed domain errors carry client-safe copy; driver/internal
		// failures collapse to a generic 500 (never matched by message text).
		if (error instanceof AppError && error.code === 'VALIDATION_ERROR') {
			return json({ status: 400, message: toPublicMessage(error) }, { status: 400 });
		}
		console.error('[Admin MCP Key POST] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};

export const DELETE: RequestHandler = async ({ request }) => {
	try {
		const body = await request.json();
		const prefix = typeof body.prefix === 'string' ? body.prefix : '';

		// Narrow to a real prefix so a malformed value can never widen the UPDATE.
		if (!prefix.startsWith(EXPECTED_PREFIX) || prefix.length !== PREFIX_LEN) {
			return json({ status: 400, message: 'A valid key prefix is required' }, { status: 400 });
		}

		const revoked = await mcpKeyService.revokeKey(prefix);
		if (!revoked) {
			return json({ status: 404, message: 'No active key with that prefix' }, { status: 404 });
		}
		return json({ status: 200, message: `Revoked ${prefix}` });
	} catch (error) {
		console.error('[Admin MCP Key DELETE] Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
};