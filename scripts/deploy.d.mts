export interface Site { name: string; secret: string; skips: (files: string[]) => boolean }
export const SITES: Site[];
export function changedFiles(base: string, cwd?: string): string[] | null;
export function autoPublish(env?: Record<string, string | undefined>): boolean;
export function sitesToDeploy(files: string[] | null): Site[];
export function pushPlan(files: string[] | null, auto: boolean): { sites: Site[]; publish: boolean };
export function startDeploys(sites: Site[], env?: Record<string, string | undefined>, fetchFn?: (url: string, init?: RequestInit) => Promise<{ ok: boolean; status: number }>): Promise<string[]>;
