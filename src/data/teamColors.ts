// Each team's main color (the Cup's pills, the public site's tricode badges), lifted where it is near black or too light
// for white text on the dark page; and the text color that reads on it.

export const TEAM_COLOR: Readonly<Record<string, string>> = {
  ATL: '#c8102e', BOS: '#007a33', BKN: '#5a5f66', CHA: '#00788c', CHI: '#ce1141', CLE: '#860038', DAL: '#00538c',
  DEN: '#1d4e89', DET: '#c8102e', GSW: '#1d428a', HOU: '#ce1141', IND: '#1f4f9a', LAC: '#c8102e', LAL: '#552583',
  MEM: '#5d76a9', MIA: '#98002e', MIL: '#00471b', MIN: '#236192', NOP: '#2b4a7a', NYK: '#006bb6', OKC: '#007ac1',
  ORL: '#0077c0', PHI: '#006bb6', PHX: '#e56020', POR: '#e03a3e', SAC: '#5a2d81', SAS: '#6b7177', TOR: '#ce1141',
  UTA: '#4b2e83', WAS: '#e31837',
};
export const NO_TEAM_COLOR = '#3a3f4a';

const channel = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = (hex: string) => [0.2126, 0.7152, 0.0722].reduce((s, w, i) => s + w * channel(parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255), 0);
/** WCAG contrast of two "#rrggbb" colors (1 to 21). */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}
/** White where it reads (4.5 : 1), else black, which then does: one of the two always reaches it (a unit test checks all 30). */
export const textOn = (bg: string) => (contrast(bg, '#ffffff') >= 4.5 ? '#ffffff' : '#000000');
