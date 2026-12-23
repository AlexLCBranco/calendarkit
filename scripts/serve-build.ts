// Serves dist/ for the browser tests on a free port (a fixed one collided with other sessions' leftover servers), and
// stops the server however the calling script ends (failure, Ctrl+C, error). node runs vite directly (no shell, no npx
// in between), so killing this one process stops the server: through a shell the tree kill could miss it and leave the
// port taken after the run.

import { spawn } from 'node:child_process';
import { freePort } from './free-port';

/** → what Playwright needs to use the server instead of building and serving itself, and how to stop it. */
export async function serveBuild(): Promise<{ env: NodeJS.ProcessEnv; port: number; stop: () => void }> {
  const PORT = await freePort();
  const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
  const stopServer = () => {
    if (server.exitCode === null && !server.killed) server.kill();
  };
  process.on('exit', stopServer);
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(sig, () => (stopServer(), process.exit(130)));
  process.on('uncaughtException', (e) => (console.error(e), stopServer(), process.exit(1)));
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`http://localhost:${PORT}/calendar/`)).ok) return { env: { E2E_PORT: String(PORT), E2E_SERVER_UP: '1' }, port: PORT, stop: stopServer };
    } catch {
      // not listening yet
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  stopServer();
  throw new Error('preview server did not start');
}
