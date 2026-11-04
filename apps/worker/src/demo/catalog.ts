/**
 * Catálogo mínimo para a DEMONSTRAÇÃO local (sem acesso ao Data Dragon/Riot).
 * Ids e nomes seguem o Data Dragon; imagens apontam para uma versão estável do CDN.
 */
export const DEMO_DDRAGON_VERSION = '15.1.1';

type C = [
  id: number,
  slug: string,
  name: string,
  tags: string[],
  attack: number,
  defense: number,
  magic: number,
  roles: string[],
];
export const DEMO_CHAMPIONS: C[] = [
  [266, 'Aatrox', 'Aatrox', ['Fighter'], 8, 4, 3, ['TOP']],
  [122, 'Darius', 'Darius', ['Fighter', 'Tank'], 9, 5, 1, ['TOP']],
  [86, 'Garen', 'Garen', ['Fighter', 'Tank'], 7, 7, 1, ['TOP']],
  [516, 'Ornn', 'Ornn', ['Tank'], 5, 9, 3, ['TOP']],
  [114, 'Fiora', 'Fiora', ['Fighter'], 10, 4, 2, ['TOP']],
  [164, 'Camille', 'Camille', ['Fighter'], 8, 6, 3, ['TOP']],
  [54, 'Malphite', 'Malphite', ['Tank'], 5, 9, 7, ['TOP']],
  [875, 'Sett', 'Sett', ['Fighter', 'Tank'], 8, 5, 1, ['TOP']],
  [64, 'LeeSin', 'Lee Sin', ['Fighter', 'Assassin'], 8, 5, 3, ['JUNGLE']],
  [234, 'Viego', 'Viego', ['Assassin', 'Fighter'], 6, 4, 2, ['JUNGLE']],
  [104, 'Graves', 'Graves', ['Marksman'], 8, 5, 3, ['JUNGLE']],
  [121, 'Khazix', "Kha'Zix", ['Assassin'], 9, 4, 3, ['JUNGLE']],
  [120, 'Hecarim', 'Hecarim', ['Fighter', 'Tank'], 8, 6, 4, ['JUNGLE']],
  [32, 'Amumu', 'Amumu', ['Tank', 'Mage'], 2, 6, 8, ['JUNGLE']],
  [254, 'Vi', 'Vi', ['Fighter', 'Assassin'], 8, 5, 3, ['JUNGLE']],
  [131, 'Diana', 'Diana', ['Fighter', 'Mage'], 7, 6, 8, ['JUNGLE', 'MIDDLE']],
  [103, 'Ahri', 'Ahri', ['Mage', 'Assassin'], 3, 4, 8, ['MIDDLE']],
  [238, 'Zed', 'Zed', ['Assassin'], 9, 2, 1, ['MIDDLE']],
  [157, 'Yasuo', 'Yasuo', ['Fighter', 'Assassin'], 8, 4, 4, ['MIDDLE']],
  [134, 'Syndra', 'Syndra', ['Mage'], 2, 3, 9, ['MIDDLE']],
  [112, 'Viktor', 'Viktor', ['Mage'], 2, 4, 10, ['MIDDLE']],
  [61, 'Orianna', 'Orianna', ['Mage'], 4, 3, 9, ['MIDDLE']],
  [517, 'Sylas', 'Sylas', ['Mage', 'Assassin'], 3, 4, 8, ['MIDDLE']],
  [84, 'Akali', 'Akali', ['Assassin'], 5, 3, 8, ['MIDDLE']],
  [222, 'Jinx', 'Jinx', ['Marksman'], 9, 2, 4, ['BOTTOM']],
  [145, 'Kaisa', "Kai'Sa", ['Marksman'], 8, 5, 3, ['BOTTOM']],
  [81, 'Ezreal', 'Ezreal', ['Marksman', 'Mage'], 7, 2, 6, ['BOTTOM']],
  [51, 'Caitlyn', 'Caitlyn', ['Marksman'], 8, 2, 2, ['BOTTOM']],
  [202, 'Jhin', 'Jhin', ['Marksman', 'Mage'], 10, 2, 6, ['BOTTOM']],
  [67, 'Vayne', 'Vayne', ['Marksman', 'Assassin'], 10, 1, 1, ['BOTTOM']],
  [22, 'Ashe', 'Ashe', ['Marksman', 'Support'], 7, 3, 2, ['BOTTOM']],
  [412, 'Thresh', 'Thresh', ['Support', 'Fighter'], 5, 6, 6, ['UTILITY']],
  [89, 'Leona', 'Leona', ['Tank', 'Support'], 4, 8, 3, ['UTILITY']],
  [111, 'Nautilus', 'Nautilus', ['Tank', 'Fighter'], 4, 6, 6, ['UTILITY']],
  [267, 'Nami', 'Nami', ['Support', 'Mage'], 4, 3, 7, ['UTILITY']],
  [117, 'Lulu', 'Lulu', ['Support', 'Mage'], 4, 5, 7, ['UTILITY']],
  [99, 'Lux', 'Lux', ['Mage', 'Support'], 2, 4, 9, ['UTILITY', 'MIDDLE']],
  [25, 'Morgana', 'Morgana', ['Mage', 'Support'], 1, 6, 8, ['UTILITY']],
  [497, 'Rakan', 'Rakan', ['Support'], 2, 4, 8, ['UTILITY']],
  [235, 'Senna', 'Senna', ['Marksman', 'Support'], 7, 2, 6, ['UTILITY']],
];

