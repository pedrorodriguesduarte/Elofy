import { type EsportsLeagueCode, type Role } from '@elofy/shared';

export type EsportsMatch = {
  /** Id estável: "<fonte>:<id na fonte>". */
  id: string;
  source: string;
  league: EsportsLeagueCode;
  tournament: string;
  stage: string | null;
  team1: string;
  team2: string;
  startsAt: Date;
  bestOf: number | null;
  team1Score: number | null;
  team2Score: number | null;
  winner: 1 | 2 | null;
};

/** Um jogador numa partida profissional (placar público, itens finais). */
export type ProPlayerGame = {
  id: string;
  gameId: string;
  player: string;
  champion: string;
  championKey: string;
  role: Role;
  team: string;
  opponentTeam: string | null;
  opponentChampion: string | null;
  kills: number;
  deaths: number;
  assists: number;
  win: boolean | null;
  items: string[];
  trinket: string | null;
  keystone: string | null;
  playedAt: Date;
  lengthSeconds: number | null;
  league: EsportsLeagueCode | null;
  tournament: string;
};

/** Fonte de calendário trocável (Leaguepedia hoje; API oficial se a Riot publicar). */
export interface EsportsCalendarSource {
  readonly name: string;
  readonly attribution: string;
  fetchMatches(range: { from: Date; to: Date }): Promise<EsportsMatch[]>;
  /** Placar recente. Ausente em fontes de teste que só simulam o calendário. */
  fetchProGames?(range: { from: Date; to: Date }): Promise<ProPlayerGame[]>;
}
