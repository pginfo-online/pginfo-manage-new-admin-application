'use client';

import * as Dialog from '@radix-ui/react-dialog';
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { useUIStore } from '@/lib/store';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import {
  LayoutDashboard,
  Users,
  Building2,
  Home,
  Bed,
  UserCheck,
  CalendarCheck,
  MessageSquareWarning,
  Megaphone,
  CreditCard,
  Receipt,
  AlertCircle,
  Landmark,
  BarChart3,
  ShieldAlert,
  FolderGit2,
  Sliders,
  UserCog,
  X,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import type { PlatformPermission } from '@/types/auth';

interface NavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: PlatformPermission;
  badge?: string;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

export function Sidebar() {
  const pathname = usePathname();
  const { hasPermission, role } = useAuth();
  const { sidebarOpen, toggleSidebar, mobileMenuOpen, setMobileMenuOpen } =
    useUIStore();

  const sections: NavSection[] = [
    {
      title: 'Overview',
      items: [
        {
          title: 'Dashboard',
          href: '/',
          icon: LayoutDashboard,
          permission: 'dashboard.read',
        },
      ],
    },
    {
      title: 'Core Management',
      items: [
        {
          title: 'Users',
          href: '/users',
          icon: Users,
          permission: 'users.read',
        },
        {
          title: 'Organizations',
          href: '/organizations',
          icon: Building2,
          permission: 'organizations.read',
        },
        {
          title: 'Properties',
          href: '/properties',
          icon: Home,
          permission: 'properties.read',
        },
      ],
    },
    {
      title: 'Inventory & Occupancy',
      items: [
        {
          title: 'Inventory (Rooms & Beds)',
          href: '/inventory',
          icon: Bed,
          permission: 'inventory.read',
        },
        {
          title: 'Residents',
          href: '/residents',
          icon: UserCheck,
          permission: 'residents.read',
        },
        {
          title: 'Bookings',
          href: '/bookings',
          icon: CalendarCheck,
          permission: 'bookings.read',
        },
      ],
    },
    {
      title: 'Support & Communications',
      items: [
        {
          title: 'Complaints',
          href: '/complaints',
          icon: MessageSquareWarning,
          permission: 'support.read',
        },
        {
          title: 'Announcements',
          href: '/announcements',
          icon: Megaphone,
          permission: 'support.read',
        },
      ],
    },
    {
      title: 'Finance & Banking',
      items: [
        {
          title: 'Payments Register',
          href: '/finance/payments',
          icon: CreditCard,
          permission: 'finance.read',
        },
        {
          title: 'Online Collections & Payouts',
          href: '/finance/collections',
          icon: Landmark,
          permission: 'finance.read',
        },
        {
          title: 'Rent Invoice Ledger',
          href: '/finance/ledger',
          icon: Receipt,
          permission: 'finance.read',
        },
        {
          title: 'Pending Work Queue',
          href: '/finance/pending',
          icon: AlertCircle,
          permission: 'finance.read',
        },
        {
          title: 'Payout KYC Accounts',
          href: '/finance/payout-accounts',
          icon: Landmark,
          permission: 'banks.read',
        },
      ],
    },
    {
      title: 'Reports & Governance',
      items: [
        {
          title: 'Portfolio Reports',
          href: '/reports',
          icon: BarChart3,
          permission: 'reports.read',
        },
        {
          title: 'Audit Logs',
          href: '/governance/audit-logs',
          icon: ShieldAlert,
          permission: 'audit.read',
        },
        {
          title: 'Investigation Cases',
          href: '/governance/cases',
          icon: FolderGit2,
          permission: 'support.read',
        },
        {
          title: 'Platform Settings',
          href: '/governance/settings',
          icon: Sliders,
          permission: 'settings.read',
        },
      ],
    },
    {
      title: 'Platform Access',
      items: [
        {
          title: 'Administrators',
          href: '/access/admins',
          icon: UserCog,
          permission: 'admins.manage',
        },
      ],
    },
  ];

  const renderNavContent = (mobile = false) => (
    <div className="flex h-full flex-col justify-between">
      <div className="flex flex-col gap-6 p-4">
        {/* Brand Header */}
        <div className="flex items-center justify-between px-2">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 border border-brand-gold/40 text-brand-gold font-bold shadow-xs">
              <ShieldCheck className="h-5 w-5" />
            </div>
            {(sidebarOpen || mobile) && (
              <div className="flex flex-col">
                <span className="text-sm font-bold tracking-tight text-foreground flex items-center gap-1.5">
                  PgInfo <span className="text-[11px] font-semibold text-brand-gold">ADMIN</span>
                </span>
                <span className="text-[10px] text-muted tracking-wider uppercase">
                  Control Plane
                </span>
              </div>
            )}
          </Link>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden text-muted hover:text-foreground p-1"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Sections */}
        <nav className="flex flex-col gap-6 overflow-y-auto max-h-[calc(100dvh-180px)] pr-1">
          {sections.map((section) => {
            const visibleItems = section.items.filter(
              (item) => !item.permission || hasPermission(item.permission),
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={section.title} className="flex flex-col gap-1">
                {(sidebarOpen || mobile) && (
                  <span className="px-3 text-[10px] font-semibold tracking-wider text-muted uppercase mb-1">
                    {section.title}
                  </span>
                )}
                {visibleItems.map((item) => {
                  const isActive =
                    item.href === '/'
                      ? pathname === '/'
                      : pathname === item.href ||
                        pathname.startsWith(`${item.href}/`);
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      aria-label={item.title}
                      aria-current={isActive ? 'page' : undefined}
                      title={!sidebarOpen && !mobile ? item.title : undefined}
                      className={twMerge(
                        clsx(
                          'flex items-center gap-3 rounded-md px-3 py-2 text-xs font-medium transition-colors select-none',
                          isActive
                            ? 'bg-brand-gold/15 text-brand-gold-text dark:text-brand-gold font-semibold border-l-2 border-brand-gold'
                            : 'text-muted-foreground hover:bg-surface-subtle hover:text-foreground',
                          !sidebarOpen && !mobile && 'justify-center px-2',
                        ),
                      )}
                    >
                      <Icon
                        className={twMerge(
                          clsx(
                            'h-4 w-4 shrink-0',
                            isActive ? 'text-brand-gold' : 'text-muted',
                          ),
                        )}
                      />
                      {(sidebarOpen || mobile) && (
                        <span className="truncate">{item.title}</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>
      </div>

      {/* Footer Role Indicator & Collapse Toggle */}
      <div className="border-t border-border p-3">
        <div className="flex items-center justify-between">
          {(sidebarOpen || mobile) && (
            <div className="flex flex-col text-xs px-2 truncate">
              <span className="font-semibold text-foreground truncate">
                Role: {role || 'Operator'}
              </span>
              <span className="text-[10px] text-muted">PgInfo SaaS Platform</span>
            </div>
          )}
          <button
            onClick={toggleSidebar}
            className="hidden md:flex h-8 w-8 items-center justify-center rounded-md border border-border bg-surface text-muted hover:text-foreground transition-colors ml-auto"
            aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            {sidebarOpen ? (
              <ChevronLeft className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside
        className={twMerge(
          clsx(
            'hidden md:flex flex-col border-r border-border bg-surface transition-[width] duration-200 motion-reduce:transition-none z-30 shrink-0 sticky top-0 h-screen',
            sidebarOpen ? 'w-64' : 'w-18',
          ),
        )}
      >
        {renderNavContent()}
      </aside>

      <Dialog.Root open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm md:hidden" />
          <Dialog.Content className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-surface shadow-2xl md:hidden">
            <Dialog.Title className="sr-only">Workspace navigation</Dialog.Title>
            <Dialog.Description className="sr-only">Navigate to an administration page.</Dialog.Description>
            {renderNavContent(true)}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
