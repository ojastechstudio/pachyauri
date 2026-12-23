'use client';

import { usePathname } from 'next/navigation';
import type { SiteConfigDto } from '@pachyauri/types';
import { BagDrawer } from './BagDrawer';
import { BagProvider } from './BagProvider';
import { BrandPreloader } from './BrandPreloader';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

export function StorefrontShell({
  siteConfig,
  children,
}: {
  siteConfig: SiteConfigDto;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith('/admin');

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <BagProvider
      whatsappNumber={siteConfig.whatsappNumber}
      siteCopy={siteConfig.copyJson ?? undefined}
    >
      <BrandPreloader />
      <div className="flex min-h-screen flex-col">
        <Navbar siteConfig={siteConfig} />
        <main className="flex-1">{children}</main>
        <Footer siteConfig={siteConfig} />
      </div>
      <BagDrawer />
    </BagProvider>
  );
}
