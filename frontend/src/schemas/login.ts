import { z } from 'zod';

// Espelha o LoginRequestValidator do back-end, que continua sendo a autoridade.
export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Informe o e-mail.').pipe(z.email('E-mail inválido.')),
  senha: z.string().min(1, 'Informe a senha.'),
});

export type LoginForm = z.infer<typeof loginSchema>;
