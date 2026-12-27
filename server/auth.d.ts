import type { IncomingMessage, ServerResponse } from 'node:http';

export function handleAuthApi(req: IncomingMessage, res: ServerResponse): Promise<void> | void;
