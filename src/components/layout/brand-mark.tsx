'use client';

import { clsx } from 'clsx';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import { parentScreen } from '@/components/layout/nav-items';
import { useShell } from '@/components/layout/shell-context';
import { Logo } from '@/components/logo';

/**
 * The brand in the phone bar of the top-level tabs, where detail screens show their back button. Once the page
 * title moves into the bar, the wordmark fades and only the mark stays, so the two never collide.
 */
export function BrandMark() {
  const pathname = usePathname();
  const { collapsed } = useShell();
  if (parentScreen(pathname)) {
    return null;
  }

  return (
    <NextLink href="/" className="relative touch-target flex items-center gap-2 rounded-lg md:hidden">
      <span className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Logo className="h-auto w-3.5" />
      </span>
      <span
        className={clsx('type-display text-base transition-opacity duration-200', collapsed ? 'opacity-0' : 'opacity-100')}
      >
        Eat Happens
      </span>
    </NextLink>
  );
}
