import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { AuthResponse, ProblemDetails } from '../models/auth';
import { lerTokens, limparTokens, salvarTokens } from '../utils/token';

// Em desenvolvimento, '/api' passa pelo proxy do Vite (vite.config.ts), que remove o prefixo.
// Os caminhos das chamadas NÃO levam '/api': use '/Auth/login', '/Animais' etc.
const baseURL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({ baseURL });

// 401 nestas rotas é credencial inválida ou sessão encerrada — tentar refresh não faz sentido.
const ROTAS_SEM_REFRESH = ['/Auth/login', '/Auth/refresh'];

api.interceptors.request.use((config) => {
  const tokens = lerTokens();
  if (tokens) config.headers.Authorization = `Bearer ${tokens.accessToken}`;
  return config;
});

// Promise compartilhada: várias requisições que recebem 401 ao mesmo tempo aguardam UM único refresh.
let refreshEmAndamento: Promise<string> | null = null;

async function renovarAccessToken(): Promise<string> {
  const tokens = lerTokens();
  if (!tokens) throw new Error('Sem sessão para renovar.');

  // axios "puro", sem os interceptors desta instância, para não entrar em loop.
  const { data } = await axios.post<AuthResponse>(`${baseURL}/Auth/refresh`, {
    refreshToken: tokens.refreshToken,
  });
  salvarTokens(data);
  return data.accessToken;
}

type RequisicaoRepetivel = InternalAxiosRequestConfig & { _repetida?: boolean };

api.interceptors.response.use(
  (resposta) => resposta,
  async (error: AxiosError) => {
    const original = error.config as RequisicaoRepetivel | undefined;
    const ehRotaDeAuth = ROTAS_SEM_REFRESH.some((rota) => original?.url?.startsWith(rota));

    if (error.response?.status !== 401 || !original || original._repetida || ehRotaDeAuth) {
      return Promise.reject(error);
    }

    original._repetida = true;

    // A requisição saiu com um token que já foi substituído: outra chamada concluiu o refresh enquanto
    // esta resposta 401 estava a caminho. Basta repetir com o token atual — um novo refresh seria
    // desnecessário (e, com rotação, arriscado).
    const tokenAtual = lerTokens()?.accessToken;
    if (tokenAtual && original.headers.Authorization !== `Bearer ${tokenAtual}`) {
      original.headers.Authorization = `Bearer ${tokenAtual}`;
      return api(original);
    }

    try {
      refreshEmAndamento ??= renovarAccessToken().finally(() => {
        refreshEmAndamento = null;
      });
      const novoToken = await refreshEmAndamento;
      original.headers.Authorization = `Bearer ${novoToken}`;
      return api(original);
    } catch {
      // Evento em vez de importar o AuthContext: evita importação circular (o AuthContext já depende de api.ts).
      limparTokens();
      window.dispatchEvent(new CustomEvent('auth:unauthorized'));
      return Promise.reject(error);
    }
  },
);

export const fetcher = <T>(url: string) => api.get<T>(url).then((r) => r.data);

// Mensagem para exibir ao usuário a partir de qualquer erro de requisição.
export function mensagemDeErro(error: unknown): string {
  if (axios.isAxiosError<ProblemDetails>(error)) {
    if (!error.response) return 'Não foi possível conectar ao servidor. Verifique sua conexão.';
    const problema = error.response.data;
    if (problema?.detail) return problema.detail;
    if (problema?.errors) return Object.values(problema.errors).flat()[0] ?? 'Dados inválidos.';
    if (problema?.title) return problema.title;
  }
  return 'Ocorreu um erro inesperado. Tente novamente.';
}
