// @vitest-environment jsdom
// CK-115: weather on the travel map — the marks, the "big change" rule, the one request (nothing asked out of range),
// and the map's labels / lines / legs with a stand-in forecast.
import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { COLD_FEELS_LIKE_C } from '../src/data/cold';
import { addDays } from '../src/data/model';
import { BIG_CHANGE_C, deg, legChange, marksOf, skyOf, weatherInRange, weatherOf, weatherRequest, wxWords, type GameWeather } from '../src/data/weather';
import { focusLayout, TravelMap } from '../src/map/TravelMap';
import { gameTravel } from '../src/map/travel';
import { createMapWeather } from '../src/map/weather';
import { data } from './feed';

const W = 613;
const game = (away: string, home: string, date: string) => data.games.find((g) => g.awayTeam.teamTricode === away && g.homeTeam.teamTricode === home && g.dateEt === date)!;
const colors = (awayId: number) => (id: number) => (id === awayId ? 'a' : 'b') as 'a' | 'b';
const wx = (temp: number, sky: GameWeather['sky'] = 'clear', feels = temp): GameWeather => ({ temp, feels, sky });

const G = game('WAS', 'BOS', '2026-12-16');
const NOW = Date.parse(`${G.dateEt}T15:00:00Z`);

/** A stand-in Open-Meteo answer: every place at `temp` and `code` every hour of the request, or per place. */
function answer(url: string, per: (place: number) => { temp: number; feels?: number; code: number }) {
  const q = new URL(url).searchParams;
  const n = q.get('latitude')!.split(',').length;
  const start = Date.parse(`${q.get('start_date')}T00:00:00Z`);
  const end = Date.parse(`${q.get('end_date')}T23:00:00Z`);
  const time = Array.from({ length: (end - start) / 3_600_000 + 1 }, (_, i) => new Date(start + i * 3_600_000).toISOString().slice(0, 16));
  return Array.from({ length: n }, (_, i) => {
    const p = per(i);
    return { hourly: { time, temperature_2m: time.map(() => p.temp), apparent_temperature: time.map(() => p.feels ?? p.temp), weather_code: time.map(() => p.code) } };
  });
}

describe('marks', () => {
  it('WMO codes → pictures', () => {
    expect([0, 1, 2, 3, 45, 61, 66, 80, 71, 75, 86, 95, 99].map(skyOf)).toEqual(['clear', 'clear', 'cloud', 'cloud', 'cloud', 'rain', 'rain', 'rain', 'snow', 'snow', 'snow', 'storm', 'storm']);
  });
  it('snow, a storm, feels-like at the cold mark\'s limit, 35° or more: marked; a mild night is not', () => {
    expect(marksOf(wx(-2, 'snow'))).toEqual(['snow']);
    expect(marksOf(wx(20, 'storm'))).toEqual(['storm']);
    expect(marksOf(wx(-4, 'clear', COLD_FEELS_LIKE_C))).toEqual(['cold']);
    expect(marksOf(wx(-4, 'clear', COLD_FEELS_LIKE_C + 1))).toEqual([]);
    expect(marksOf(wx(35))).toEqual(['heat']);
    expect(marksOf(wx(34.4))).toEqual([]);
    expect(marksOf(wx(12, 'rain'))).toEqual([]);
  });
  it('words: "−6° snow" with a real minus', () => {
    expect(wxWords(wx(-6.2, 'snow'))).toBe('−6° snow');
    expect(deg(0.3)).toBe('0°');
  });
});

describe('the big change on a leg', () => {
  it(`${BIG_CHANGE_C}° or more apart: "24° → −6°, snow"`, () => {
    expect(legChange(wx(24), wx(-6, 'snow'))).toBe('24° → −6°, snow');
    expect(legChange(wx(20), wx(20 - BIG_CHANGE_C))).toBe('20° → 5°');
    expect(legChange(wx(20), wx(20 - BIG_CHANGE_C + 1))).toBeUndefined();
  });
  it('snow or a storm at one end only: shown however close the temperatures', () => {
    expect(legChange(wx(2), wx(0, 'snow'))).toBe('2° → 0°, snow');
    expect(legChange(wx(20, 'storm'), wx(22))).toBe('20°, storm → 22°');
    expect(legChange(wx(0, 'snow'), wx(1, 'snow'))).toBeUndefined();
    expect(legChange(wx(0, 'snow'), wx(5, 'storm'))).toBeUndefined();
  });
  it('an end unknown: nothing', () => {
    expect(legChange(undefined, wx(-6, 'snow'))).toBeUndefined();
  });
});

