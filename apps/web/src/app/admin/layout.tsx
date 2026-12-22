'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import type { AdminPermissionsDto, AuthUserDto } from '@pachyauri/types';
import {
  ExternalLink,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Package,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  ADMIN_TOKEN_KEY,
  ADMIN_USER_KEY,
  adminFetch,
  clearAdminCache,
  getAdminToken,
} from '@/lib/admin-api';
import { AdminToastProvider } from '@/components/admin/ui/AdminToast';

interface AdminNavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  permission?: keyof AdminPermissionsDto;
  superAdminOnly?: boolean;
}

const ADMIN_NAV: AdminNavItem[] = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard, permission: 'viewDashboard' },
  { href: '/admin/products', label: 'Products (Drag & Drop)', icon: Package, permission: 'manageProducts' },
  { href: '/admin/collections', label: 'Collections', icon: FolderKanban, permission: 'manageCollections' },
  { href: '/admin/pages', label: 'Pages, Collage & Reels', icon: FileText, permission: 'managePages' },
  { href: '/admin/enquiries', label: 'Enquiries & Bookings', icon: MessageCircle, permission: 'manageEnquiries' },
  { href: '/admin/subscribers', label: 'Subscribers', icon: Mail, permission: 'manageSubscribers' },
  { href: '/admin/settings', label: 'Site Copy & Hero Slider', icon: Settings, permission: 'manageSettings' },
  { href: '/admin/users', label: 'Admins & Access', icon: ShieldCheck, superAdminOnly: true },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUserDto | null>(null);
  const [ready, setReady] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const isLoginPage = pathname === '/admin/login';

  useEffect(() => {
    if (isLoginPage) {
      setReady(true);
      return;
    }

    const token = getAdminToken();
    if (!token) {
      sessionStorage.removeItem(ADMIN_USER_KEY);
      router.replace('/admin/login');
      return;
    }

    // Hydrate cached admin user immediately to avoid blocking navigation
    try {
      const cachedRaw = sessionStorage.getItem(ADMIN_USER_KEY);
      if (cachedRaw) {
        setUser(JSON.parse(cachedRaw) as AuthUserDto);
        setReady(true);
      }
    } catch {
      sessionStorage.removeItem(ADMIN_USER_KEY);
    }

    adminFetch<AuthUserDto>('/auth/me')
      .then((me) => {
        setUser(me);
        sessionStorage.setItem(ADMIN_USER_KEY, JSON.stringify(me));
        setReady(true);
      })
      .catch(() => {
        localStorage.removeItem(ADMIN_TOKEN_KEY);
        sessionStorage.removeItem(ADMIN_USER_KEY);
        clearAdminCache();
        router.replace('/admin/login');
      });
  }, [isLoginPage, router]);

  const visibleNav = useMemo(() => {
    if (!user) return [];
    if (user.role === 'SUPERADMIN') return ADMIN_NAV;
    return ADMIN_NAV.filter((item) => {
      if (item.superAdminOnly) return false;
      if (!item.permission) return true;
      return Boolean(user.permissions?.[item.permission]);
    });
  }, [user]);

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (!ready || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory text-sm text-stone-muted">
        Verifying admin session...
      </div>
    );
  }

  const handleLogout = () => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    sessionStorage.removeItem(ADMIN_USER_KEY);
    clearAdminCache();
    setUser(null);
    router.replace('/admin/login');
  };

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4">
      {visibleNav.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === '/admin'
            ? pathname === '/admin'
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-sm px-3 py-2.5 text-xs tracking-wide transition ${
              active
                ? 'bg-brand text-ivory'
                : 'text-ivory/75 hover:bg-espresso-soft hover:text-ivory'
            }`}
          >
            <Icon className="h-4 w-4 flex-shrink-0" strokeWidth={1.7} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  const userBadge = (
    <div className="border-t border-gold/15 px-4 py-3 text-[11px]">
      <p className="truncate font-medium text-ivory">{user.name}</p>
      <p className="mt-0.5 truncate text-[10px] text-ivory/50">{user.email}</p>
      <span className="mt-1.5 inline-block rounded-sm bg-brand/80 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-ivory">
        {user.role === 'SUPERADMIN' ? 'Superadmin' : 'Store Admin'}
      </span>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-espresso lg:flex-row">
      {/* Mobile Admin Top Bar (< lg) */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-gold/15 bg-espresso px-4 text-ivory lg:hidden">
        <Link
          href="/admin"
          className="flex h-9 items-center overflow-hidden rounded-sm bg-[#F5F2EE] px-1.5"
        >
          <img
            src="/images/logo_english.jpeg"
            alt="Pachhyauri"
            className="h-7 w-auto object-contain"
          />
        </Link>
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open admin menu"
          className="p-1.5 text-ivory/90"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close admin menu"
            onClick={() => setMobileNavOpen(false)}
            className="absolute inset-0 bg-espresso-deep/70"
          />
          <aside className="relative z-10 flex h-full w-64 flex-col bg-espresso text-ivory shadow-2xl">
            <div className="flex items-center justify-between border-b border-gold/15 px-5 py-4">
              <div className="flex h-9 items-center overflow-hidden rounded-sm bg-[#F5F2EE] px-1.5">
                <img
                  src="/images/logo_english.jpeg"
                  alt="Pachhyauri"
                  className="h-7 w-auto object-contain"
                />
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1 text-ivory/70"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(() => setMobileNavOpen(false))}
            {userBadge}
            <div className="space-y-2 border-t border-gold/15 p-4 text-xs">
              <Link
                href="/"
                target="_blank"
                className="flex items-center gap-2 px-2 py-1.5 text-gold-soft hover:text-ivory"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                View Live Storefront
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-ivory/65 hover:text-red-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Desktop Sidebar (lg+) */}
      <aside className="hidden w-64 flex-shrink-0 flex-col bg-espresso text-ivory lg:flex">
        <div className="border-b border-gold/15 px-5 py-5">
          <Link
            href="/admin"
            className="flex h-11 w-fit items-center overflow-hidden rounded-sm bg-[#F5F2EE] px-2"
          >
            <img
              src="/images/logo_english.jpeg"
              alt="Pachhyauri"
              className="h-9 w-auto object-contain"
            />
          </Link>
        </div>

        {renderNavLinks()}
        {userBadge}

        <div className="space-y-2 border-t border-gold/15 p-4 text-xs">
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-2 px-2 py-1.5 text-gold-soft hover:text-ivory"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View Live Storefront
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-ivory/65 hover:text-red-300"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-x-auto p-4 sm:p-6 lg:p-10">
        <AdminToastProvider>{children}</AdminToastProvider>
      </main>
    </div>
  );
}
