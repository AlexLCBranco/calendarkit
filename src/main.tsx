import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { PartBoundary } from './lazyPart';
import { handoff, newAddress, OLD_HOST, type Handoff } from './handoff';
import { HandoffFailed } from './HandoffFailed';
import { PRIVATE_SITE } from './gate';
import './app.css';

// The private site only (CK-122): at the old address, hand the notes over and go to the new one (handoff.ts); at the new one, take them.
// @site site-old-address private: The site's old address sends you to the new one and takes your notes along
let step: Handoff = { kind: 'run' };
if (PRIVATE_SITE /* @site site-old-address */) {
  try {
    step = handoff({ location, referrer: document.referrer, local: localStorage, session: sessionStorage });
  } catch {
    // no storage at all (blocked site data): no notes to move
    step = location.hostname === OLD_HOST ? { kind: 'go', to: newAddress(location) } : { kind: 'run' };
  }
}

if (step.kind === 'go') location.replace(step.to);
else
  createRoot(document.getElementById('root')!).render(
    <StrictMode>{PRIVATE_SITE /* @site site-old-address */ && step.kind === 'failed' ? <HandoffFailed reason={step.reason} target={step.target} notes={step.notes} /> : <PartBoundary>
        <App />
      </PartBoundary>}</StrictMode>,
  );
