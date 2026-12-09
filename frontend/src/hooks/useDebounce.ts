import { useEffect, useState } from 'react';

// Atrasa a atualização do valor: evita uma requisição por tecla nas buscas (RF14).
export function useDebounce<T>(valor: T, atrasoMs = 350) {
  const [atrasado, setAtrasado] = useState(valor);

  useEffect(() => {
    const timer = setTimeout(() => setAtrasado(valor), atrasoMs);
    return () => clearTimeout(timer);
  }, [valor, atrasoMs]);

  return atrasado;
}
