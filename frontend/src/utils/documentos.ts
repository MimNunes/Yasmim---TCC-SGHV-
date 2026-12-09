// Mesma regra de backend/VetCareApi/Utils/Documentos.cs.

export const somenteDigitos = (valor: string | null | undefined) =>
  (valor ?? '').replace(/\D/g, '');

export function cpfValido(cpf: string): boolean {
  const digitos = somenteDigitos(cpf);
  if (digitos.length !== 11 || /^(\d)\1{10}$/.test(digitos)) return false;

  const numeros = [...digitos].map(Number);
  const verificador = (posicao: number) => {
    let soma = 0;
    for (let i = 0; i < posicao; i++) soma += numeros[i] * (posicao + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return numeros[9] === verificador(9) && numeros[10] === verificador(10);
}
