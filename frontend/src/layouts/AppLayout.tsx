import { Link, useNavigate } from '@tanstack/react-router';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Logo } from '../components/Logo';
import { useAuth } from '../hooks/useAuth';

// Cabeçalho dos protótipos (tela inicial, cadastros e pesquisa): logo, busca global, "+ Novo",
// usuário e botão MENU.
export function AppLayout({ children }: { children: ReactNode }) {
  const { usuario, sair, temPerfil } = useAuth();
  const navigate = useNavigate();
  const [aberto, setAberto] = useState<'menu' | 'novo' | null>(null);
  const [termo, setTermo] = useState('');
  const inicial = usuario?.nome.charAt(0).toUpperCase();
  const funcionario = temPerfil('Administrador', 'Veterinario', 'Atendente');
  const fechar = () => setAberto(null);
  const refMenus = useFecharAoClicarFora<HTMLDivElement>(aberto !== null, fechar);

  const pesquisar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!termo.trim()) return;
    navigate({ to: '/pesquisa', search: { q: termo.trim() } });
    setTermo('');
  };

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 bg-primary px-4 print:hidden">
        <Link
          to="/"
          aria-label="VetCare — início"
          className="rounded-lg bg-primary-dark px-3 py-1.5 text-on-brand"
        >
          <Logo />
        </Link>

        {funcionario && (
          <search>
            <form onSubmit={pesquisar} className="hidden sm:block">
              <input
                type="search"
                value={termo}
                onChange={(e) => setTermo(e.target.value)}
                aria-label="Buscar paciente, responsável ou veterinário"
                placeholder="🔍 Buscar paciente, responsável…"
                className="h-9 w-64 rounded-lg bg-surface-muted px-3 text-sm placeholder:text-placeholder focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary-dark/40"
              />
            </form>
          </search>
        )}

        <div ref={refMenus} className="ml-auto flex items-center gap-3">
          {funcionario && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setAberto(aberto === 'novo' ? null : 'novo')}
                aria-expanded={aberto === 'novo'}
                aria-controls="menu-novo"
                className="h-9 cursor-pointer rounded-lg bg-primary-soft px-3 text-xs font-bold text-primary-dark"
              >
                + NOVO
              </button>
              {aberto === 'novo' && (
                <nav id="menu-novo" aria-label="Novo cadastro" className={classeMenu}>
                  <MenuLink to="/cadastros/pacientes/novo" onClick={fechar}>
                    🐾 Novo paciente
                  </MenuLink>
                  <MenuLink to="/cadastros/responsaveis/novo" onClick={fechar}>
                    👤 Novo responsável
                  </MenuLink>
                  {temPerfil('Administrador') && (
                    <MenuLink to="/cadastros/funcionarios/novo" onClick={fechar}>
                      🪪 Novo funcionário
                    </MenuLink>
                  )}
                </nav>
              )}
            </div>
          )}

          <span
            aria-hidden="true"
            className="grid size-8 place-items-center rounded-full bg-primary-dark text-sm font-semibold text-on-brand"
          >
            {inicial}
          </span>
          {/* Texto escuro como no protótipo: branco sobre o verde fica ilegível. */}
          <span className="hidden text-sm font-medium text-foreground md:inline">
            {usuario?.nome}
          </span>

          <div className="relative">
            <button
              type="button"
              onClick={() => setAberto(aberto === 'menu' ? null : 'menu')}
              aria-expanded={aberto === 'menu'}
              aria-controls="menu-principal"
              className="h-9 cursor-pointer rounded-lg bg-foreground px-4 text-xs font-bold tracking-wide text-on-brand"
            >
              MENU
            </button>
            {aberto === 'menu' && (
              <nav id="menu-principal" aria-label="Menu principal" className={classeMenu}>
                <MenuLink to="/" onClick={fechar}>
                  Início
                </MenuLink>
                {funcionario && (
                  <>
                    <MenuLink to="/agenda" onClick={fechar}>
                      Agenda
                    </MenuLink>
                    <MenuLink to="/pesquisa" onClick={fechar}>
                      Pesquisa
                    </MenuLink>
                    <MenuLink to="/estoque" onClick={fechar}>
                      Estoque
                    </MenuLink>
                    {temPerfil('Administrador', 'Atendente') && (
                      <MenuLink to="/financeiro" onClick={fechar}>
                        Financeiro
                      </MenuLink>
                    )}
                    <MenuLink to="/vacinas" onClick={fechar}>
                      Vacinas (reforços)
                    </MenuLink>
                    {/* Mesmos perfis do bloco "Exames" da tela inicial (RN18). */}
                    {temPerfil('Administrador', 'Veterinario') && (
                      <MenuLink to="/exames" onClick={fechar}>
                        Exames
                      </MenuLink>
                    )}
                    {temPerfil('Administrador', 'Veterinario') && (
                      <MenuLink to="/internacoes" onClick={fechar}>
                        Internação
                      </MenuLink>
                    )}
                    <MenuLink to="/cadastros/pacientes" onClick={fechar}>
                      Pacientes
                    </MenuLink>
                    <MenuLink to="/cadastros/responsaveis" onClick={fechar}>
                      Responsáveis
                    </MenuLink>
                  </>
                )}
                {!funcionario && temPerfil('Tutor') && (
                  <MenuLink to="/minha-area/agendar" onClick={fechar}>
                    Agendar consulta
                  </MenuLink>
                )}
                {temPerfil('Administrador') && (
                  <MenuLink to="/cadastros/funcionarios" onClick={fechar}>
                    Funcionários
                  </MenuLink>
                )}
                <MenuLink to="/privacidade" onClick={fechar}>
                  Política de privacidade
                </MenuLink>
                <hr className="my-2 border-divider" />
                <button
                  type="button"
                  onClick={sair}
                  className="block w-full cursor-pointer px-4 py-2 text-left text-danger hover:bg-surface-muted"
                >
                  Sair
                </button>
              </nav>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-1">{children}</div>
    </div>
  );
}

const classeMenu =
  'absolute right-0 z-30 mt-2 w-56 overflow-hidden rounded-2xl bg-surface py-2 text-sm shadow-lg';

function MenuLink({
  to,
  onClick,
  children,
}: {
  to: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Link to={to} onClick={onClick} className="block px-4 py-2 hover:bg-surface-muted">
      {children}
    </Link>
  );
}

// Fecha menus suspensos ao clicar fora deles ou ao pressionar Esc.
function useFecharAoClicarFora<T extends HTMLElement>(ativo: boolean, fechar: () => void) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!ativo) return;
    const aoClicar = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) fechar();
    };
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') fechar();
    };
    document.addEventListener('mousedown', aoClicar);
    document.addEventListener('keydown', aoTeclar);
    return () => {
      document.removeEventListener('mousedown', aoClicar);
      document.removeEventListener('keydown', aoTeclar);
    };
  }, [ativo, fechar]);
  return ref;
}
