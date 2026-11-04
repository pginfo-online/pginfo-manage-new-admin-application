export const tokens = {
  colors: {
    gold: {
      50: '#FBF8EF',
      100: '#F6EFCF',
      200: '#EDE0A3',
      300: '#E1CD72',
      400: '#D5BC48',
      500: '#C5A82B', // Core Brand Gold Accent
      600: '#A98D1E',
      700: '#846C17',
      800: '#645014',
      900: '#483911',
    },
    slate: {
      50: '#F8FAFC',
      100: '#F1F5F9',
      200: '#E2E8F0',
      300: '#CBD5E1',
      400: '#94A3B8',
      500: '#64748B',
      600: '#475569',
      700: '#334155',
      800: '#1E293B',
      900: '#0F172A',
      950: '#020617',
    },
    status: {
      success: {
        bgLight: '#ECFDF5',
        textLight: '#065F46',
        borderLight: '#A7F3D0',
        bgDark: '#064E3B20',
        textDark: '#34D399',
        borderDark: '#05966950',
      },
      warning: {
        bgLight: '#FFFBEB',
        textLight: '#92400E',
        borderLight: '#FDE68A',
        bgDark: '#78350F20',
        textDark: '#FBBF24',
        borderDark: '#D9770650',
      },
      error: {
        bgLight: '#FEF2F2',
        textLight: '#991B1B',
        borderLight: '#FECACA',
        bgDark: '#7F1D1D20',
        textDark: '#F87171',
        borderDark: '#DC262650',
      },
      info: {
        bgLight: '#EFF6FF',
        textLight: '#1E40AF',
        borderLight: '#BFDBFE',
        bgDark: '#1E3A8A20',
        textDark: '#60A5FA',
        borderDark: '#2563EB50',
      },
    },
  },
  radius: {
    none: '0px',
    sm: '0.25rem', // 4px
    md: '0.375rem', // 6px
    lg: '0.5rem', // 8px
    xl: '0.75rem', // 12px
    full: '9999px',
  },
  typography: {
    fontSans: 'var(--font-geist-sans), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    fontMono: 'var(--font-geist-mono), monospace',
  },
} as const;

export type DesignTokens = typeof tokens;

