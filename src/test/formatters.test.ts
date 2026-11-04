import { describe, it, expect } from 'vitest';
import {
  formatPaise,
  formatPaiseCompact,
  formatNumber,
  formatPercent,
  formatDate,
} from '@/lib/formatters';

describe('formatters', () => {
  describe('formatPaise', () => {
    it('formats positive paise values to Indian Rupees with decimals', () => {
      const result = formatPaise(100000); // 1000 rupees
      // Intl INR currency string contains ₹
      expect(result).toContain('1,000.00');
    });

    it('formats zero paise correctly', () => {
      const result = formatPaise(0);
      expect(result).toContain('0.00');
    });

    it('formats large paise amounts with Indian number groupings', () => {
      const result = formatPaise(25000000); // 2,50,000 rupees
      expect(result).toContain('2,50,000.00');
    });

    it('returns a dash for null and undefined', () => {
      expect(formatPaise(null)).toBe('—');
      expect(formatPaise(undefined)).toBe('—');
    });
  });

  describe('formatPaiseCompact', () => {
    it('formats Crores compactly', () => {
      const result = formatPaiseCompact(1000000000); // 1 Cr rupees
      expect(result).toBe('₹1.00 Cr');
    });

    it('formats Lakhs compactly', () => {
      const result = formatPaiseCompact(15000000); // 1.5 Lakh rupees
      expect(result).toBe('₹1.50 L');
    });

    it('formats Thousands compactly', () => {
      const result = formatPaiseCompact(500000); // 5K rupees
      expect(result).toBe('₹5.0 K');
    });
  });

  describe('formatNumber', () => {
    it('formats with Indian grouping system', () => {
      expect(formatNumber(100000)).toBe('1,00,000');
      expect(formatNumber(null)).toBe('—');
    });
  });

  describe('formatPercent', () => {
    it('formats decimals to percentage strings', () => {
      expect(formatPercent(0.854)).toBe('85.4%');
      expect(formatPercent(1)).toBe('100.0%');
      expect(formatPercent(0)).toBe('0.0%');
      expect(formatPercent(null)).toBe('0%');
    });
  });

  describe('formatDate', () => {
    it('formats ISO timestamps to human-readable dates', () => {
      const formatted = formatDate('2026-11-04T05:00:00.000Z');
      expect(formatted).toContain('2026');
      expect(formatDate(null)).toBe('—');
    });
  });
});

