# Configura os User Secrets da API (chave JWT aleatória e administrador de desenvolvimento).
# Os valores ficam só no perfil do Windows; nada é gravado no repositório.
# Uso (PowerShell): powershell -ExecutionPolicy Bypass -File .\configurar-segredos.ps1
$projeto = Join-Path $PSScriptRoot "VetCareApi"

$bytes = New-Object byte[] 48
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
dotnet user-secrets set "JwtSettings:SecretKey" ([Convert]::ToBase64String($bytes)) --project $projeto | Out-Null
"Chave JWT gravada."

$email = Read-Host "E-mail do administrador [admin@vetcare.dev]"
if (-not $email) { $email = "admin@vetcare.dev" }
$nome = Read-Host "Nome do administrador [Administrador VetCare]"
if (-not $nome) { $nome = "Administrador VetCare" }

do {
    $cpf = (Read-Host "CPF do administrador (só dígitos)") -replace '\D', ''
    if ($cpf.Length -ne 11) { "O CPF precisa ter 11 dígitos." }
} while ($cpf.Length -ne 11)

do {
    $s1 = Read-Host "Senha do administrador (8+ caracteres, maiúscula, minúscula e dígito)" -AsSecureString
    $s2 = Read-Host "Repita a senha" -AsSecureString
    $p1 = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s1))
    $p2 = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s2))
    $forte = $p1.Length -ge 8 -and $p1 -cmatch '[A-Z]' -and $p1 -cmatch '[a-z]' -and $p1 -match '\d'
    if ($p1 -ne $p2) { "As senhas não conferem." } elseif (-not $forte) { "Senha fraca: use 8+ caracteres com maiúscula, minúscula e dígito." }
} while ($p1 -ne $p2 -or -not $forte)

dotnet user-secrets set "SeedAdmin:Email" $email --project $projeto | Out-Null
dotnet user-secrets set "SeedAdmin:Nome" $nome --project $projeto | Out-Null
dotnet user-secrets set "SeedAdmin:Cpf" $cpf --project $projeto | Out-Null
dotnet user-secrets set "SeedAdmin:Senha" $p1 --project $projeto | Out-Null
$p1 = $null; $p2 = $null
"Administrador de desenvolvimento gravado. Chaves configuradas:"
dotnet user-secrets list --project $projeto | ForEach-Object { "  " + ($_ -split ' = ')[0] }
