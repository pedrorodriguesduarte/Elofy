import { type EsportsLeagueCode } from '@elofy/shared';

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

/** Fonte de calendário trocável (Leaguepedia hoje; API oficial se a Riot publicar). */
export interface EsportsCalendarSource {
  readonly name: string;
  readonly attribution: string;
  fetchMatches(range: { from: Date; to: Date }): Promise<EsportsMatch[]>;
}