describe('the request', () => {
  it('from 2 days back to 14 ahead only', () => {
    expect(weatherInRange(addDays(G.dateEt, -2), NOW)).toBe(true);
    expect(weatherInRange(addDays(G.dateEt, -3), NOW)).toBe(false);
    expect(weatherInRange(addDays(G.dateEt, 14), NOW)).toBe(true);
    expect(weatherInRange(addDays(G.dateEt, 15), NOW)).toBe(false);
  });
  it('one request for every place with a game in range, each place once; dates within the forecast', () => {
    const ask = weatherRequest(data.games, NOW)!;
    const q = new URL(ask.url).searchParams;
    expect(ask.places.length).toBe(new Set(ask.places).size);
    expect(q.get('latitude')!.split(',')).toHaveLength(ask.places.length);
    expect(q.get('start_date')! >= addDays(G.dateEt, -2)).toBe(true);
    expect(q.get('end_date')! <= addDays(G.dateEt, 15)).toBe(true);
    expect(q.get('hourly')).toBe('temperature_2m,apparent_temperature,weather_code');
  });
  it('a season long gone: nothing asked', () => {
    expect(weatherRequest(data.games, Date.parse('2030-01-01T12:00:00Z'))).toBeUndefined();
    const get = vi.fn(() => Promise.resolve([]));
    createMapWeather(get, () => Date.parse('2030-01-01T12:00:00Z')).open(data);
    expect(get).not.toHaveBeenCalled();
  });
  it('the store asks once, however often a map opens', async () => {
    const get = vi.fn((u: string) => Promise.resolve(answer(u, () => ({ temp: 3, code: 3 }))));
    const s = createMapWeather(get, () => NOW);
    s.open(data);
    s.open(data);
    await vi.waitFor(() => expect(s.get()).toBeDefined());
    s.open(data);
    expect(get).toHaveBeenCalledTimes(1);
    expect(s.get()!.get(G.gameId)).toEqual({ temp: 3, feels: 3, sky: 'cloud' });
    // games out of range get nothing even when the answer has hours for them
    const old = data.games.find((g) => g.dateEt < addDays(G.dateEt, -2))!;
    expect(s.get()!.has(old.gameId)).toBe(false);
  });
  it('the answer read at the hour of each tip-off', () => {
    const ask = weatherRequest([G], NOW)!;
    const a = answer(ask.url, () => ({ temp: 0, code: 0 }));
    const hour = new Date(Math.floor(Date.parse(G.startTimeUtc!) / 3_600_000) * 3_600_000).toISOString().slice(0, 16);
    const j = a[0]!.hourly.time.indexOf(hour);
    a[0]!.hourly.temperature_2m[j] = -7;
    a[0]!.hourly.weather_code[j] = 73;
    expect(weatherOf([G], ask, a, NOW).get(G.gameId)).toEqual({ temp: -7, feels: 0, sky: 'snow' });
  });
});

describe('on the map', () => {
  const tv = gameTravel(data, G);
  const here = G.homeTeam;
  const all = new Map(data.games.map((g) => [g.gameId, g.arenaCity === 'Boston' ? wx(-6, 'snow') : wx(24)]));
  it('the city\'s name carries its game\'s weather; a leg out of the snow shows the change next to its miles (WAS goes home after two nights in Boston)', () => {
    const lay = focusLayout(tv, colors(G.awayTeam.teamId), W, { wx: all });
    const self = lay.points.find((p) => p.isThis)!;
    expect(self.lines[0]!.wx).toEqual(wx(-6, 'snow'));
    const out = lay.lines.find((l) => l.key === 'WAS:next')!;
    expect(out.to.arena.city).toBe('Washington');
    expect(out.change).toBe('−6°, snow → 24°');
    expect(lay.labels.size).toBeGreaterThan(0);
    expect(here.teamTricode).toBe('BOS');
  });
  it('no weather: no change, no weather on the labels', () => {
    const lay = focusLayout(tv, colors(G.awayTeam.teamId), W);
    expect(lay.lines.every((l) => !l.change)).toBe(true);
    expect(lay.points.flatMap((p) => p.lines).every((l) => !l.wx)).toBe(true);
  });
  it('rendered: the temperature by the city, at the end of each line, the change on the leg and the credit', async () => {
    const get = vi.fn((u: string) => Promise.resolve(answer(u, () => ({ temp: -6, feels: -14, code: 73 }))));
    const store = createMapWeather(get, () => NOW);
    render(<TravelMap data={data} width={W} focus={G} pinned={false} testId="m" label="map" legend={null} idle={null} weather={store} />);
    await act(async () => {
      await vi.waitFor(() => expect(store.get()).toBeDefined());
    });
    const rows = screen.getByTestId('map-panel').querySelectorAll('.ck-tv-row[data-leg="this"]');
    expect(rows.length).toBe(2);
    rows.forEach((r) => expect(r.textContent).toMatch(/· −6° snow$/));
    const city = screen.getByTestId('m').querySelector('.ck-tv-this .ck-wx')!;
    expect(city.textContent).toBe('−6° ❄');
    expect(city.getAttribute('title')).toContain('Feels like −14°');
    expect(city.getAttribute('data-marks')).toBe('snow cold');
    expect(screen.getByTestId('map-weather-credit').textContent).toBe('Weather data by Open-Meteo.com');
    expect(get).toHaveBeenCalledTimes(1);
  });
  it('a bare map (the Slate panel\'s) asks nothing', () => {
    const get = vi.fn(() => Promise.resolve([]));
    render(<TravelMap data={data} width={W} focus={G} pinned={false} testId="m2" label="map" legend={null} idle={null} bare weather={undefined} />);
    expect(get).not.toHaveBeenCalled();
    expect(screen.getByTestId('m2').querySelector('.ck-wx')).toBeNull();
  });
});
