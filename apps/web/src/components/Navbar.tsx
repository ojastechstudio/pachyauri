'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { SiteConfigDto } from '@pachyauri/types';
import { Menu, Search, ShoppingBag, X } from 'lucide-react';
import { useBag } from './BagProvider';
import { SearchModal } from './SearchModal';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/collections', label: 'Collections' },
  { href: '/craftsmanship', label: 'Craftsmanship' },
  { href: '/our-story', label: 'Our Story' },
  { href: '/contact', label: 'Contact' },
];

export function Navbar({ siteConfig }: { siteConfig: SiteConfigDto }) {
  const pathname = usePathname();
  const { totalCount, openBag } = useBag();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Ctrl+K / Cmd+K shortcut opens Search Modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-gold/15 bg-espresso/95 text-ivory backdrop-blur-md">
        <div className="mx-auto flex h-[70px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-[84px] lg:px-8">
          {/* Primary Linen-BG Wide Logo (clearly visible & properly sized) */}
          <Link
            href="/"
            aria-label={siteConfig.brandNameEn}
            className="flex flex-shrink-0 items-center transition opacity-95 hover:opacity-100"
          >
            <img
              src={
                siteConfig.logoEnglishUrl &&
                (/^https?:\/\//i.test(siteConfig.logoEnglishUrl) ||
                  siteConfig.logoEnglishUrl.startsWith('/uploads/'))
                  ? siteConfig.logoEnglishUrl
                  : '/images/logo-wide-en-bg.png'
              }
              alt={siteConfig.brandNameEn}
              className="h-12 w-auto rounded-sm object-contain sm:h-[52px] lg:h-14"
            />
          </Link>

          {/* Center Nav */}
          <nav className="hidden items-center gap-7 lg:flex">
            {NAV_LINKS.map((link) => {
              const active =
                link.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative text-[12px] tracking-[0.08em] transition ${
                    active ? 'text-ivory' : 'text-ivory/70 hover:text-ivory'
                  }`}
                >
                  {link.label}
                  {active ? (
                    <span className="absolute -bottom-1.5 left-0 right-0 h-[1.5px] bg-brand-light" />
                  ) : null}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls: Search, Bag, Mobile Menu */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden items-center gap-2.5 rounded-sm border border-ivory/20 bg-espresso-deep/60 px-3 py-1.5 text-[11px] text-ivory/65 transition hover:border-gold/50 hover:text-ivory md:inline-flex"
              aria-label="Search pieces"
            >
              <Search className="h-3.5 w-3.5 text-gold-soft" />
              <span>Search pieces...</span>
              <kbd className="rounded bg-ivory/10 px-1.5 py-0.5 text-[9px] text-ivory/50">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-1.5 text-ivory/80 transition hover:text-gold-soft md:hidden"
              aria-label="Search pieces"
            >
              <Search className="h-4 w-4" strokeWidth={1.6} />
            </button>

            <button
              type="button"
              onClick={openBag}
              className="relative p-1.5 text-ivory/80 transition hover:text-gold-soft"
              aria-label="Open cart"
            >
              <ShoppingBag className="h-4 w-4" strokeWidth={1.6} />
              {totalCount > 0 ? (
                <span className="absolute -right-1 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-brand px-1 text-[9px] font-semibold text-ivory">
                  {totalCount}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="p-1.5 text-ivory/80 lg:hidden"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileOpen ? (
          <nav className="border-t border-gold/15 bg-espresso-deep px-4 py-4 lg:hidden">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setSearchOpen(true);
              }}
              className="mb-4 flex w-full items-center gap-2.5 rounded-sm border border-ivory/20 bg-espresso px-3.5 py-2.5 text-left text-xs text-ivory/75"
            >
              <Search className="h-4 w-4 text-gold-soft" />
              <span>Search pashmina, bridal wraps, stoles...</span>
            </button>
            <div className="flex flex-col divide-y divide-ivory/10">
              {NAV_LINKS.map((link) => {
                const active =
                  link.href === '/'
                    ? pathname === '/'
                    : pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={`py-3 text-sm tracking-wide ${
                      active ? 'font-medium text-gold-soft' : 'text-ivory/85'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        ) : null}
      </header>

      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
