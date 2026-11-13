import type { ReactNode } from 'react';

export function PageHeader({
  title,
  subtitle,
  aside,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-6 tablet:flex-col tablet:items-start">
      <div>
        <h1 className="text-3xl font-semibold text-ink mobile:text-2xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-3xl text-sm text-ink-muted">{subtitle}</p>}
      </div>
      {aside}
    </div>
  );
}

export function PageShell({ children }: { children: ReactNode }) {
  return (
    // minmax(0, 1fr): sem isso, uma tabela larga (ex.: tier list, 860px) alarga a coluna do grid
    // e a página inteira rola para o lado, em vez de só a tabela rolar no próprio contêiner.
    <div className="mx-auto grid w-full max-w-[1440px] grid-cols-[minmax(0,1fr)] gap-6 px-8 py-10 tablet:px-5 mobile:gap-4 mobile:px-4 mobile:py-6">
      {children}
    </div>
  );
}
