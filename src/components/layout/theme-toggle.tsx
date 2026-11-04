'use client';

import React from 'react';
import { useTheme } from '@/themes/theme-provider';
import { Button } from '@/components/ui/button';
import { Moon, Sun } from 'lucide-react';

export function ThemeToggle() {
  const { resolvedTheme, toggleTheme } = useTheme();

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      aria-label="Toggle theme"
      className="text-muted hover:text-foreground"
    >
      {resolvedTheme === 'dark' ? (
        <Sun className="h-4 w-4 text-brand-gold" />
      ) : (
        <Moon className="h-4 w-4" />
      )}
    </Button>
  );
}

