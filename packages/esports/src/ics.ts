import { type EsportsMatch } from './types';

/** Escapa texto conforme RFC 5545 (vírgula, ponto e vírgula, barra, quebra de linha). */
export function escapeIcs(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/** Dobra linhas em 75 octetos (RFC 5545 §3.1). */
export function foldLine(line: string): string {
  const bytes = Buffer.from(line, 'utf8');
  if (bytes.length <= 75) return line;
  const parts: string[] = [];
  let current = '';
  for (const ch of line) {
    const limit = parts.length === 0 ? 75 : 74;
    if (Buffer.byteLength(current + ch, 'utf8') > limit) {
      parts.push(current);
      current = ch;
    } else current += ch;
  }
  parts.push(current);
  return parts.join('\r\n ');
}

const stamp = (d: Date) =>
  d
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');

/** Duração estimada pelo formato da série (MD1 ~1 h por jogo). */
export function estimatedHours(bestOf: number | null): number {
  return Math.max(1, bestOf ?? 1);
}

/**
 * Calendário .ics (assinável). Cada partida tem lembrete (VALARM) antes do início:
 * os apps de calendário avisam o usuário sem precisarmos guardar e-mail.
 */
export function buildIcs(
  matches: EsportsMatch[],
  opts: { name: string; attribution: string; reminderMinutes?: number; now?: Date },
): string {
  const reminder = opts.reminderMinutes ?? 30;
  const now = stamp(opts.now ?? new Date());
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Elofy//Esports Calendar//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcs(opts.name)}`,
    'X-PUBLISHED-TTL:PT6H',
    'REFRESH-INTERVAL;VALUE=DURATION:PT6H',
  ];
  for (const m of matches) {
    const end = new Date(m.startsAt.getTime() + estimatedHours(m.bestOf) * 3_600_000);
    const score =
      m.team1Score !== null && m.team2Score !== null ? ` (${m.team1Score}–${m.team2Score})` : '';
    lines.push(
      'BEGIN:VEVENT',
      `UID:${escapeIcs(m.id)}@elofy`,
      `DTSTAMP:${now}`,
      `DTSTART:${stamp(m.startsAt)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:${escapeIcs(`[${m.league}] ${m.team1} vs ${m.team2}${score}`)}`,
      `DESCRIPTION:${escapeIcs(`${m.tournament}${m.stage ? ` · ${m.stage}` : ''}${m.bestOf ? ` · MD${m.bestOf}` : ''}\nFonte: ${opts.attribution}`)}`,
      `CATEGORIES:${escapeIcs(m.league)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcs(`${m.team1} vs ${m.team2}`)}`,
      `TRIGGER:-PT${reminder}M`,
      'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}
