import type { IncomingMessage, ServerResponse } from 'node:http';

/**
 * A Node.js request, so an Express one too, with the body a parser leaves on it.
 */
export type Request = IncomingMessage & { body?: unknown; rawBody?: Buffer | string };

export type Response = ServerResponse;

export type NextFunction = (error?: unknown) => void;
