namespace VetCareApi.Models.Enums;

// Grupos do protótipo "Solicitar exame" (Laboratorial, Imagem, Microbiologia, Outros).
public enum CategoriaExame
{
    Laboratorial = 1,
    Imagem = 2,
    Microbiologia = 3,
    Outros = 4
}

public enum PrioridadeExame
{
    Normal = 1,
    Urgente = 2,
    Emergencia = 3
}

// Status do diagrama de classes. "Alterado" (protótipo de exames) não é status: é derivado dos parâmetros.
public enum StatusExame
{
    Solicitado = 1, // "Aguardando" na interface
    Concluido = 2,
    Cancelado = 3
}

// Coluna "Status" da tabela de resultados do protótipo.
public enum SituacaoParametro
{
    Normal = 1,
    Baixo = 2,
    Alto = 3,
    Alterado = 4 // resultado qualitativo fora do esperado (ex.: "Positivo" em teste FIV/FeLV)
}
