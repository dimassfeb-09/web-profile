export type ErrorCode = 'NOT_FOUND' | 'VALIDATION_ERROR' | 'INTERNAL_ERROR';

/** Base domain error decoupled from HTTP transport details. */
export class AppError extends Error {
	readonly code: ErrorCode;

	constructor(code: ErrorCode, message: string) {
		super(message);
		this.name = new.target.name;
		this.code = code;
	}
}

export class NotFoundError extends AppError {
	constructor(message = 'Resource not found') {
		super('NOT_FOUND', message);
	}
}

export function toHttpStatus(err: unknown): number {
	if (err instanceof AppError) {
		switch (err.code) {
			case 'NOT_FOUND':
				return 404;
			case 'VALIDATION_ERROR':
				return 400;
			case 'INTERNAL_ERROR':
				return 500;
		}
	}
	return 500;
}

/**
 * Message safe to return to clients: domain errors (not-found/validation)
 * carry intentional copy; anything else collapses to a generic string so
 * driver/internal details never leak in API responses.
 */
export function toPublicMessage(err: unknown, fallback = 'Internal Server Error'): string {
	if (err instanceof AppError && err.code !== 'INTERNAL_ERROR') return err.message;
	return fallback;
}
