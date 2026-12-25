// "Rotations ↗" (rotationkit, the NBA rotation viewer): private only (CK-120), behind the gate (src/gate.ts).
// Rotationkit shows its own "not available yet" page for games it can't show.

/** Value of ROTATIONKIT_BASE_URL while rotationkit had no address. */
export const ROTATIONKIT_PLACEHOLDER = 'https://ROTATIONKIT-PLACEHOLDER.invalid';

/** Base URL of rotationkit ("Hoop Rotations"). Deep link: `${ROTATIONKIT_BASE_URL}/?game=<gameId>`. */
export const ROTATIONKIT_BASE_URL: string = 'https://rotationkit.vercel.app';

/** "Rotations ↗" on every finished game's row and card: off until the owner asks for it (the Slate's game menu has the link, CK-165). */
export const ROTATIONS_ON_CARDS: boolean = false;

/** True once ROTATIONKIT_BASE_URL is a real http(s) URL rather than the placeholder. */
export const isRotationkitConfigured = (base: string = ROTATIONKIT_BASE_URL) => base !== ROTATIONKIT_PLACEHOLDER && /^https?:\/\/\S+$/.test(base);

export const rotationkitUrl = (gameId: string, base = ROTATIONKIT_BASE_URL) => `${base.replace(/\/+$/, '')}/?game=${encodeURIComponent(gameId)}`;

/** Shell's handling of GameCard's "open game" action: the rotationkit deep link in a new tab. */
export function openGameInRotationkit(gameId: string, open: (url: string) => void = (url) => window.open(url, '_blank', 'noopener')) {
  open(rotationkitUrl(gameId));
}

/** GameCard's "open game" handler, or none while ROTATIONS_ON_CARDS is off (GameCard offers the action only with one). */
export const openGameHandler = (): ((gameId: string) => void) | undefined => (ROTATIONS_ON_CARDS && isRotationkitConfigured() ? (id) => openGameInRotationkit(id) : undefined);
