// One floating tooltip per widget for every [data-tip] element (hover + keyboard focus).

import { neutralProps, oppMark } from './matchupLink';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type SyntheticEvent } from 'react';
import { GAME_LINK_TIP, LogoImg, triBadge } from '../gate';
import { TEAM_BY_ID } from '../data/teams';
import { SCORE } from '../data/whole';
import { claimPopup, holdPopup, onLink, pinPopup, POPUP_GRACE_MS, releasePopup } from './popupGate';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { useLive } from './live';
import { drawScaled, popScale } from './popScale';
import { finalScore, nationalTv } from '../data/model';
import { NoteMark } from './NoteMark';

/** A left edge for a box `w` px wide near `x`, kept 8 px inside the viewport. */
export const clampX = (x: number, w: number) => Math.max(8, Math.min(x, document.documentElement.clientWidth - w - 8));

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const KIND = { g: 'game', r: 'rest', t: 'tonight', x: 'cut' } as const;

/** A game day of a strip from the team's side: "vs LAL" at home / "@ DEN" away (CK-179), the opponent's logo, its hoopsjunkie page. */
export interface StripGame {
  /** The team is at home. */
  home: boolean;
  opponentId: number;
  opponent: string;
  url?: string;
  /** The game itself, for its live score (CK-21). */
  game?: ScheduleGame;
}

/** A strip square's red LIVE tag and the score so far from the team's side, while the game is being played (CK-21). */
function StripLive({ game, home }: { game: ScheduleGame; home: boolean }) {
  const { live } = useLive(game);
  if (!live) return null;
  const [mine, theirs] = home ? [live.home, live.away] : [live.away, live.home];
  return (
    <span className="ck-tip-live" data-testid="tip-live">
      <span className="ck-live-tag">LIVE</span> {mine}–{theirs}
    </span>
  );
}
/**
 * A strip square's result from the team's side (CK-78): "win" / "loss" once the game is final, undefined before
 * (not played, live) and on rest days. The square carries it as `data-result` and takes its colour from that, so a
 * host that hides scores (the gauntlet) can switch the colours off with one CSS rule.
 */
export function stripResult(g: StripGame | undefined): 'win' | 'loss' | undefined {
  if (!g?.game) return undefined;
  const team = g.home ? g.game.homeTeam.teamId : g.game.awayTeam.teamId;
  const r = finalScore(g.game, team);
  return r ? (r.win ? 'win' : 'loss') : undefined;
}

/**
 * The host's lookup for a strip's games: the stretch's game ids (`data-tip-games`) → ET date → that game from the
 * team's side (the team is the one every game shares).
 */
export type StripGames = (ids: readonly string[]) => ReadonlyMap<string, StripGame> | undefined;

/** Something the page draws under a tip's day strip (CK-168: a Road trip's map), by the tipped element; none: nothing. */
export type TipUnder = (el: Element) => ReactNode;
/** Its height (px); in a low window less, and under the least it is left out, so the tip stays on the screen. */
const UNDER_H = 190;
const UNDER_MIN_H = 90;

/** How long a tooltip with a day strip stays after the pointer leaves its element without moving towards the tip. */
export const STRIP_CLOSE_MS = POPUP_GRACE_MS;
/** The same after a move towards the tip: a hand that slows down or stops for a moment on the way keeps it. */
export const STRIP_TOWARDS_MS = 300;

/**
 * A day strip under the text, from `data-tip-days` ("YYYY-MM-DD:g|r|t" joined by spaces — a game, a rest day,
 * tonight; scheduleTags mergedDays, runs runTipDays; dayRow adds the nights of a back-to-back, "gb" / "tb", their days
 * on the app's yellow, and "x5", five days off left out: "… 5 days off"): one square per day — a game day with the matchup ("LAL" /
 * "@ DEN", the opponent's logo, the score once played) and a link to its page, a rest day empty with a dashed edge, tonight highlighted —
 * the day of the month under each, the month under the first and the 1st. A game on US national TV gets a green "TV"
 * tag in its square's corner (CK-104); hovering the square or the tag shows who shows it, a click on the tag pins it.
 */