type I = [id: number, name: string, tags: string[]];
export const DEMO_ITEMS: I[] = [
  [1055, 'Lâmina de Doran', ['Damage', 'Health', 'LifeSteal']],
  [1056, 'Anel de Doran', ['Health', 'SpellDamage', 'Mana']],
  [1054, 'Escudo de Doran', ['Health']],
  [2003, 'Poção de Vida', ['Consumable']],
  [3865, 'Atlas Mundial', ['GoldPer']],
  [1101, 'Filhote de Garrabrasa', ['Jungle']],
  [3006, 'Grevas do Berserker', ['Boots', 'AttackSpeed']],
  [3020, 'Sapatos do Feiticeiro', ['Boots', 'MagicPenetration']],
  [3047, 'Botas Galvanizadas de Aço', ['Boots', 'Armor']],
  [3111, 'Passos de Mercúrio', ['Boots', 'SpellBlock', 'Tenacity']],
  [6655, 'Tormento de Luden', ['SpellDamage', 'Mana']],
  [3157, 'Ampulheta de Zhonya', ['SpellDamage', 'Armor']],
  [3089, 'Capuz da Morte de Rabadon', ['SpellDamage']],
  [3135, 'Cajado do Vazio', ['SpellDamage', 'MagicPenetration']],
  [4645, 'Chamas Sombrias', ['SpellDamage', 'MagicPenetration']],
  [3165, 'Morellonomicon', ['SpellDamage', 'Health']],
  [6672, 'Matadora de Krakens', ['Damage', 'AttackSpeed']],
  [3031, 'Gume do Infinito', ['Damage', 'CriticalStrike']],
  [3036, 'Lembranças do Lorde Dominik', ['Damage', 'ArmorPenetration']],
  [3046, 'Dançarina Fantasma', ['AttackSpeed', 'CriticalStrike']],
  [3094, 'Canhão Fumegante', ['AttackSpeed', 'CriticalStrike']],
  [3071, 'Cutelo Negro', ['Damage', 'Health', 'ArmorPenetration']],
  [3053, 'Armadura de Sterak', ['Health', 'Damage']],
  [6333, 'Dança da Morte', ['Damage', 'Armor']],
  [3142, 'Lâmina Fantasma de Youmuu', ['Damage', 'ArmorPenetration']],
  [6692, 'Eclipse', ['Damage', 'ArmorPenetration']],
  [3814, 'Gume da Noite', ['Damage', 'SpellBlock', 'ArmorPenetration']],
  [3742, 'Placa do Morto', ['Armor', 'Health']],
  [3075, 'Armadura de Espinhos', ['Armor', 'Health']],
  [3065, 'Visão Espiritual', ['SpellBlock', 'Health']],
  [3190, 'Medalhão dos Solari de Ferro', ['Armor', 'SpellBlock']],
  [3107, 'Redenção', ['Health', 'Mana']],
];

