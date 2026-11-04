/**
 * Ligas exibidas no calendário. `match` identifica a liga pelo OverviewPage da Leaguepedia.
 * TODO(leaguepedia-schema): confirmar os padrões de OverviewPage de cada liga na temporada atual
 * (ex.: LCS/CBLOL voltaram após a fase LTA? MSI/Worlds usam "<ano> Mid-Season Invitational" /
 * "<ano> Season World Championship").
 */
export const ESPORTS_LEAGUES = [
  { code: 'CBLOL', name: 'CBLOL', region: 'BR', match: /^(CBLOL|LTA South)\b/i },
  { code: 'LCK', name: 'LCK', region: 'KR', match: /^LCK\b/i },
  { code: 'LPL', name: 'LPL', region: 'CN', match: /^LPL\b/i },
  { code: 'LEC', name: 'LEC', region: 'EU', match: /^LEC\b/i },
  { code: 'LCS', name: 'LCS', region: 'NA', match: /^(LCS|LTA North)\b/i },
  { code: 'MSI', name: 'MSI', region: 'INT', match: /Mid-Season Invitational/i },
  { code: 'WORLDS', name: 'Worlds', region: 'INT', match: /Season World Championship/i },
] as const;

export type EsportsLeagueCode = (typeof ESPORTS_LEAGUES)[number]['code'];
export const ESPORTS_LEAGUE_CODES = ESPORTS_LEAGUES.map((l) => l.code) as [
  EsportsLeagueCode,
  ...EsportsLeagueCode[],
];

export function leagueFromOverviewPage(page: string): EsportsLeagueCode | null {
  return ESPORTS_LEAGUES.find((l) => l.match.test(page))?.code ?? null;
}