function DayStrip({ days, games, onPin }: { days: string; games?: ReadonlyMap<string, StripGame>; onPin?: () => void }) {
  const cells = days.split(' ').map((d) => ({ date: d.slice(0, 10), kind: KIND[d[11] as keyof typeof KIND] ?? 'rest', b2b: d[12] === 'b', n: Number(d.slice(12)) || 0 }));
  // CK-104: the square whose national-TV line shows (hover / focus), and the one a click on its tag pinned
  const [tvHover, setTvHover] = useState<string>();
  const [tvPinned, setTvPinned] = useState<string>();
  const tvShown = tvPinned ?? tvHover;
  return (
    <div className="ck-tip-days" data-testid="tip-days">
      {cells.map(({ date, kind, b2b, n }, i) => {
        if (kind === 'cut')
          return (
            <span key={date} className="ck-tip-cut" data-testid="tip-cut" data-date={date} data-days={n}>
              … {n} days off
            </span>
          );
        const day = Number(date.slice(8, 10));
        const g = kind !== 'rest' ? games?.get(date) : undefined;
        const result = stripResult(g);
        const score = g?.game && finalScore(g.game, (g.home ? g.game.homeTeam : g.game.awayTeam).teamId);
        const tv = g?.game ? nationalTv(g.game) : [];
        const tvText = tv.length ? `National TV: ${tv.join(' · ')}` : undefined;
        const tvProps = tvText ? { 'data-tv': '', onMouseEnter: () => setTvHover(date), onMouseLeave: () => setTvHover((d) => (d === date ? undefined : d)) } : {};
        const body = g ? (
          <>
            {TEAM_BY_ID.has(g.opponentId) && (
              <span className="ck-sq-logo">
                <LogoImg teamId={g.opponentId} size={16} beside />
              </span>
            )}
            <span className="ck-tip-match" {...neutralProps(g.game?.isNeutral)}>
              {oppMark(g.game, g.home)} <span {...triBadge(g.opponentId)}>{g.opponent}</span>
            </span>
            {g.game && <StripLive game={g.game} home={g.home} />}
            {score && (
              <span className="ck-tip-score" data-score="" data-testid="tip-score">
                {score.score}-{score.oppScore}
              </span>
            )}
          </>
        ) : null;
        return (
          <span key={date} className={`ck-tip-day ck-tip-${kind}`} data-date={date} data-menu-game={g?.game?.gameId} data-kind={kind} data-b2b={b2b || undefined} data-testid="tip-day" {...tvProps}>
            {g?.url ? (
              <a className="ck-tip-sq" href={g.url} target="_blank" rel="noopener noreferrer" data-result={result} title={GAME_LINK_TIP} aria-label={`${g.home ? 'home to' : 'at'} ${g.opponent}. ${GAME_LINK_TIP}`} data-testid="tip-game">
                {body}
              </a>
            ) : (
              <i className="ck-tip-sq" data-result={result} aria-label={kind === 'rest' ? 'rest day' : g ? `${g.home ? 'home to' : 'at'} ${g.opponent}` : undefined}>
                {body}
              </i>
            )}
            {tvText && (
              <span
                className="ck-tip-tv"
                data-testid="tip-tv"
                data-pinned={tvPinned === date || undefined}
                role="button"
                tabIndex={0}
                aria-label={tvText}
                onFocus={() => setTvHover(date)}
                onBlur={() => setTvHover((d) => (d === date ? undefined : d))}
                onClick={() => {
                  if (tvPinned === date) return setTvPinned(undefined);
                  setTvPinned(date);
                  onPin?.();
                }}
              >
                TV
              </span>
            )}
            {tvText && tvShown === date && (
              <span className={`ck-tip-tvtext ck-tip-tvtext-${i < cells.length / 2 ? 'start' : 'end'}`} data-testid="tip-tv-text" role="tooltip">
                {tvText}
              </span>
            )}
            {/* the game's note mark (CK-106) in the corner the TV tag leaves free; "+" on hover without a note */}
            {g?.game && <NoteMark game={g.game} add className=" ck-note-sq" />}
            <span className="ck-tip-num">{i === 0 || date.slice(5, 7) !== cells[i - 1]!.date.slice(5, 7) || cells[i - 1]!.kind === 'cut' ? `${MONTHS[Number(date.slice(5, 7)) - 1]} ${day}` : day}</span>
          </span>
        );
      })}
    </div>
  );
}

/**
 * One floating tooltip for every `[data-tip]` element in the widget, shown on hover and keyboard focus. Fixed
 * positioning, so cells with overflow: hidden don't clip it, and clamped into the viewport. A tip with a day strip
 * stays while the pointer is anywhere over it or, at any speed, on its way to it, so a game square can be clicked (only
 * the squares take the pointer; the rest of the tip lets it through, so its box is checked, not the event's target);
 * `games` gives the strip its matchups (none: plain squares). Streaks and series chips have their own popups, so the
 * tooltip ignores them (also inside an element with a tip). Open and "has a strip" are kept in refs too: a fast sweep
 * fires the next mouseover before React re-renders. One popup at a time across every hook (popupGate).
 * CK-88: a click on the element pins its tip — it stays when the pointer leaves, until Escape, a click outside it or
 * another click on the element; a click on another tipped element moves the pin; a click on a link pins nothing.
 * CK-152: an element whose click does something of its own (`data-tip-act`) closes its tip instead of pinning it.
 * While pinned, a scroll moves it with its element (it closes when the element is gone).
 * `under` adds a part under the strip.
 */
