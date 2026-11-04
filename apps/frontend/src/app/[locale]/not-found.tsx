import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

export default function NotFound() {
  const t = useTranslations('common');
  return (
    <div className="mx-auto max-w-xl px-8 py-20 text-center">
      <h1 className="text-2xl font-semibold text-ink">{t('notFound')}</h1>
      <Link href="/" className="mt-6 inline-flex min-h-11 items-center text-arc hover:text-gold">
        {t('backHome')}
      </Link>
    </div>
  );
}
