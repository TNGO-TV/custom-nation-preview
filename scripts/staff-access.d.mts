import type { Plugin } from 'vite';
type Environment = Record<string, string | undefined>;
export function config(env?: Environment): { origin: string; secret: string; secure: boolean; emails: string[] } | null;
export function seal(value: unknown, purpose: string, secret: string): string;
export function staffUser(request: Request, env?: Environment): { name: string; email: string; staff: true } | null;
export function privateSourcePath(path: string): boolean;
export function accessResponse(request: Request, options?: { env?: Environment; fetchImpl?: typeof fetch }): Promise<Response | null>;
export function staffAccessPlugin(): Plugin;
