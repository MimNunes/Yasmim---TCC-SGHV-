import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { Login } from '../pages/Login';

const buscaSchema = z.object({
  redirect: z.string().optional().catch(undefined),
});

export const Route = createFileRoute('/login')({
  validateSearch: buscaSchema,
  component: function RotaLogin() {
    const { redirect } = Route.useSearch();
    return <Login redirect={redirect} />;
  },
});
