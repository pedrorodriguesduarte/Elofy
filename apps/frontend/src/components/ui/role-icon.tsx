import type { Role } from '@elofy/shared';
import { cn } from '@/lib/cn';

/**
 * Ícones de função (desenho próprio, inspirado no mapa: rotas de cima,
 * selva, meio, de baixo e suporte). currentColor herda a cor do texto.
 */
const PATHS: Record<Role | 'ALL', React.ReactNode> = {
  TOP: (
    <>
      <path d="M3 3h13l-4 4H7v5l-4 4z" />
      <rect x="10" y="10" width="4" height="4" opacity=".55" />
      <path d="M21 8v13H8l4-4h5v-5z" opacity=".3" />
    </>
  ),
  JUNGLE: (
    <path d="M12 2c-1 4-5 6-5 11 0 2.5 1.6 4.6 4 5.6V22h2v-3.4c2.4-1 4-3.1 4-5.6 0-5-4-7-5-11zm0 5.5c.9 2 2.5 3.4 2.5 5.5S13.4 16.6 12 16.6 9.5 15 9.5 13s1.6-3.5 2.5-5.5z" />
  ),
  MIDDLE: (
    <>
      <path d="M3 21v-4L17 3h4v4L7 21z" />
      <path d="M3 3h8L3 11zM21 21h-8l8-8z" opacity=".3" />
    </>
  ),
  BOTTOM: (
    <>
      <path d="M21 21H8l4-4h5v-5l4-4z" />
      <rect x="10" y="10" width="4" height="4" opacity=".55" />
      <path d="M3 16V3h13l-4 4H7v5z" opacity=".3" />
    </>
  ),
  UTILITY: (
    <path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5zm-1 5h2v4h4v2h-4v4h-2v-4H7v-2h4z" />
  ),
  ALL: (
    <>
      <circle cx="7" cy="7" r="3" />
      <circle cx="17" cy="7" r="3" />
      <circle cx="7" cy="17" r="3" />
      <circle cx="17" cy="17" r="3" />
    </>
  ),
};

export function RoleIcon({
  role,
  size = 20,
  className,
  title,
}: {
  role: Role | 'ALL';
  size?: number;
  className?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      className={cn('shrink-0', className)}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      {PATHS[role]}
    </svg>
  );
}
