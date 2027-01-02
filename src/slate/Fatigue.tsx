// Schedule fatigue for one team in one game, readable without hovering: a yellow "B2B" badge, the two
// nights of the back-to-back as a house (home) or a plane (away) — always in time order, tonight solid, the other night
// faded — and a 3-in-4 chip. One component for the League List and the Team List (the league week marks the tricodes: FatigueMark). A team with none
// of it gets an empty slot of the same width, so rows stay aligned. The tooltip (shared floating one, [data-tip]) adds
// details: which leg, the 3-in-4 stretch, the days around tonight as squares (data-tip-days, a strip).
// A dot in the badge says which leg tonight is — beside the first B on the 1st night (they play again
// tomorrow), beside the second B on the 2nd night (they played yesterday); it never flips with the column. The chip is
// the merged 3-in-4 stretch: "4in6 · 2nd", the game's number in it also in a round mark on the chip's corner (CK-199).
// Few elements on purpose (every list row has two): a grid of at most 5 children, the icons drawn by CSS (fatigue.css).
// A break (2+ days between game dates, rest.ts) — a teal badge with the days ("4d"): filled
// when this game comes off the break, outlined when the break follows it; 2 days in a much quieter teal, so 3+ (abnormal
// rest) still stands out; its own tooltip gives the exact count ("4 days since the last game") over the same squares. It takes no width: it sits in the B2B badge's
// track when tonight isn't a back-to-back night, else in the 3-in-4 chip's; with both taken it is only in the pop-up's squares.
// A road trip or a homestand (CK-204, `trip`): "✈ 3/5" / "⌂ 2/3" in the run's own colour, in the two nights' place; on a
// back-to-back the count stands under tonight's own icon, which takes the colour. No track is added either way.

import { PRIVATE_SITE } from '../gate';
import { markTipProps, type TeamFatigue } from '../data/fatigue';
import { mergedChip, mergedLabel, ordinal, stretchMark } from '../data/scheduleTags';
import { restTier, restWords, shownGap } from '../data/rest';
import { tripCount, tripTip, tripTipProps, type Trip } from '../data/runs';

/** House (home) or plane (away) for one night; solid on tonight's game, faded on the other. Drawn in CSS. `trip`: tonight's, with its count under it. */
export const NightIcon = ({ home, tonight, trip }: { home: boolean; tonight: boolean; trip?: Trip }) => (
  <i className={`ck-fx-icon ck-fx-${home ? 'home' : 'away'}${tonight ? ' ck-fx-tonight' : ''}`} data-kind={home ? 'home' : 'away'} {...(trip && { 'data-trip': trip.run.kind, 'data-testid': 'trip', ...tripTipProps(trip) })}>
    {trip && <b className="ck-fx-count">{tripCount(trip)}</b>}
  </i>
);

/** "✈ 3/5" / "⌂ 2/3" on a night that is no back-to-back. */
export const TripMark = ({ trip, tips = true }: { trip: Trip; tips?: boolean }) => (
  <span className="ck-fx-trip" data-trip={trip.run.kind} data-testid="trip" {...(tips && tripTipProps(trip))}>
    <i className={`ck-fx-icon ck-fx-${trip.run.kind === 'home' ? 'home' : 'away'} ck-fx-tonight`} />
    <b className="ck-fx-count">{tripCount(trip)}</b>
  </span>
);

/**
 * The "B2B" badge with the leg dot: `leg` 1 → dot before the first B, 2 → after the second B. The public site tries
 * another one (CK-131, public.css): "B2B 1/2" outlined, "B2B 2/2" filled; the owner picks the winner after using both.
 */
// @site back-to-back-badge different: Back-to-backs: "B2B" with a dot on the Slate and "1/2", "2/2" on the calendars on the private site, "B2B 1/2" and "B2B 2/2" everywhere on the public one
export const B2BBadge = ({ leg }: { leg: 1 | 2 }) => !PRIVATE_SITE /* @site back-to-back-badge */ ? (
  <span className="ck-fx-b2b" data-leg={leg} data-night-badge={`${leg}/2`}>
    B2B {leg}/2
  </span>
) : (
  <span className="ck-fx-b2b" data-leg={leg}>
    {leg === 1 && <i className="ck-fx-leg" />}
    B2B
    {leg === 2 && <i className="ck-fx-leg" />}
  </span>
);

const ORD = ['', '1st', '2nd', '3rd'];

