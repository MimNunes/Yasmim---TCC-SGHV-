namespace VetCareApi.Settings;

public class JwtSettings
{
    public const string Secao = "JwtSettings";

    // Vem de User Secrets — nunca do appsettings.json versionado.
    public string SecretKey { get; set; } = string.Empty;
    public string Issuer { get; set; } = string.Empty;
    public string Audience { get; set; } = string.Empty;
    public int ExpirationMinutes { get; set; } = 60;
    public int RefreshExpirationDays { get; set; } = 7;
}
