import { ButtonHTMLAttributes, forwardRef } from 'react';

type Variant = 'primary' | 'dark' | 'outline' | 'danger';
type Size = 'sm' | 'md' | 'lg';

const VARIANT: Record<Variant, string> = {
  // vermilion-600 (not the lighter brand vermilion) so white text meets WCAG AA
  primary: 'bg-vermilion-600 text-white hover:bg-vermilion-700',
  dark: 'bg-ink text-cream hover:bg-black',
  outline: 'border border-ink bg-transparent text-ink hover:bg-ink/5',
  danger: 'border border-vermilion-600 bg-transparent text-vermilion-600 hover:bg-vermilion-600/10',
};
const SIZE: Record<Size, string> = {
  sm: 'min-h-9 px-3 text-sm rounded-lg',
  md: 'min-h-11 px-5 text-base rounded-xl',
  lg: 'min-h-12 px-6 text-base rounded-xl',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', className = '', type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`inline-flex items-center justify-center whitespace-nowrap font-bold transition-colors disabled:cursor-not-allowed disabled:border-transparent disabled:bg-edge disabled:text-ink-soft ${SIZE[size]} ${VARIANT[variant]} ${className}`}
      {...rest}
    />
  );
});