export function useTooltip(games?: StripGames, under?: TipUnder) {
  const [tip, setTip] = useState<{ text: string; days?: string; ids?: string; under?: ReactNode; x: number; top: number; bottom: number; /** --slate-pop-scale (CK-66) */ s: number }>();
  const ref = useRef<HTMLDivElement>(null);
  const closer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const shown = useRef<'plain' | 'days'>(undefined);
  /** the pinned tip's element (CK-88) */
  const pinned = useRef<Element>(undefined);
  /** the element whose tip is shown */
  const current = useRef<Element>(undefined);
  const [isPinned, setPinned] = useState(false);
  const [hide] = useState(() => {
    const h = () => {
      clearTimeout(closer.current);
      if (!shown.current) return;
      shown.current = undefined;
      pinned.current = undefined;
      setPinned(false);
      releasePopup(h);
      setTip(undefined);
    };
    return h;
  });
  /** the wait running now is the longer one, after a move towards the tip */
  const towards = useRef(false);
  const keep = () => {
    clearTimeout(closer.current);
    closer.current = undefined;
    towards.current = false;
  };
  const later = (ms = STRIP_CLOSE_MS) => {
    keep();
    if (pinned.current) return;
    towards.current = ms > STRIP_CLOSE_MS;
    closer.current = setTimeout(hide, ms);
  };
  /** the pointer (none after a key press: the keyboard is in use) and how far from the tip it was */
  const point = useRef<{ x: number; y: number }>(undefined);
  const away = useRef(Infinity);
  /** px from the pointer to the tip's box: 0 over it */
  const distance = () => {
    const r = ref.current?.getBoundingClientRect();
    const p = point.current;
    return r?.width && p ? Math.hypot(Math.max(r.left - p.x, 0, p.x - r.right), Math.max(r.top - p.y, 0, p.y - r.bottom)) : Infinity;
  };
  /** the pointer is over a tip with a day strip */
  const [held] = useState(() => () => shown.current === 'days' && distance() === 0);
  // leaving: a tip with a strip stays for the trip into it, a plain one goes at once; a pinned one stays
  // (a wait already running goes on: only a move towards the tip starts it again)
  const leave = () => (pinned.current || held() ? keep() : shown.current !== 'days' ? hide() : closer.current === undefined ? later() : undefined);
  const tipOf = (target: Element) => {
    const el = target.closest?.('[data-tip]');
    // A streak, a series chip or a note mark has its popup instead
    return !el || target.closest?.('[data-streak], [data-series-game], [data-note-mark]') ? undefined : el;
  };
  const place = (el: Element) => {
    const r = el.getBoundingClientRect();
    current.current = el;
    const text = el.getAttribute('data-tip')!;
    const days = el.getAttribute('data-tip-days') ?? undefined;
    const ids = el.getAttribute('data-tip-games') ?? undefined;
    shown.current = days ? 'days' : 'plain';
    holdPopup(hide, days ? held : undefined);
    const s = popScale(el);
    setTip((t) => (t && t.text === text && t.days === days && t.x === r.left + r.width / 2 && t.top === r.top && t.s === s ? t : { text, days, ids, under: days && under?.(el), x: r.left + r.width / 2, top: r.top, bottom: r.bottom, s }));
  };
  const show = (e: SyntheticEvent) => {
    const target = e.target as Element;
    if (ref.current?.contains(target)) return keep();
    // over the tip's own box, what lies under it opens nothing
    if (e.type === 'mouseover' && held()) return keep();
    const el = tipOf(target);
    if (!el) return leave();
    // pinned: another element's tip waits for the pin to end, and so does a hover while another hook's popup is pinned
    if (pinned.current && pinned.current !== el) return;
    if (!claimPopup(hide)) return;
    keep();
    // where the way to the tip starts, for its first move
    if (e.type === 'mouseover') point.current = { x: (e.nativeEvent as MouseEvent).clientX, y: (e.nativeEvent as MouseEvent).clientY };
    place(el);
  };
  const pin = (el: Element) => {
    claimPopup(hide, true);
    keep();
    place(el);
    pinned.current = el;
    setPinned(true);
    pinPopup(hide, true);
  };
  const click = (e: SyntheticEvent) => {
    const target = e.target as Element;
    if (ref.current?.contains(target) || onLink(target)) return;
    const el = tipOf(target);
    if (!el) return;
    if (pinned.current === el || el.hasAttribute('data-tip-act')) return hide();
    pin(el);
  };
  /** CK-202: a finger has no hover: pins the tip of what was tapped, a link's too; false when there is none, or it is open already. */
  const tap = (target: Element) => {
    const el = ref.current?.contains(target) ? undefined : tipOf(target);
    if (!el || pinned.current === el || el.hasAttribute('data-tip-act')) return false;
    pin(el);
    return true;
  };
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !tip) return;
    // placed by its drawn size (CK-66: --slate-pop-scale)
    const frame = el.querySelector<HTMLElement>('.ck-tip-under');
    if (frame) [frame.style.height, frame.style.display] = [`${UNDER_H}px`, ''];
    let { w, h } = drawScaled(el, tip.s);
    // A tip with a strip takes the pointer on its squares, so it never covers the top bar (it opens below its element
    // instead): a tip that opened under a resting pointer must not sit on the controls the next click goes to
    const floor = tip.days ? (document.querySelector('[data-testid="top-bar"]')?.getBoundingClientRect().bottom ?? 0) + 4 : 4;
    if (frame) {
      // as tall as the roomier side of the element allows
      const over = h - Math.max(tip.top - 6 - floor, document.documentElement.clientHeight - 8 - tip.bottom - 6);
      const fits = UNDER_H - Math.ceil(over / tip.s);
      if (over > 0) {
        if (fits < UNDER_MIN_H) frame.style.display = 'none';
        else frame.style.height = `${fits}px`;
        ({ w, h } = drawScaled(el, tip.s));
      }
    }
    el.style.left = `${clampX(tip.x - w / 2, w)}px`;
    const above = tip.top - h - 6;
    el.style.top = `${above >= floor ? above : tip.bottom + 6}px`;
    away.current = distance();
  });
  useEffect(() => {
    if (!tip) return;
    // a pinned tip follows its element; an unpinned one closes
    const scrolled = () => {
      const el = pinned.current;
      if (el?.isConnected) place(el);
      else hide();
    };
    window.addEventListener('scroll', scrolled, true);
    return () => window.removeEventListener('scroll', scrolled, true);
  });
  // A tip with a strip: the pointer over its box keeps it, each move towards it starts the longer wait, any other move
  // the short one, once. Capture, so the pointer is known before any hook's own hover handler asks (popupGate)
  const hasStrip = !!tip?.days;
  useEffect(() => {
    if (!hasStrip) return;
    const move = (e: MouseEvent) => {
      point.current = { x: e.clientX, y: e.clientY };
      if (e.type !== 'mousemove') return;
      const d = distance();
      const nearer = d < away.current;
      const farther = d > away.current;
      away.current = d;
      if (d === 0) keep();
      else if (current.current?.contains(e.target as Node)) return;
      else if (nearer) later(STRIP_TOWARDS_MS);
      else if (closer.current === undefined || (farther && towards.current)) later();
    };
    const key = () => (point.current = undefined);
    window.addEventListener('mouseover', move, true);
    window.addEventListener('mousemove', move, true);
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('mouseover', move, true);
      window.removeEventListener('mousemove', move, true);
      window.removeEventListener('keydown', key, true);
      point.current = undefined;
    };
    // refs only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasStrip]);
  // a pinned tip closes on Escape and on a press outside it and its element
  useEffect(() => {
    if (!isPinned) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && hide();
    const outside = (e: PointerEvent) => {
      const t = e.target as Element;
      if (!ref.current?.contains(t) && !pinned.current?.contains(t)) hide();
    };
    window.addEventListener('keydown', esc);
    window.addEventListener('pointerdown', outside, true);
    return () => {
      window.removeEventListener('keydown', esc);
      window.removeEventListener('pointerdown', outside, true);
    };
  }, [isPinned, hide]);
  useEffect(() => hide, [hide]);
  const strip = tip?.days && tip.ids && games ? games(tip.ids.split(' ')) : undefined;
  // a pinned TV line in the strip (CK-104) pins the whole pop-up, so it stays when the pointer leaves
  const pinShown = () => {
    if (pinned.current || !current.current) return;
    keep();
    pinned.current = current.current;
    setPinned(true);
    pinPopup(hide, true);
  };
  return {
    tap,
    handlers: { onMouseOver: show, onFocus: show, onMouseLeave: leave, onBlur: () => (pinned.current ? undefined : hide()), onClick: click },
    node: tip && (
      <div ref={ref} className={`ck-tooltip${tip.days ? ' ck-tooltip-days' : ''}`} role="tooltip" data-testid="tooltip" data-pinned={isPinned || undefined} data-capture-exclude="true" onMouseEnter={keep} onMouseLeave={leave}>
        {tip.text.split(SCORE).map((t, i) => (i % 2 ? <span key={i} className="ck-whole">{t}</span> : t))}
        {tip.days && <DayStrip key={`${tip.days} ${tip.ids}`} days={tip.days} games={strip} onPin={pinShown} />}
        {tip.under && (
          <div key={`under ${tip.ids}`} className="ck-tip-under" data-testid="tip-under">
            {tip.under}
          </div>
        )}
      </div>
    ),
  };
}
