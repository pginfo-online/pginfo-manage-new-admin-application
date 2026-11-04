'use client';

import React from 'react';
import { useAuth } from '@/lib/auth-context';
import { useUIStore } from '@/lib/store';
import { ThemeToggle } from './theme-toggle';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Menu, LogOut, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export function Header() {
  const { admin, logout, role } = useAuth();
  const { setMobileMenuOpen } = useUIStore();

  return (
    <header className="sticky top-0 z-20 flex h-16 w-full items-center justify-between border-b border-border bg-surface/90 px-4 md:px-6 backdrop-blur-md">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setMobileMenuOpen(true)}
          className="md:hidden text-muted hover:text-foreground"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <div className="hidden sm:flex items-center gap-2">
          <Badge variant="gold" className="text-[11px] font-semibold tracking-wide uppercase">
            Platform Operations
          </Badge>
          <span className="text-xs text-muted">Multi-Tenant Admin Interface</span>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <ThemeToggle />

        {/* Admin Account Profile Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="gap-2 border-border bg-surface hover:bg-surface-subtle"
            >
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 border border-brand-gold/50 text-brand-gold text-xs font-bold">
                {admin?.user?.firstName?.[0] || 'A'}
              </div>
              <div className="hidden text-left sm:block">
                <p className="text-xs font-medium text-foreground leading-tight">
                  {admin?.user?.firstName || 'Platform Admin'}
                </p>
                <p className="text-[10px] text-muted leading-tight font-mono">
                  {role || 'SUPER_ADMIN'}
                </p>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-semibold leading-none text-foreground">
                  {admin?.user?.firstName} {admin?.user?.lastName}
                </p>
                <p className="text-xs leading-none text-muted font-mono truncate">
                  {admin?.user?.email}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />

            <div className="px-2 py-1.5 text-xs">
              <div className="flex items-center justify-between py-1">
                <span className="text-muted">Admin Role</span>
                <Badge variant="secondary" className="text-[10px]">
                  {role || 'SUPER_ADMIN'}
                </Badge>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-muted">Live Security</span>
                <span className="text-[11px] text-success-text font-medium flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" /> Enforced
                </span>
              </div>
            </div>

            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={logout}
              className="text-error-text focus:text-error-text cursor-pointer gap-2"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