/** [estilo, nome] e runas [id, nome, estilo, é_keystone]. Imagens omitidas (caminhos variam por versão). */
export const DEMO_RUNE_STYLES: [number, string][] = [
  [8000, 'Precisão'],
  [8100, 'Dominação'],
  [8200, 'Feitiçaria'],
  [8300, 'Inspiração'],
  [8400, 'Determinação'],
];
export const DEMO_RUNES: [number, string][] = [
  [8005, 'Pressione o Ataque'],
  [8008, 'Ritmo Fatal'],
  [8010, 'Conquistador'],
  [8021, 'Agilidade nos Pés'],
  [8112, 'Eletrocutar'],
  [8128, 'Colheita Sombria'],
  [9923, 'Chuva de Lâminas'],
  [8214, 'Invocar Aery'],
  [8229, 'Cometa Arcano'],
  [8230, 'Ímpeto Gradual'],
  [8437, 'Aperto dos Mortos-Vivos'],
  [8439, 'Pós-Choque'],
  [8465, 'Guardião'],
  [9111, 'Triunfo'],
  [9104, 'Lenda: Espontaneidade'],
  [8014, 'Golpe de Misericórdia'],
  [8009, 'Presença de Espírito'],
  [8299, 'Até a Morte'],
  [8139, 'Gosto de Sangue'],
  [8143, 'Impacto Repentino'],
  [8135, 'Caçador de Tesouros'],
  [8226, 'Faixa de Fluxo de Mana'],
  [8210, 'Transcendência'],
  [8237, 'Chamuscar'],
  [8444, 'Fôlego'],
  [8446, 'Demolir'],
  [8429, 'Condicionamento'],
  [8451, 'Crescimento Excessivo'],
  [8345, 'Entrega de Biscoitos'],
  [8304, 'Calçados Mágicos'],
  [8347, 'Perspicácia Cósmica'],
];
export const DEMO_SPELLS: [number, string, string][] = [
  [4, 'Flash', 'SummonerFlash'],
  [14, 'Incendiar', 'SummonerDot'],
  [12, 'Teleporte', 'SummonerTeleport'],
  [11, 'Golpear', 'SummonerSmite'],
  [7, 'Curar', 'SummonerHeal'],
  [3, 'Exaustão', 'SummonerExhaust'],
  [21, 'Barreira', 'SummonerBarrier'],
  [6, 'Fantasma', 'SummonerHaste'],
];

/** Arquétipos de build por tipo de campeão (itens, runas, feitiços, skills). */
export type Archetype = {
  start: number[][];
  core: number[][];
  extra: number[];
  pages: { style: number; perks: number[]; sub: number; subPerks: number[] }[];
  spells: number[][];
  skillMax: string[];
};

