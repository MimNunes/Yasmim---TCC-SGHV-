import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { useAuth } from '../hooks/useAuth';

// Menu lateral do módulo Cadastros — protótipo Latex/imagens/Diagramas/"Cadastro Funcionário.png".
export function CadastrosLayout({ children }: { children: ReactNode }) {
  const { temPerfil } = useAuth();
  const administrador = temPerfil('Administrador');

  return (
    <>
      <aside className="hidden w-52 shrink-0 border-r border-divider bg-surface p-2 md:block">
        <p className="mb-3 flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-on-brand">
          <span aria-hidden="true">👥</span> Cadastros
        </p>
        <nav aria-label="Cadastros" className="flex flex-col gap-1 text-sm">
          <ItemMenu to="/cadastros/pacientes" icone="🐾">
            Pacientes
          </ItemMenu>
          <ItemMenu to="/cadastros/responsaveis" icone="👤">
            Responsáveis
          </ItemMenu>
          {/* Equipe: só o administrador vê (RN18). A API também nega aos demais perfis. */}
          {administrador && (
            <>
              <ItemMenu to="/cadastros/funcionarios" icone="🪪">
                Funcionários
              </ItemMenu>
              <ItemMenu to="/cadastros/veterinarios" icone="🩺">
                Veterinários
              </ItemMenu>
            </>
          )}
        </nav>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-6">{children}</main>
    </>
  );
}

function ItemMenu({ to, icone, children }: { to: string; icone: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-2 rounded-lg px-3 py-2 text-muted hover:bg-surface-muted"
      activeProps={{ className: 'bg-primary-soft font-semibold text-foreground' }}
    >
      <span aria-hidden="true">{icone}</span>
      {children}
    </Link>
  );
}
