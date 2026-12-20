// "Rotations ↗" (rotationkit, the NBA rotation viewer): private only (CK-120), behind the gate (src/gate.ts).
// Rotationkit shows its own "not available yet" page for games it can't show.

/** Value of ROTATIONKIT_BASE_URL until rotationkit has a production URL. */
export const ROTATIONKIT_PLACEHOLDER = 'https://ROTATIONKIT-PLACEHOLDER.invalid';

/**
 * Base URL of rotationkit. Deep link: `${ROTATIONKIT_BASE_URL}/?game=<gameId>`.
 * PLACEHOLDER: rotationkit has no production URL yet (not merged to main). See PROJECT.md "Open questions".
 * While it is the placeholder, the app hides the "Rotations ↗" action; setting a real URL here turns it on (private site only).
 */
export const ROTATIONKIT_BASE_URL: string = ROTATIONKIT_PLACEHOLDER;

/** True once ROTATIONKIT_BASE_URL is a real http(s) URL rather than the placeholder. */
export const isRotationkitConfigured = (base: string = ROTATIONKIT_BASE_URL) => base !== ROTATIONKIT_PLACEHOLDER && /^https?:\/\/\S+$/.test(base);

export const rotationkitUrl = (gameId: string, base = ROTATIONKIT_BASE_URL) => `${base.replace(/\/+$/, '')}/?game=${encodeURIComponent(gameId)}`;

/** Shell's handling of GameCard's "open game" action: the rotationkit deep link in a new tab. */
export function openGameInRotationkit(gameId: string, open: (url: string) => void = (url) => window.open(url, '_blank', 'noopener')) {
  open(rotationkitUrl(gameId));
}

/** GameCard's "open game" handler, or none while rotationkit has no URL (GameCard offers the action only with one). */
export const openGameHandler = (): ((gameId: string) => void) | undefined => (isRotationkitConfigured() ? (id) => openGameInRotationkit(id) : undefined);
