'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { Command } from 'cmdk';
import { Search, UserSearch } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { AssetIcon } from '@/components/champion/asset-icon';
import { useRouter } from '@/i18n/navigation';
import { riotIdFromQuery } from '@/lib/riot-id';
import { NAV } from './site-nav';

export type PaletteChampion = { slug: string; name: string; image: string | null };

/**
 * Busca rápida (cmdk + Radix Dialog): campeões, páginas e invocador num lugar só.
 * Abre com Ctrl+K / ⌘K ou pelo botão do cabeçalho; Esc fecha; setas e Enter escolhem.
 */
export function CommandPalette({ champions }: { champions: PaletteChampion[] }) {
  const t = useTranslations();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const riotId = riotIdFromQuery(query);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((v) => !v);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const go = (href: string | { pathname: string; query: Record<string, string> }) => {
    setOpen(false);
    setQuery('');
    router.push(href);
  };

  const item =
    'flex min-h-11 cursor-pointer items-center gap-3 px-3 text-sm text-ink data-[selected=true]:bg-gold/15 data-[selected=true]:text-gold';
  const group =
    '[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:tracking-[0.12em] [&_[cmdk-group-heading]]:text-ink-faint [&_[cmdk-group-heading]]:uppercase';

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        aria-label={t('palette.open')}
        title={t('palette.open')}
        className="flex min-h-11 w-52 items-center gap-2 border border-line bg-surface px-3 text-xs text-ink-faint hover:border-gold/60 hover:text-ink-muted"
      >
        <Search aria-hidden size={14} />
        <span className="flex-1 truncate text-left">{t('palette.short')}</span>
        <kbd className="border border-line px-1.5 py-0.5 text-[10px] text-ink-muted">Ctrl K</kbd>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-background/70 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed top-[12vh] left-1/2 z-50 w-[min(40rem,calc(100vw-2rem))] -translate-x-1/2 border border-gold/30 bg-surface-raised shadow-[0_24px_80px_rgb(0_0_0/60%)]"
        >
          <Dialog.Title className="sr-only">{t('palette.title')}</Dialog.Title>
          <Command label={t('palette.title')} loop>
            <div className="flex items-center gap-2 border-b border-line px-3">
              <Search aria-hidden size={16} className="text-gold" />
              <Command.Input
                value={query}
                onValueChange={setQuery}
                placeholder={t('palette.placeholder')}
                className="min-h-14 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-faint outline-none!"
              />
            </div>
            <Command.List className="max-h-[min(26rem,60vh)] overflow-y-auto py-1">
              <Command.Empty className="px-3 py-6 text-sm text-ink-muted">
                {t('palette.empty')}
              </Command.Empty>
              {riotId && (
                <Command.Group heading={t('palette.summoner')} className={group}>
                  <Command.Item
                    value={`riot-${riotId}`}
                    onSelect={() => go({ pathname: '/summoner', query: { riotId } })}
                    className={item}
                  >
                    <UserSearch aria-hidden size={18} />
                    {t('palette.searchSummoner', { id: riotId })}
                  </Command.Item>
                </Command.Group>
              )}
              <Command.Group heading={t('palette.champions')} className={group}>
                {champions.map((c) => (
                  <Command.Item
                    key={c.slug}
                    value={`${c.name} ${c.slug}`}
                    onSelect={() => go(`/champions/${c.slug}`)}
                    className={item}
                  >
                    <AssetIcon asset={c} size={28} />
                    {c.name}
                  </Command.Item>
                ))}
              </Command.Group>
              <Command.Group heading={t('palette.pages')} className={group}>
                {NAV.map(([href, key]) => (
                  <Command.Item
                    key={href}
                    value={t(`nav.${key}`)}
                    onSelect={() => go(href)}
                    className={item}
                  >
                    {t(`nav.${key}`)}
                  </Command.Item>
                ))}
              </Command.Group>
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
