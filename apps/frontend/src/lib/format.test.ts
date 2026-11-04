import { describe, expect, it } from 'vitest';
import { dateTime, duration, percent, timeAgo } from './format';

describe('format', () => {
  it('percent em pt-BR', () => {
    expect(percent(0.5312, 'pt-BR')).toBe('53,1%');
    expect(percent(0.5312, 'en')).toBe('53.1%');
  });

  it('data no fuso de São Paulo por padrão', () => {
    expect(dateTime('2026-11-04T12:00:00Z', 'pt-BR')).toBe('04/11/2026, 09:00');
  });

  it('duração m:ss', () => {
    expect(duration(1805)).toBe('30:05');
  });

  it('tempo relativo', () => {
    const now = Date.parse('2026-11-04T12:00:00Z');
    expect(timeAgo('2026-11-04T09:00:00Z', 'pt-BR', now)).toBe('há 3 horas');
    expect(timeAgo('2026-11-02T12:00:00Z', 'en', now)).toBe('2 days ago');
  });
});