/** Plain-language summary for screen readers (the visible marks say the same). */
function label(team: string, f?: TeamFatigue, trip?: Trip): string {
  const parts: string[] = [];
  if (trip) parts.push(tripTip(trip).split(' · ')[1]!);
  const pair = f?.pairs[0];
  const night = f?.nights[0];
  if (pair && night) {
    const where = (c: string) => (c === 'H' ? 'home' : 'away');
    parts.push(`back-to-back, ${ORD[night]} night: ${where(pair.code[0]!)} then ${where(pair.code[1]!)}`);
  }
  if (f?.tif) parts.push(`${f.tif.merged.ids.length} games in ${f.tif.merged.days} days, tonight the ${ordinal(f.tif.merged.position)}`);
  if (f?.rest?.after) parts.push(`${f.rest.after.days} days since the last game`);
  if (f?.rest?.before) parts.push(`${f.rest.before.days} days until the next game`);
  return `${team}: ${parts.join(', ')}`;
}

/**
 * `badge`: the side the "B2B" badge sits on — the one nearest the team's logo (League List away column and the team's
 * own column: right; home / opponent column: left). Only the badge and the chip swap places: the night icons stay in
 * time order, and the leg dot stays on its B. `focusable`: a tab stop for the tooltip (Team List; in the league views
 * the tricode's mark already is one).
 */
export function Fatigue({ f, trip, team, badge = 'left', focusable = false, shortChip = false, tips = true }: { /** false: no floating tooltip (inside another pop-up, which it would close); the browser's own instead */ tips?: boolean; f?: TeamFatigue; /** the road trip or homestand the game is part of (CK-204: the Slate's cards and the League List's rows) */ trip?: Trip; team: string; badge?: 'left' | 'right'; focusable?: boolean; shortChip?: boolean }) {
  // `shortChip` — full size, but the chip shows the stretch only ("7in11") and its
  // track is narrower (the Slate's tight cards); tonight's place stays in the tooltip
  const pair = f?.pairs[0];
  const night = f?.nights[0];
  const cls = `ck-fx ck-fx-full${badge === 'right' ? ' ck-fx-mirror' : ''}${shortChip ? ' ck-fx-short' : ''}`;
  if (!trip && (!f || (!pair && !f.tif && !f.rest))) return <span className={`${cls} ck-fx-empty`} data-testid="fatigue" aria-hidden="true" />;
  const m = f?.tif?.merged;
  return (
    <span
      className={cls}
      data-testid="fatigue"
      data-code={pair?.code}
      data-night={night}
      data-tif={f?.tif?.position}
      data-stretch={m && `${mergedLabel(m)}/${m.position}`}
      {...(tips ? markTipProps(f) : { title: f?.tip })}
      aria-label={label(team, f, trip)}
      role="img"
      tabIndex={focusable ? 0 : undefined}
    >
      {pair && night && (
        <>
          <B2BBadge leg={night} />
          <NightIcon home={pair.code[0] === 'H'} tonight={night === 1} trip={night === 1 ? trip : undefined} />
          <NightIcon home={pair.code[1] === 'H'} tonight={night === 2} trip={night === 2 ? trip : undefined} />
        </>
      )}
      {trip && !pair && <TripMark trip={trip} tips={tips} />}
      {m && <span className={`ck-fx-chip ck-tif-pos-${Math.min(3, m.position)}`} {...stretchMark(m)}>{shortChip ? mergedLabel(m) : mergedChip(m)}</span>}
      {f?.rest && !(pair && m) && <RestChip f={f} slot={!pair ? 'b' : 'c'} tips={tips} />}
    </span>
  );
}

/**
 * The break badge — "4d", the days between the game dates, in a free track (`slot`). Filled: this game comes off the break;
 * outlined: the break follows it; a game with a break on both sides shows the one it comes off (filled) — unless only
 * the one after it is 3+ days, which then shows — and has both lines in its tooltip. 2 days: the quiet tier
 * (`data-tier="short"`). Its own data-tip (the floating tooltip takes the nearest one).
 */
export function RestChip({ f, slot, tips = true }: { f: TeamFatigue; slot: 'b' | 'c'; tips?: boolean }) {
  const rest = f.rest!;
  const { side, gap } = shownGap(rest);
  const days = gap.days;
  const tier = restTier(days);
  return (
    <span className={`ck-fx-rest ck-fx-rest-${side} ck-fx-rest-${slot}${tier === 'short' ? ' ck-fx-rest-short' : ''}`} data-break={side} data-tier={tier} data-break-both={rest.after && rest.before ? '' : undefined} data-days={days} {...(tips && markTipProps(f, restWords(rest).join('\n')))}>
      {days}d
    </span>
  );
}
