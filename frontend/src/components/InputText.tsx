import { type ComponentProps, type ReactNode, useId } from 'react';
import { tv } from 'tailwind-variants';

export const inputTextVariants = tv({
  base: [
    'w-full rounded-xl border bg-surface-muted px-3 text-sm text-foreground transition-colors',
    'placeholder:text-placeholder',
    'focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30',
    'disabled:cursor-not-allowed disabled:opacity-60',
  ],
  variants: {
    invalido: {
      true: 'border-danger focus:border-danger focus:ring-danger/20',
      false: 'border-border',
    },
    multilinha: {
      true: 'min-h-24 resize-y py-2.5',
      false: 'h-11',
    },
  },
  defaultVariants: { invalido: false, multilinha: false },
});

type CampoProps = {
  label: string;
  erro?: string;
  obrigatorio?: boolean;
  className?: string;
  // Recebe os atributos de acessibilidade que ligam o controle ao rótulo e à mensagem de erro.
  children: (aria: {
    id: string;
    'aria-invalid': boolean;
    'aria-describedby'?: string;
  }) => ReactNode;
  id?: string;
};

// Rótulo + controle + mensagem de erro. Base de InputText, SelectField e TextAreaField.
export function Campo({ label, erro, obrigatorio, className, children, id }: CampoProps) {
  const idGerado = useId();
  const controleId = id ?? idGerado;
  const erroId = `${controleId}-erro`;

  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ''}`}>
      <label htmlFor={controleId} className="text-xs font-medium text-muted">
        {label}
        {obrigatorio && (
          <span aria-hidden="true" className="text-danger">
            {' '}
            *
          </span>
        )}
      </label>
      {children({
        id: controleId,
        'aria-invalid': !!erro,
        'aria-describedby': erro ? erroId : undefined,
      })}
      {erro && (
        <p id={erroId} className="text-xs text-danger">
          {erro}
        </p>
      )}
    </div>
  );
}

type CampoBaseProps = {
  label: string;
  erro?: string;
  obrigatorio?: boolean;
  wrapperClassName?: string;
};

// React 19: `ref` chega como prop comum, então todos funcionam com register() do react-hook-form.
export function InputText({
  label,
  erro,
  obrigatorio,
  wrapperClassName,
  id,
  className,
  ...props
}: ComponentProps<'input'> & CampoBaseProps) {
  return (
    <Campo label={label} erro={erro} obrigatorio={obrigatorio} className={wrapperClassName} id={id}>
      {(aria) => (
        <input
          {...aria}
          required={obrigatorio}
          className={inputTextVariants({ invalido: !!erro, className })}
          {...props}
        />
      )}
    </Campo>
  );
}

export function SelectField({
  label,
  erro,
  obrigatorio,
  wrapperClassName,
  id,
  className,
  children,
  ...props
}: ComponentProps<'select'> & CampoBaseProps) {
  return (
    <Campo label={label} erro={erro} obrigatorio={obrigatorio} className={wrapperClassName} id={id}>
      {(aria) => (
        <select
          {...aria}
          required={obrigatorio}
          className={inputTextVariants({ invalido: !!erro, className })}
          {...props}
        >
          {children}
        </select>
      )}
    </Campo>
  );
}

export function TextAreaField({
  label,
  erro,
  obrigatorio,
  wrapperClassName,
  id,
  className,
  ...props
}: ComponentProps<'textarea'> & CampoBaseProps) {
  return (
    <Campo label={label} erro={erro} obrigatorio={obrigatorio} className={wrapperClassName} id={id}>
      {(aria) => (
        <textarea
          {...aria}
          required={obrigatorio}
          className={inputTextVariants({ invalido: !!erro, multilinha: true, className })}
          {...props}
        />
      )}
    </Campo>
  );
}
