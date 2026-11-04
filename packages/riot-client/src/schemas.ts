import { z } from 'zod';

/**
 * Schemas tolerantes (looseObject): validam só os campos que o Elofy usa e
 * ignoram o resto, para não quebrar quando a Riot adicionar campos.
 */

export const accountSchema = z.looseObject({
  puuid: z.string(),
  gameName: z.string().optional(),
  tagLine: z.string().optional(),
});
export type AccountDto = z.infer<typeof accountSchema>;

export const summonerSchema = z.looseObject({
  puuid: z.string(),
  profileIconId: z.number().int(),
  summonerLevel: z.number().int(),
  revisionDate: z.number().optional(),
});
export type SummonerDto = z.infer<typeof summonerSchema>;

export const leagueEntrySchema = z.looseObject({
  puuid: z.string(),
  queueType: z.string(),
  tier: z.string().optional(),
  rank: z.string().optional(),
  leaguePoints: z.number().int(),
  wins: z.number().int(),
  losses: z.number().int(),
});
export type LeagueEntryDto = z.infer<typeof leagueEntrySchema>;

export const leagueListSchema = z.looseObject({
  tier: z.string(),
  queue: z.string(),
  entries: z.array(
    z.looseObject({
      puuid: z.string(),
      rank: z.string().optional(),
      leaguePoints: z.number().int(),
      wins: z.number().int(),
      losses: z.number().int(),
    }),
  ),
});
export type LeagueListDto = z.infer<typeof leagueListSchema>;

export const matchIdsSchema = z.array(z.string());

const perkStyleSchema = z.looseObject({
  description: z.string().optional(),
  style: z.number().int(),
  selections: z.array(z.looseObject({ perk: z.number().int() })),
});

export const participantSchema = z.looseObject({
  participantId: z.number().int(),
  puuid: z.string(),
  championId: z.number().int(),
  championName: z.string().optional(),
  teamId: z.number().int(),
  teamPosition: z.string().optional(),
  win: z.boolean(),
  kills: z.number().int(),
  deaths: z.number().int(),
  assists: z.number().int(),
  totalMinionsKilled: z.number().int().optional(),
  neutralMinionsKilled: z.number().int().optional(),
  visionScore: z.number().optional(),
  goldEarned: z.number().int().optional(),
  totalDamageDealtToChampions: z.number().int().optional(),
  champLevel: z.number().int().optional(),
  item0: z.number().int(),
  item1: z.number().int(),
  item2: z.number().int(),
  item3: z.number().int(),
  item4: z.number().int(),
  item5: z.number().int(),
  item6: z.number().int(),
  summoner1Id: z.number().int(),
  summoner2Id: z.number().int(),
  perks: z.looseObject({
    statPerks: z
      .looseObject({ defense: z.number().int(), flex: z.number().int(), offense: z.number().int() })
      .optional(),
    styles: z.array(perkStyleSchema),
  }),
  gameEndedInEarlySurrender: z.boolean().optional(),
  riotIdGameName: z.string().optional(),
  riotIdTagline: z.string().optional(),
});
export type ParticipantDto = z.infer<typeof participantSchema>;

export const matchSchema = z.looseObject({
  metadata: z.looseObject({ matchId: z.string(), participants: z.array(z.string()) }),
  info: z.looseObject({
    gameCreation: z.number(),
    // TODO(riot-doc): unidade de gameDuration (segundos desde o patch 11.20, ms antes). Tratado em normalize.
    gameDuration: z.number(),
    gameEndTimestamp: z.number().optional(),
    gameVersion: z.string(),
    queueId: z.number().int(),
    platformId: z.string(),
    participants: z.array(participantSchema),
    teams: z.array(
      z.looseObject({
        teamId: z.number().int(),
        win: z.boolean(),
        bans: z.array(z.looseObject({ championId: z.number().int(), pickTurn: z.number().int() })),
      }),
    ),
  }),
});
export type MatchDto = z.infer<typeof matchSchema>;

/**
 * Timeline: só os eventos usados para ordem de compra e de skills.
 * TODO(riot-doc): confirmar a lista completa de events[].type no payload real.
 */
export const timelineEventSchema = z.looseObject({
  type: z.string(),
  timestamp: z.number(),
  participantId: z.number().int().optional(),
  itemId: z.number().int().optional(),
  skillSlot: z.number().int().optional(),
  levelUpType: z.string().optional(),
});
export type TimelineEventDto = z.infer<typeof timelineEventSchema>;

