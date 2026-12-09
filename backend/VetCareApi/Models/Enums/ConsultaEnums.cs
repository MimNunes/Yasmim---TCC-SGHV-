namespace VetCareApi.Models.Enums;

public enum TipoConsulta
{
    Consulta = 1,
    Retorno = 2, // RN22: agendado também a partir do encerramento do atendimento (com o prontuário)
    Vacinacao = 3,
    Cirurgia = 4,
    Emergencia = 5
}

public enum StatusConsulta
{
    Agendada = 1,
    Confirmada = 2,
    Realizada = 3, // definido pelo prontuário (RF04)
    Cancelada = 4,
    Faltou = 5
}
