import { setRequestLocale } from 'next-intl/server';

type PageProps = { params: Promise<{ locale: string }> };

export default async function PrivacyPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <article className="mx-auto max-w-3xl px-8 py-12 tablet:px-5 mobile:px-4">
      <h1 className="text-3xl font-semibold text-gold">Privacidade (LGPD)</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-ink-muted">
        <p>
          O Elofy minimiza dados pessoais. A chave da Riot nunca fica no navegador. Identificadores
          internos (como PUUID) não entram em logs.
        </p>
        <p>
          Enquanto não houver conta de usuário, a busca pública exibe apenas dados de jogo já
          públicos. Com login (fases futuras), haverá exclusão de conta e política ampliada.
        </p>
        <p>
          Contato para pedidos LGPD: será publicado quando o produto sair do ambiente local. Esta
          página é o esqueleto exigido pela Fase 0.
        </p>
      </div>
    </article>
  );
}