export const ARCHETYPES: Record<string, Archetype> = {
  mage: {
    start: [[1056, 2003, 2003]],
    core: [
      [6655, 3020, 3089],
      [6655, 3020, 3157],
      [4645, 3020, 3089],
    ],
    extra: [3135, 3157, 3165, 3111],
    pages: [
      { style: 8100, perks: [8112, 8139, 8143, 8135], sub: 8200, subPerks: [8226, 8210] },
      { style: 8200, perks: [8229, 8226, 8210, 8237], sub: 8300, subPerks: [8345, 8304] },
    ],
    spells: [
      [4, 14],
      [4, 12],
    ],
    skillMax: ['Q>W>E', 'Q>E>W'],
  },
  assassin: {
    start: [[1055, 2003]],
    core: [
      [3142, 3047, 6692],
      [6692, 3047, 3814],
    ],
    extra: [3036, 6333, 3814, 3111],
    pages: [{ style: 8100, perks: [8112, 8139, 8143, 8135], sub: 8000, subPerks: [9111, 8014] }],
    spells: [[4, 14]],
    skillMax: ['Q>E>W'],
  },
  fighter: {
    start: [
      [1055, 2003],
      [1054, 2003],
    ],
    core: [
      [3071, 3047, 3053],
      [6333, 3111, 3071],
      [3053, 3047, 6333],
    ],
    extra: [3742, 3065, 3075, 6692],
    pages: [
      { style: 8000, perks: [8010, 9111, 9104, 8299], sub: 8400, subPerks: [8444, 8429] },
      { style: 8400, perks: [8437, 8446, 8444, 8451], sub: 8000, subPerks: [9111, 9104] },
    ],
    spells: [
      [4, 12],
      [4, 14],
      [6, 12],
    ],
    skillMax: ['Q>E>W', 'Q>W>E'],
  },
  tank: {
    start: [[1054, 2003]],
    core: [
      [3742, 3047, 3075],
      [3065, 3111, 3742],
    ],
    extra: [3190, 3075, 3071],
    pages: [{ style: 8400, perks: [8437, 8446, 8429, 8451], sub: 8300, subPerks: [8345, 8304] }],
    spells: [
      [4, 12],
      [4, 6],
    ],
    skillMax: ['Q>E>W', 'W>Q>E'],
  },
  marksman: {
    start: [[1055, 2003]],
    core: [
      [6672, 3006, 3031],
      [3031, 3006, 3046],
      [6672, 3006, 3094],
    ],
    extra: [3036, 3046, 3094, 6333],
    pages: [
      { style: 8000, perks: [8008, 8009, 9104, 8014], sub: 8100, subPerks: [8139, 8135] },
      { style: 8000, perks: [8021, 9111, 9104, 8299], sub: 8400, subPerks: [8444, 8451] },
    ],
    spells: [
      [4, 7],
      [4, 21],
    ],
    skillMax: ['Q>W>E', 'W>Q>E'],
  },
  support: {
    start: [[3865, 2003, 2003]],
    core: [
      [3190, 3111, 3107],
      [3107, 3047, 3190],
    ],
    extra: [3065, 3742, 6655],
    pages: [
      { style: 8400, perks: [8439, 8446, 8429, 8451], sub: 8300, subPerks: [8345, 8304] },
      { style: 8200, perks: [8214, 8226, 8210, 8237], sub: 8400, subPerks: [8444, 8451] },
    ],
    spells: [
      [4, 3],
      [4, 14],
    ],
    skillMax: ['Q>W>E', 'E>W>Q'],
  },
  jungle: {
    start: [[1101, 2003]],
    core: [
      [3142, 3047, 3071],
      [3071, 3111, 3053],
      [6692, 3047, 6333],
    ],
    extra: [3742, 3814, 3065],
    pages: [
      { style: 8000, perks: [8010, 9111, 9104, 8014], sub: 8100, subPerks: [8139, 8135] },
      { style: 8100, perks: [9923, 8139, 8143, 8135], sub: 8000, subPerks: [9111, 8014] },
    ],
    spells: [
      [4, 11],
      [6, 11],
    ],
    skillMax: ['Q>E>W', 'E>Q>W'],
  },
};

export function archetypeFor(tags: string[], role: string): Archetype {
  if (role === 'JUNGLE') return ARCHETYPES.jungle!;
  if (role === 'UTILITY') return ARCHETYPES.support!;
  if (role === 'BOTTOM' || tags[0] === 'Marksman') return ARCHETYPES.marksman!;
  if (tags[0] === 'Tank') return ARCHETYPES.tank!;
  if (tags[0] === 'Mage') return ARCHETYPES.mage!;
  if (tags[0] === 'Assassin') return ARCHETYPES.assassin!;
  return ARCHETYPES.fighter!;
}
