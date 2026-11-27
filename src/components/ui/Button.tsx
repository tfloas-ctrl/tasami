import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
type Size = 'sm' | 'md' | 'lg';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
};

const variants: Record<Variant, string> = {
  primary:
    'bg-gradient-to-l from-burgundy-600 via-burgundy-700 to-indigo-600 text-snow shadow-glow-burgundy hover:shadow-glow hover:brightness-110',
  secondary: 'glass text-snow hover:border-indigo-400/50 hover:bg-indigo-900/40',
  ghost: 'text-silver-200 hover:text-snow hover:bg-white/5',
  danger: 'bg-danger-900/60 text-danger-300 border border-danger-500/30 hover:bg-danger-900',
  success: 'bg-success-900/60 text-success-300 border border-success-500/30 hover:bg-success-900',
};

const sizes: Record<Size, string> = {
  sm: 'h-9 px-4 text-xs gap-2',
  md: 'h-11 px-6 text-sm gap-2',
  lg: 'h-14 px-8 text-base gap-3',
};

export function buttonClass(variant: Variant = 'primary', size: Size = 'md') {
  return `relative inline-flex items-center justify-center rounded-full font-semibold transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-50 active:scale-[.98] ${variants[variant]} ${sizes[size]}`;
}

export function Button({ variant = 'primary', size = 'md', loading = false, icon, className = '', children, disabled, ...rest }: ButtonProps) {
  return (
    <button className={`${buttonClass(variant, size)} ${className}`} disabled={disabled || loading} {...rest}>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}
