// Espelha os DTOs de backend/VetCareApi/DTOs/Auth e os perfis de Models/Perfis.cs.

export const PERFIS = ['Administrador', 'Veterinario', 'Atendente', 'Tutor'] as const;
export type Perfil = (typeof PERFIS)[number];

export const PERFIS_FUNCIONARIOS: Perfil[] = ['Administrador', 'Veterinario', 'Atendente'];

export type Usuario = {
  id: number;
  nome: string;
  email: string;
  perfis: Perfil[];
};

export type LoginRequest = {
  email: string;
  senha: string;
};

export type AuthResponse = {
  accessToken: string;
  accessTokenExpiraEm: string;
  refreshToken: string;
  refreshTokenExpiraEm: string;
  usuario: Usuario;
};

// Formato de erro da API (RFC 9457). Erros de validação trazem `errors` por campo (PascalCase).
export type ProblemDetails = {
  title?: string;
  status?: number;
  detail?: string;
  errors?: Record<string, string[]>;
};
