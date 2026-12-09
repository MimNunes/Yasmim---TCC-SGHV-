import { useRouter } from '@tanstack/react-router';
import { useEffect, useId, useState } from 'react';
import { useDebounce } from '../hooks/useDebounce';
import { inputTextVariants } from './InputText';

type BuscaListaProps = {
  busca: string;
  incluirInativos: boolean;
  placeholder: string;
  onMudar: (filtro: { busca: string; incluirInativos: boolean }) => void;
};

// Campo de busca com debounce + opção de incluir inativos. O estado oficial fica na URL (search params).
export function BuscaLista({ busca, incluirInativos, placeholder, onMudar }: BuscaListaProps) {
  const router = useRouter();
  const [caminhoDaLista] = useState(router.latestLocation.pathname);
  const [texto, setTexto] = useState(busca);
  const textoAtrasado = useDebounce(texto);
  const idBusca = useId();
  const idInativos = useId();

  useEffect(() => {
    // Se o usuário clicou num resultado antes de o debounce vencer, a navegação para o detalhe já
    // começou (a lista ainda aparece enquanto a página carrega). Aplicar o filtro agora a cancelaria.
    if (router.latestLocation.pathname !== caminhoDaLista) return;
    if (textoAtrasado !== busca) onMudar({ busca: textoAtrasado, incluirInativos });
  }, [textoAtrasado, busca, incluirInativos, onMudar, router, caminhoDaLista]);

  return (
    <div className="mb-4 flex flex-wrap items-center gap-4">
      <label htmlFor={idBusca} className="sr-only">
        Buscar
      </label>
      <input
        id={idBusca}
        type="search"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder={placeholder}
        className={inputTextVariants({ className: 'max-w-md flex-1 bg-surface' })}
      />
      <label
        htmlFor={idInativos}
        className="flex cursor-pointer items-center gap-2 text-sm text-muted"
      >
        <input
          id={idInativos}
          type="checkbox"
          checked={incluirInativos}
          onChange={(e) => onMudar({ busca: texto, incluirInativos: e.target.checked })}
          className="size-4 accent-primary-dark"
        />
        Incluir inativos
      </label>
    </div>
  );
}
