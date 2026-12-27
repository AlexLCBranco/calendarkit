// Share (CK-103): what the Share menus do — copy a link, copy / save / share a picture — and the one setting, the
// site's name and address on the pictures. The menus are in ShareMenu.tsx; the links are the host's (App.tsx shareUrlOf).

import { createContext, type ReactNode } from 'react';
import { PRIVATE_SITE } from '../gate';
import { SITE_NAME } from '../pageTitle';
import { canvasToBlob, writePng, type CopyOut } from './copyAsImage';
import { createValueStore, useValue } from './valueStore';
import type { ScheduleGame } from '../shared/nba-schedule/parse';

/** What the shell gives the Share menus under it (the header's, a game's, a selection's); none: a host without links. */
export interface ShareLinks {
  /** The page on screen as a link, with `games` outlined; undefined: no links here. */
  page(games?: readonly string[]): string | undefined;
  /** A game's night: the league's Slate on its day with the game outlined. */
  night(gameId: string, date: string): string | undefined;
}
export const ShareContext = createContext<ShareLinks | undefined>(undefined);

/** The site's name and address on Share's pictures: remembered when it differs from the site's default. */
export const SHARE_STRIP_KEY = 'ck:sharestrip:v1';
// @site copy-name different: Pictures made with Share: always with the site's name and address on the public site, only when you switch it on on the private one
/** Off on the owner's own site (his pictures go on the whiteboard); the public one always has it, with no switch (CK-122). */
export const STRIP_DEFAULT = !PRIVATE_SITE /* @site copy-name */;

function stored(): boolean {
  try {
    const v = localStorage.getItem(SHARE_STRIP_KEY);
    return v === 'on' ? true : v === 'off' ? false : STRIP_DEFAULT;
  } catch {
    return STRIP_DEFAULT; // storage blocked: the default
  }
}

export const shareStrip = createValueStore<boolean>(stored());

export function setShareStrip(on: boolean) {
  shareStrip.set(on);
  try {
    if (on === STRIP_DEFAULT) localStorage.removeItem(SHARE_STRIP_KEY);
    else localStorage.setItem(SHARE_STRIP_KEY, on ? 'on' : 'off');
  } catch {
    // storage blocked: the switch still works for this visit
  }
}

export const useShareStrip = () => useValue(shareStrip);

/** The site's own address without "https://" ("host/calendar"): the address a picture leads back to. */
export const siteAddress = (loc: Pick<Location, 'host' | 'pathname'> = window.location) => `${loc.host}${loc.pathname.replace(/\/(index\.html)?$/, '')}`;

/** How a Share picture ends: the strip when the setting is on; off the clipboard unless it is copied. */
export const pictureOut = (clipboard: boolean): CopyOut => ({ clipboard, ...(!PRIVATE_SITE /* @site copy-name */ || shareStrip.get() ? { strip: { name: SITE_NAME, address: siteAddress() } } : {}) });

/** A picture's file name: "calendarkit-<what>-<YYYY-MM-DD>.png". */
export function pictureName(what: string, now = new Date()): string {
  const slug = what.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return `${SITE_NAME.toLowerCase().replaceAll(' ', '-')}${slug ? `-${slug}` : ''}-${day}.png`;
}

export async function copyLink(url: string): Promise<void> {
  await navigator.clipboard.writeText(url);
}

/** The picture to the clipboard (it is made off the clipboard first, so the strip setting applies). */
export async function copyPicture(canvas: HTMLCanvasElement): Promise<void> {
  await writePng(await canvasToBlob(canvas, 'image/png'));
}

/** The picture as a download. */
export async function savePicture(canvas: HTMLCanvasElement, name: string): Promise<void> {
  const blob = await canvasToBlob(canvas, 'image/png');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.rel = 'noopener';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** A phone: a touch screen whose browser can hand a picture to the system's share sheet. */
export function canShareFiles(): boolean {
  try {
    const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    return coarse && typeof navigator.share === 'function' && !!navigator.canShare?.({ files: [new File([''], 'x.png', { type: 'image/png' })] });
  } catch {
    return false;
  }
}

/** The phone's share sheet with the picture and the link. */
export async function sharePicture(canvas: HTMLCanvasElement, name: string, url?: string): Promise<void> {
  const blob = await canvasToBlob(canvas, 'image/png');
  await navigator.share({ files: [new File([blob], name, { type: 'image/png' })], ...(url ? { url } : {}), title: SITE_NAME });
}

/** Draws a game's Share button (with its menu) beside its "↗" for the game and its day; none (no host): no button. */
export type GameShareRender = (game: ScheduleGame) => ReactNode;
export const GameShareContext = createContext<GameShareRender | undefined>(undefined);
