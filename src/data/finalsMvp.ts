// The Bill Russell NBA Finals MVP of every season, by the year the season ends (1969 = 1968-69, the first Finals with
// the award). Names and teams are written as on the NBA's own list; each was checked against a second source.
// Never add a season from memory: one that cannot be confirmed goes in FINALS_MVP_UNCONFIRMED and shows nothing.

/** Where the names come from and when they were read. */
export const FINALS_MVP_SOURCE = {
  list: 'https://www.nba.com/history/awards/finals-mvp (page updated 2026-06-14)',
  checkedAgainst:
    'https://en.wikipedia.org/wiki/Bill_Russell_NBA_Finals_Most_Valuable_Player_Award (every season agrees; Basketball-Reference, https://www.basketball-reference.com/awards/finals_mvp.html, refused automated reads)',
  read: '2026-12-16',
};

export interface FinalsMvp {
  player: string;
  /** The team he won it with, as the NBA's list names it */
  team: string;
}

export const FINALS_MVP: Record<number, FinalsMvp> = {
  2026: { player: 'Jalen Brunson', team: 'New York Knicks' },
  2025: { player: 'Shai Gilgeous-Alexander', team: 'Oklahoma City Thunder' },
  2024: { player: 'Jaylen Brown', team: 'Boston Celtics' },
  2023: { player: 'Nikola Jokic', team: 'Denver Nuggets' },
  2022: { player: 'Stephen Curry', team: 'Golden State Warriors' },
  2021: { player: 'Giannis Antetokounmpo', team: 'Milwaukee Bucks' },
  2020: { player: 'LeBron James', team: 'Los Angeles Lakers' },
  2019: { player: 'Kawhi Leonard', team: 'Toronto Raptors' },
  2018: { player: 'Kevin Durant', team: 'Golden State Warriors' },
  2017: { player: 'Kevin Durant', team: 'Golden State Warriors' },
  2016: { player: 'LeBron James', team: 'Cleveland Cavaliers' },
  2015: { player: 'Andre Iguodala', team: 'Golden State Warriors' },
  2014: { player: 'Kawhi Leonard', team: 'San Antonio Spurs' },
  2013: { player: 'LeBron James', team: 'Miami Heat' },
  2012: { player: 'LeBron James', team: 'Miami Heat' },
  2011: { player: 'Dirk Nowitzki', team: 'Dallas Mavericks' },
  2010: { player: 'Kobe Bryant', team: 'Los Angeles Lakers' },
  2009: { player: 'Kobe Bryant', team: 'Los Angeles Lakers' },
  2008: { player: 'Paul Pierce', team: 'Boston Celtics' },
  2007: { player: 'Tony Parker', team: 'San Antonio Spurs' },
  2006: { player: 'Dwyane Wade', team: 'Miami Heat' },
  2005: { player: 'Tim Duncan', team: 'San Antonio Spurs' },
  2004: { player: 'Chauncey Billups', team: 'Detroit Pistons' },
  2003: { player: 'Tim Duncan', team: 'San Antonio Spurs' },
  2002: { player: "Shaquille O'Neal", team: 'Los Angeles Lakers' },
  2001: { player: "Shaquille O'Neal", team: 'Los Angeles Lakers' },
  2000: { player: "Shaquille O'Neal", team: 'Los Angeles Lakers' },
  1999: { player: 'Tim Duncan', team: 'San Antonio Spurs' },
  1998: { player: 'Michael Jordan', team: 'Chicago Bulls' },
  1997: { player: 'Michael Jordan', team: 'Chicago Bulls' },
  1996: { player: 'Michael Jordan', team: 'Chicago Bulls' },
  1995: { player: 'Hakeem Olajuwon', team: 'Houston Rockets' },
  1994: { player: 'Hakeem Olajuwon', team: 'Houston Rockets' },
  1993: { player: 'Michael Jordan', team: 'Chicago Bulls' },
  1992: { player: 'Michael Jordan', team: 'Chicago Bulls' },
  1991: { player: 'Michael Jordan', team: 'Chicago Bulls' },
  1990: { player: 'Isiah Thomas', team: 'Detroit Pistons' },
  1989: { player: 'Joe Dumars', team: 'Detroit Pistons' },
  1988: { player: 'James Worthy', team: 'Los Angeles Lakers' },
  1987: { player: 'Magic Johnson', team: 'Los Angeles Lakers' },
  1986: { player: 'Larry Bird', team: 'Boston Celtics' },
  1985: { player: 'Kareem Abdul-Jabbar', team: 'Los Angeles Lakers' },
  1984: { player: 'Larry Bird', team: 'Boston Celtics' },
  1983: { player: 'Moses Malone', team: 'Philadelphia 76ers' },
  1982: { player: 'Magic Johnson', team: 'Los Angeles Lakers' },
  1981: { player: 'Cedric Maxwell', team: 'Boston Celtics' },
  1980: { player: 'Magic Johnson', team: 'Los Angeles Lakers' },
  1979: { player: 'Dennis Johnson', team: 'Seattle SuperSonics' },
  1978: { player: 'Wes Unseld', team: 'Washington Bullets' },
  1977: { player: 'Bill Walton', team: 'Portland Trail Blazers' },
  1976: { player: 'Jo Jo White', team: 'Boston Celtics' },
  1975: { player: 'Rick Barry', team: 'Golden State Warriors' },
  1974: { player: 'John Havlicek', team: 'Boston Celtics' },
  1973: { player: 'Willis Reed', team: 'New York Knicks' },
  1972: { player: 'Wilt Chamberlain', team: 'Los Angeles Lakers' },
  1971: { player: 'Kareem Abdul-Jabbar', team: 'Milwaukee Bucks' },
  1970: { player: 'Willis Reed', team: 'New York Knicks' },
  1969: { player: 'Jerry West', team: 'Los Angeles Lakers' },
};

/** Seasons (by end year) whose Finals MVP could not be confirmed in both sources: they show nothing. */
export const FINALS_MVP_UNCONFIRMED: number[] = [];

/** The first season with the award: the 1969 Finals. */
export const FINALS_MVP_FIRST = 1969;

export const finalsMvp = (year: number): FinalsMvp | undefined => FINALS_MVP[year];
