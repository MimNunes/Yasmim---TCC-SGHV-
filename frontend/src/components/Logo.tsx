import { tv, type VariantProps } from 'tailwind-variants';

// Pata do logotipo, desenhada a partir do protótipo: três dedos e uma almofada arredondada.
export function Pata({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true" className={className}>
      <rect x="4" y="8" width="15" height="17" rx="7" />
      <rect x="23" y="2" width="16" height="18" rx="7.5" />
      <rect x="43" y="8" width="15" height="17" rx="7" />
      <rect x="14" y="28" width="36" height="34" rx="12" />
    </svg>
  );
}

const logoVariants = tv({
  slots: {
    raiz: 'inline-flex items-start font-bold tracking-tight',
    texto: '',
    pata: '',
  },
  variants: {
    tamanho: {
      sm: { raiz: 'gap-1', texto: 'text-lg', pata: 'size-4' },
      lg: { raiz: 'gap-1', texto: 'text-5xl', pata: '-mt-6 size-14' },
    },
  },
  defaultVariants: { tamanho: 'sm' },
});

type LogoProps = VariantProps<typeof logoVariants> & { className?: string };

export function Logo({ tamanho, className }: LogoProps) {
  const { raiz, texto, pata } = logoVariants({ tamanho });
  return (
    <span className={raiz({ className })}>
      <span className={texto()}>VetCare</span>
      <Pata className={pata()} />
    </span>
  );
}
