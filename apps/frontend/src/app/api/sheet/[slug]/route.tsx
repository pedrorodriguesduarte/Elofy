import { championQuerySchema } from '@elofy/shared';
import { ImageResponse } from 'next/og';
import { api, attempt } from '@/lib/api';
import { percent } from '@/lib/format';
import { buildSheet } from '@/lib/sheet';

/** Ficha de matchup como PNG (1200×630), gerada no servidor. */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[A-Za-z0-9]{1,40}$/.test(slug)) return new Response('slug inválido', { status: 400 });
  const url = new URL(request.url);
  const query = championQuerySchema.safeParse(Object.fromEntries(url.searchParams));
  if (!query.success) return new Response('parâmetros inválidos', { status: 400 });
  const opponent = url.searchParams.get('opponent') ?? undefined;

  const result = await attempt(api.getChampion(slug, query.data));
  if (!result.ok)
    return new Response('não encontrado', { status: result.status === 404 ? 404 : 502 });
  const s = buildSheet(result.data, opponent ?? undefined);
  const locale = query.data.locale;

  const icons = (parts: { image: string | null; name: string }[] | undefined, size = 48) => (
    <div style={{ display: 'flex', gap: 8 }}>
      {(parts ?? [])
        .filter((p) => p.image)
        .map((p, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={p.image!} alt={p.name} width={size} height={size} />
        ))}
    </div>
  );
  const line = (label: string, content: React.ReactNode) => (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 24,
        borderTop: '1px solid #222540',
        padding: '10px 0',
      }}
    >
      <div style={{ width: 200, fontSize: 18, color: '#a8a9b4' }}>{label}</div>
      {content}
    </div>
  );

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: '#01010c',
        color: '#f7f7fa',
        padding: 48,
        fontSize: 24,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {s.champion.image && <img src={s.champion.image} alt="" width={96} height={96} />}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 48, fontWeight: 700 }}>
            {`${s.champion.name}${s.role ? ` · ${s.role}` : ''}`}
          </div>
          <div style={{ display: 'flex', color: '#a8a9b4' }}>
            {[
              s.partition
                ? `${s.partition.tier} · patch ${s.partition.patch} · ${s.partition.platform}`
                : '',
              s.summary
                ? `WR ${percent(s.summary.stats.winRate, locale)} (n=${s.summary.stats.games})`
                : '',
            ]
              .filter(Boolean)
              .join(' · ')}
          </div>
        </div>
        <div style={{ marginLeft: 'auto', color: '#f0c048', fontSize: 36, fontWeight: 700 }}>
          Elofy
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 24 }}>
        {s.vs &&
          line(
            'VS',
            <div style={{ display: 'flex', gap: 12 }}>
              {icons([s.vs.opponent])}{' '}
              {`${s.vs.opponent.name} · ${percent(s.vs.stats.winRate, locale)} (n=${s.vs.stats.games})`}
            </div>,
          )}
        {line('Runas', icons(s.runePage?.parts ?? s.keystone?.parts, 40))}
        {line('Feitiços', icons(s.spells?.parts))}
        {line('Início', icons(s.startItems?.parts))}
        {line('Build', icons(s.coreBuild?.parts))}
        {line(
          'Skills',
          <div style={{ display: 'flex', color: '#48aeee', fontWeight: 700 }}>
            {s.skillMax?.key ?? '—'}
          </div>,
        )}
      </div>
      <div style={{ marginTop: 'auto', fontSize: 14, color: '#6c6e80' }}>
        Elofy is not endorsed by Riot Games.
      </div>
    </div>,
    { width: 1200, height: 630, headers: { 'Cache-Control': 'public, max-age=300' } },
  );
}