export const timelineSchema = z.looseObject({
  metadata: z.looseObject({ matchId: z.string() }),
  info: z.looseObject({
    frames: z.array(z.looseObject({ timestamp: z.number(), events: z.array(timelineEventSchema) })),
  }),
});
export type TimelineDto = z.infer<typeof timelineSchema>;

/** Data Dragon */
export const ddragonVersionsSchema = z.array(z.string()).min(1);

export const ddragonChampionsSchema = z.looseObject({
  version: z.string(),
  data: z.record(
    z.string(),
    z.looseObject({
      id: z.string(),
      key: z.string(),
      name: z.string(),
      title: z.string().optional(),
      tags: z.array(z.string()).optional(),
      info: z
        .looseObject({ attack: z.number(), defense: z.number(), magic: z.number() })
        .optional(),
      image: z.looseObject({ full: z.string() }),
    }),
  ),
});
export type DdragonChampionsDto = z.infer<typeof ddragonChampionsSchema>;

export const ddragonItemsSchema = z.looseObject({
  version: z.string(),
  data: z.record(
    z.string(),
    z.looseObject({
      name: z.string(),
      plaintext: z.string().optional(),
      description: z.string().optional(),
      tags: z.array(z.string()).optional(),
      image: z.looseObject({ full: z.string() }),
      gold: z
        .looseObject({
          base: z.number(),
          total: z.number(),
          sell: z.number().optional(),
          purchasable: z.boolean().optional(),
        })
        .optional(),
      from: z.array(z.string()).optional(),
      into: z.array(z.string()).optional(),
      maps: z.record(z.string(), z.boolean()).optional(),
      depth: z.number().int().optional(),
      inStore: z.boolean().optional(),
      requiredChampion: z.string().optional(),
      requiredAlly: z.string().optional(),
    }),
  ),
});
export type DdragonItemsDto = z.infer<typeof ddragonItemsSchema>;

export const ddragonSpellsSchema = z.looseObject({
  version: z.string(),
  data: z.record(
    z.string(),
    z.looseObject({
      key: z.string(),
      name: z.string(),
      description: z.string().optional(),
      summonerLevel: z.number().optional(),
      modes: z.array(z.string()).optional(),
      image: z.looseObject({ full: z.string() }),
    }),
  ),
});
export type DdragonSpellsDto = z.infer<typeof ddragonSpellsSchema>;

const ddragonRuneSchema = z.looseObject({
  id: z.number().int(),
  key: z.string(),
  icon: z.string(),
  name: z.string(),
  shortDesc: z.string().optional(),
  longDesc: z.string().optional(),
});

export const ddragonRunesSchema = z.array(
  z.looseObject({
    id: z.number().int(),
    key: z.string(),
    icon: z.string(),
    name: z.string(),
    slots: z.array(z.looseObject({ runes: z.array(ddragonRuneSchema) })),
  }),
);
export type DdragonRunesDto = z.infer<typeof ddragonRunesSchema>;

const ddragonImage = z.looseObject({ full: z.string() });

/** champion/{Id}.json: ficha completa de um campeão. */
export const ddragonChampionDetailSchema = z.looseObject({
  version: z.string(),
  data: z.record(
    z.string(),
    z.looseObject({
      id: z.string(),
      key: z.string(),
      name: z.string(),
      lore: z.string().optional(),
      partype: z.string().optional(),
      allytips: z.array(z.string()).optional(),
      enemytips: z.array(z.string()).optional(),
      skins: z
        .array(
          z.looseObject({
            num: z.number().int(),
            name: z.string(),
            parentSkin: z.number().int().optional(),
          }),
        )
        .optional(),
      passive: z.looseObject({ name: z.string(), description: z.string(), image: ddragonImage }),
      spells: z.array(
        z.looseObject({
          id: z.string(),
          name: z.string(),
          description: z.string(),
          maxrank: z.number().int().optional(),
          cooldownBurn: z.string().optional(),
          costBurn: z.string().optional(),
          image: ddragonImage,
        }),
      ),
    }),
  ),
});
export type DdragonChampionDetailDto = z.infer<typeof ddragonChampionDetailSchema>;
