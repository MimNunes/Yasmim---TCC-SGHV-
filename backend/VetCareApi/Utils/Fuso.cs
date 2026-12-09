namespace VetCareApi.Utils;

// O banco guarda UTC; regras que falam de "hoje" ou mostram horários ao usuário usam o horário de Brasília.
public static class Fuso
{
    public static readonly TimeZoneInfo Brasilia = TimeZoneInfo.FindSystemTimeZoneById("America/Sao_Paulo");

    public static DateTime ParaBrasilia(DateTime utc) =>
        TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), Brasilia);

    // Data/hora recebida da API: com "Z" ou offset vira UTC; sem fuso, é tratada como horário de Brasília.
    public static DateTime ParaUtc(DateTime valor) => valor.Kind switch
    {
        DateTimeKind.Utc => valor,
        DateTimeKind.Local => valor.ToUniversalTime(),
        _ => TimeZoneInfo.ConvertTimeToUtc(valor, Brasilia)
    };

    // Intervalo [00:00, 24:00) do dia corrente em Brasília, expresso em UTC.
    public static (DateTime Inicio, DateTime Fim) DiaEmUtc(DateTime agoraUtc)
    {
        var dia = ParaBrasilia(agoraUtc).Date;
        return (TimeZoneInfo.ConvertTimeToUtc(dia, Brasilia), TimeZoneInfo.ConvertTimeToUtc(dia.AddDays(1), Brasilia));
    }

    public static string Hora(DateTime utc) => ParaBrasilia(utc).ToString("HH:mm");
}
