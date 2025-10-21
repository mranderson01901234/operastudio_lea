'use client';

import { cn } from '@/app/shared/utils/cn';
import { ButtonHTMLAttributes, forwardRef } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Premium Button Component
 * 
 * Features:
 * - Multiple variants (primary, secondary, ghost, destructive)
 * - Size options (sm, md, lg)
 * - Smooth transitions and micro-interactions
 * - Disabled states
 * - Full accessibility support
 * 
 * @example
 * <Button variant="primary" size="md">Click me</Button>
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'secondary', size = 'md', className, children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled}
        className={cn(
          // Base styles
          "inline-flex items-center justify-center rounded-lg font-medium",
          "transition-all duration-200 ease-out",
          "relative overflow-hidden",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
          "focus-visible:ring-[hsl(var(--border-active))]",
          
          // Disabled state
          disabled && "opacity-50 cursor-not-allowed pointer-events-none",
          
          // Size variants
          size === 'sm' && "px-3 py-1.5 text-11",
          size === 'md' && "px-4 py-2 text-12",
          size === 'lg' && "px-5 py-2.5 text-13",
          
          // Style variants
          !disabled && variant === 'primary' && [
            "bg-[hsl(var(--accent-primary))] text-[hsl(var(--bg-primary))]",
            "hover:bg-[hsl(var(--accent-secondary))]",
            "shadow-[0_2px_12px_rgba(255,255,255,0.15)]",
            "hover:shadow-[0_4px_20px_rgba(255,255,255,0.25)]",
            "hover:scale-[1.02] active:scale-[0.98]"
          ],
          
          !disabled && variant === 'secondary' && [
            "bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))]",
            "border border-[hsl(var(--border-primary))]",
            "hover:bg-[hsl(var(--bg-tertiary))]",
            "hover:border-[hsl(var(--border-hover))]",
            "shadow-premium-sm"
          ],
          
          !disabled && variant === 'ghost' && [
            "bg-transparent text-[hsl(var(--text-tertiary))]",
            "hover:bg-[hsl(var(--interactive-hover))]",
            "hover:text-[hsl(var(--text-primary))]"
          ],
          
          !disabled && variant === 'destructive' && [
            "bg-[hsl(var(--accent-error))] text-[hsl(var(--text-primary))]",
            "hover:brightness-110",
            "shadow-[0_2px_12px_rgba(255,68,68,0.2)]"
          ],
          
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

