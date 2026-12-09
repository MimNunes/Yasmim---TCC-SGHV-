import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Link, Navigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '../components/Button';
import { InputText } from '../components/InputText';
import { Logo, Pata } from '../components/Logo';
import { useAuth } from '../hooks/useAuth';
import { type LoginForm, loginSchema } from '../schemas/login';
import { mensagemDeErro } from '../services/api';
import { authService } from '../services/auth';

// Só aceita caminhos internos, evitando redirecionamento para outro site após o login.
function destinoSeguro(redirect?: string) {
  return redirect?.startsWith('/') && !redirect.startsWith('//') ? redirect : '/';
}

// Protótipo: Latex/imagens/Diagramas/login.png (Cap. 3, Figura "Protótipo da tela de login").
export function Login({ redirect }: { redirect?: string }) {
  const { autenticado, entrar } = useAuth();
  const [mostrarAjudaSenha, setMostrarAjudaSenha] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const login = useMutation({ mutationFn: authService.login, onSuccess: entrar });

  if (autenticado) return <Navigate to={destinoSeguro(redirect)} replace />;

  return (
    <div className="flex min-h-full">
      {/* Painel de marca — oculto em telas estreitas */}
      <aside className="relative hidden w-[45%] overflow-hidden bg-primary text-on-brand md:block">
        <div
          aria-hidden="true"
          className="absolute -top-16 -left-16 size-44 rounded-full bg-white/20"
        />
        <div
          aria-hidden="true"
          className="absolute top-24 right-20 size-28 rounded-full bg-primary-light"
        />
        <div
          aria-hidden="true"
          className="absolute bottom-20 left-10 size-36 rounded-full bg-primary-light"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-6 left-60 size-24 rounded-full bg-primary-light"
        />

        <Logo tamanho="lg" className="relative mt-24 ml-8" />

        <p className="absolute bottom-8 left-14 inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-4 py-1.5 text-xs text-primary-dark">
          <Pata className="size-3" />
          Cuidando com amor
        </p>
      </aside>

      <main className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-sm rounded-3xl bg-surface px-8 pt-8 pb-12 shadow-[0_8px_30px_rgb(56_74_69/0.08)]">
          <Logo className="mb-6 text-primary md:hidden" />

          <header className="border-b border-divider pb-6 text-center">
            <h1 className="text-xl font-bold">Bem-vindo!</h1>
            <p className="mt-1 text-xs text-muted">Faça login para acessar o sistema</p>
          </header>

          <form
            noValidate
            onSubmit={handleSubmit((dados) => login.mutate(dados))}
            className="mt-6 flex flex-col gap-4"
          >
            <InputText
              label="E-mail"
              type="email"
              autoComplete="email"
              placeholder="seu@email.com"
              erro={errors.email?.message}
              {...register('email')}
            />
            <InputText
              label="Senha"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              erro={errors.senha?.message}
              {...register('senha')}
            />

            <div className="-mt-1 text-right">
              <button
                type="button"
                onClick={() => setMostrarAjudaSenha((v) => !v)}
                aria-expanded={mostrarAjudaSenha}
                className="cursor-pointer text-xs text-primary-dark hover:underline"
              >
                Esqueceu a senha?
              </button>
              {/* TODO: recuperação de senha por e-mail depende do serviço de notificações (RF12). */}
              {mostrarAjudaSenha && (
                <p className="mt-1 text-left text-xs text-muted">
                  Procure o administrador do sistema para redefinir sua senha.
                </p>
              )}
            </div>

            {login.isError && (
              <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">
                {mensagemDeErro(login.error)}
              </p>
            )}

            <Button type="submit" size="lg" fullWidth loading={login.isPending}>
              Entrar no Sistema
            </Button>
            <p className="text-center text-xs text-muted">
              Ao entrar, você concorda com o tratamento dos seus dados descrito na{' '}
              <Link to="/privacidade" className="font-semibold text-primary-dark hover:underline">
                política de privacidade
              </Link>
              .
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}
