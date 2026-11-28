'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, Home } from 'lucide-react';

const routeNameMap: Record<string, string> = {
  users: 'Users',
  organizations: 'Organizations',
  properties: 'Properties',
  inventory: 'Inventory',
  residents: 'Residents',
  bookings: 'Bookings',
  complaints: 'Complaints',
  announcements: 'Announcements',
  finance: 'Finance',
  payments: 'Payments',
  ledger: 'Rent Invoice Ledger',
  pending: 'Pending Work Queue',
  collections: 'Online Collections & Payouts',
  'payout-accounts': 'Payout KYC Accounts',
  reports: 'Portfolio Reports',
  governance: 'Governance',
  'audit-logs': 'Audit Logs',
  cases: 'Investigation Cases',
  settings: 'Platform Settings',
  access: 'Access Control',
  admins: 'Administrators',
};

export function Breadcrumbs() {
  const pathname = usePathname();
  if (pathname === '/' || pathname === '/login') return null;

  const segments = pathname.split('/').filter(Boolean);

  return (
    <nav aria-label="Breadcrumb" className="flex items-center text-xs text-muted mb-4">
      <Link
        href="/"
        className="flex items-center hover:text-foreground transition-colors"
      >
        <Home className="h-3.5 w-3.5 mr-1" />
        <span>Control Plane</span>
      </Link>

      {segments.map((segment, index) => {
        const href = `/${segments.slice(0, index + 1).join('/')}`;
        const isLast = index === segments.length - 1;
        const name = routeNameMap[segment] || segment;

        return (
          <React.Fragment key={href}>
            <ChevronRight className="h-3.5 w-3.5 mx-1.5 text-muted/60" />
            {isLast ? (
              <span className="font-medium text-foreground">{name}</span>
            ) : (
              <Link
                href={href}
                className="hover:text-foreground transition-colors"
              >
                {name}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}

