// Espelha backend/VetCareApi/DTOs/Comum/Paginacao.cs.

export type FiltroPaginado = {
  busca?: string;
  pagina?: number;
  tamanhoPagina?: number;
  incluirInativos?: boolean;
};

export type Pagina<T> = {
  itens: T[];
  total: number;
  pagina: number;
  tamanhoPagina: number;
};
