import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Loader2 } from 'lucide-react';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
  variant?:
    | 'default'
    | 'secondary'
    | 'outline'
    | 'destructive'
    | 'ghost'
    | 'gold'
    | 'link';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'default',
      size = 'md',
      asChild = false,
      isLoading = false,
      disabled,
      children,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : 'button';

    const baseStyles =
      'inline-flex items-center justify-center font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer';

    const variants = {
      default:
        'bg-primary text-primary-foreground hover:bg-primary-hover shadow-sm focus-visible:ring-primary',
      secondary:
        'bg-surface-subtle text-foreground hover:bg-border focus-visible:ring-border',
      outline:
        'border border-border bg-surface text-foreground hover:bg-surface-subtle hover:text-foreground focus-visible:ring-border',
      destructive:
        'bg-error-bg text-error-text border border-error-border hover:opacity-90 focus-visible:ring-red-500',
      ghost:
        'text-foreground hover:bg-surface-subtle focus-visible:ring-border',
      gold:
        'bg-brand-gold text-slate-950 font-semibold hover:bg-brand-gold-hover shadow-sm focus-visible:ring-brand-gold',
      link:
        'text-primary underline-offset-4 hover:underline p-0 h-auto font-normal',
    };

    const sizes = {
      sm: 'h-8 px-3 text-xs rounded-md gap-1.5',
      md: 'h-9 px-4 text-sm rounded-md gap-2',
      lg: 'h-11 px-6 text-base rounded-lg gap-2.5',
      icon: 'h-9 w-9 rounded-md',
    };

    return (
      <Comp
        ref={ref}
        disabled={disabled || isLoading}
        className={twMerge(
          clsx(
            baseStyles,
            variants[variant],
            sizes[size],
            className,
          ),
        )}
        {...props}
      >
        {isLoading && (
          <Loader2 className="h-4 w-4 animate-spin text-current shrink-0" />
        )}
        {children}
      </Comp>
    );
  },
);
Button.displayName = 'Button';

