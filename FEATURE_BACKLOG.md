# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-114 — No live scores window and no Countdown button
**In short:** The "Pop out live scores" button and the "Countdown" button are gone from the site.
**Batch:** A
Owner, 2026-12-18 (screenshot of the "⧉ Pop out live scores" button): "cut the live scores thing from everything man nd keep it as an idea or something ill do it when i have more resources same for countdown".
Remove the "Pop out live scores" button and its floating window (CK-23, `LivePopout.tsx`) and the Slate's "⏱ Countdown" link (`slate/countdown.ts`, `CountdownLink`), with their code, styles, tests and the requests only they make. No gap is left where they were. The scores shown on the cards and lists themselves are NOT part of this: they stay as they are. The Slate package keeps building for the gauntlet (which drops its own Countdown button in gauntlet GT-70); if the gauntlet still imports something removed here, keep that export until GT-70 has shipped and say so in the report. Both are kept in IDEAS.md (I-17, I-18).
**Tests:** e2e: neither button on any screen, no gap; cards and lists still show scores; the package build and its tests pass.

### CK-115 — Weather on the travel map
**In short:** The travel map shows each city's temperature and weather at game time, and marks snow, extreme cold or heat and a big change from one city to the next.
**Batch:** B
Owner, 2026-12-18 (screenshot of the POR @ IND travel map: Portland → Indianapolis → Charlotte, Indianapolis → Inglewood, with the list of last / this / next games under it): "i think temeprature and extreme conditions like snow should appear on the map or in that little description at least cause going fro sunny to snow has to be a major factor".
Source: the one the cold mark already uses (CK-16, Open-Meteo, `slate/weather.ts`, `data/cold.ts`), free and without a key. It covers from 2 days back to 14 days ahead: outside that, nothing is shown and nothing is asked. One request per map opened (all its cities at once), kept for the visit; no request while the map is closed.
What to build, on every travel map (game, team):
- Next to each city's name on the map: the temperature at that game's tip-off (°C, feels-like in the hover) and a small weather picture (clear, cloud, rain, snow, storm).
- In the lines under the map, each game's line ends with the same ("−6° snow").
- Marked strongly, on the map and in the line: snow, feels-like at or below the cold mark's own limit (`COLD_FEELS_LIKE_C`), 35° or more, a storm.
- On a leg between two cities, next to the miles: the change when it is big, as "24° → −6°, snow" (shown when the two differ by 15° or more, or when one end has snow or a storm and the other does not). The 15° is Claude chat's number, easy to change.
- Open-Meteo's credit line where the cold mark's is.
Games further back than the source reaches show nothing (no made-up numbers).
**Tests:** unit: the marks and the "big change" rule from stand-in forecasts; out-of-range dates ask nothing. e2e (stand-in forecast): temperatures on the map and in the lines, the change on a leg, nothing for an old game, one request per map.
