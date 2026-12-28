import type { Request, Response } from './http-types';

/**
 * Keeps the body bytes on `req.rawBody`, for `verifyNotification`.
 *
 * A notification is signed over the bytes as sent, so a JSON parser that re-serializes
 * them breaks the hash. Pass this as the `verify` option of a body parser to keep a copy
 * while it parses:
 *
 * ```javascript
 * app.use(express.json({ verify: captureRawBody }));
 * ```
 *
 * On the notification route alone, `rawTextBodyParser` does the same job without a
 * parsed body.
 *
 * @param req - The Express request object.
 * @param _res - The Express response object.
 * @param buffer - The raw request body.
 */
export function captureRawBody(req: Request, _res: Response, buffer: Buffer): void {
  req.rawBody = buffer;
}
