import axios from 'axios';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import type { ProblemDetails } from '../models/auth';

// Leva os erros de validação do back-end (400, chaves em PascalCase) para os campos do formulário.
// Retorna true se algum erro foi associado a um campo; nesse caso não é preciso exibir alerta geral.
export function aplicarErrosDoServidor<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  campos: readonly Path<T>[],
): boolean {
  if (!axios.isAxiosError<ProblemDetails>(error) || error.response?.status !== 400) return false;

  const erros = error.response.data?.errors ?? {};
  let aplicou = false;
  for (const [chave, mensagens] of Object.entries(erros)) {
    const campo = (chave.charAt(0).toLowerCase() + chave.slice(1)) as Path<T>;
    if (campos.includes(campo) && mensagens.length) {
      setError(campo, { type: 'server', message: mensagens[0] });
      aplicou = true;
    }
  }
  return aplicou;
}
