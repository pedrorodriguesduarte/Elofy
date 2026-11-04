import { LOCALES } from '@elofy/shared';
import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { SiteFooter } from '@/components/layout/site-footer';
import { SiteHeader } from '@/components/layout/site-header';
import { routing } from '@/i18n/routing';
import { api, attempt } from '@/lib/api';
import '@/styles/globals.css';

type Props = { children: ReactNode; params: Promise<{ locale: string }> };

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  return {
    metadataBase: new URL(site),
    title: t('title'),
    description: t('description'),
    icons: { icon: '/brand/logo.jpg' },
    alternates: { languages: Object.fromEntries(LOCALES.map((l) => [l, `/${l}`])) },
    openGraph: { siteName: 'Elofy', images: ['/brand/logo.jpg'], locale },
  };
}

export const viewport: Viewport = { themeColor: '#01010c', colorScheme: 'dark' };

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  // Lê o nonce da CSP: força renderização dinâmica, exigida para nonce por requisição.
  await headers();
  const messages = await getMessages();
  const t = await getTranslations('common');
  const meta = await attempt(api.getMetaFilters());
  const demo = meta.ok && meta.data.demo;

  return (
    <html lang={locale}>
      <body>
        <NextIntlClientProvider messages={messages}>
          <a
            href="#conteudo"
            className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-gold focus:px-4 focus:py-2 focus:text-background"
          >
            {t('skip')}
          </a>
          <div className="flex min-h-screen flex-col">
            {demo && (
              <div
                role="note"
                className="border-b border-gold/40 bg-gold/10 px-4 py-2 text-center text-xs text-gold"
              >
                {t('demo')}
              </div>
            )}
            <SiteHeader />
            <main id="conteudo" className="flex-1">
              {children}
            </main>
            <SiteFooter />
          </div>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
