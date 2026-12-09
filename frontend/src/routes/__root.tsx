import { createRootRoute, Link, Outlet } from '@tanstack/react-router';

export const Route = createRootRoute({
  component: Outlet,
  notFoundComponent: () => (
    <main className="grid min-h-full place-items-center p-6 text-center">
      <div>
        <h1 className="text-lg font-bold">Página não encontrada</h1>
        <Link to="/" className="mt-2 inline-block text-sm font-semibold text-primary-dark">
          Voltar ao início
        </Link>
      </div>
    </main>
  ),
});
