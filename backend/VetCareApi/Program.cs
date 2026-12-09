using System.Text;
using System.Text.Json.Serialization;
using FluentValidation;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using VetCareApi.Context;
using VetCareApi.Exceptions;
using VetCareApi.Models;
using VetCareApi.OpenApi;
using VetCareApi.Repositories;
using VetCareApi.Services;
using VetCareApi.Settings;
using VetCareApi.Validators;

var builder = WebApplication.CreateBuilder(args);

// ---------- Banco de dados (EF Core + SQL Server) ----------
builder.Services.AddDbContext<VetCareContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

// ---------- Identity (somente JWT — sem cookie scheme: AddDefaultIdentity quebraria o JWT) ----------
builder.Services
    .AddIdentityCore<Usuario>(options =>
    {
        options.User.RequireUniqueEmail = true;

        options.Password.RequiredLength = 8;
        options.Password.RequireDigit = true;
        options.Password.RequireLowercase = true;
        options.Password.RequireUppercase = true;
        options.Password.RequireNonAlphanumeric = false;

        options.Lockout.MaxFailedAccessAttempts = 5;
        options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
    })
    .AddRoles<IdentityRole<int>>()
    .AddErrorDescriber<IdentityMensagensPtBr>()
    .AddEntityFrameworkStores<VetCareContext>()
    .AddSignInManager();

// ---------- Autenticação JWT ----------
var jwtSection = builder.Configuration.GetSection(JwtSettings.Secao);
builder.Services.Configure<JwtSettings>(jwtSection);
var jwt = jwtSection.Get<JwtSettings>() ?? new JwtSettings();
if (jwt.SecretKey.Length < 32)
    throw new InvalidOperationException(
        "JwtSettings:SecretKey ausente ou curta (mínimo 32 caracteres). Configure com 'dotnet user-secrets'.");

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        // Mantém os nomes curtos das claims (sub, role, name) em vez dos URIs longos do .NET.
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwt.Issuer,
            ValidateAudience = true,
            ValidAudience = jwt.Audience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.SecretKey)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(30),
            NameClaimType = JwtRegisteredClaimNames.Name,
            RoleClaimType = "role"
        };
        options.Events = new JwtBearerEvents
        {
            // RN19: um usuário inativado perde o acesso imediatamente, sem esperar o token expirar.
            OnTokenValidated = async context =>
            {
                var id = context.Principal?.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
                var db = context.HttpContext.RequestServices.GetRequiredService<VetCareContext>();
                var ativo = int.TryParse(id, out var usuarioId)
                            && await db.Users.AnyAsync(u => u.Id == usuarioId && u.Ativo);
                if (!ativo) context.Fail("Usuário inativo.");
            }
        };
    });

// ---------- Autorização (RN18) ----------
// Política padrão: todo endpoint exige autenticação, salvo [AllowAnonymous] explícito.
builder.Services.AddAuthorizationBuilder()
    .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());

// ---------- CORS (somente desenvolvimento) ----------
const string CorsFrontend = "Frontend";
builder.Services.AddCors(options => options.AddPolicy(CorsFrontend, policy =>
    policy.WithOrigins("http://localhost:5173").AllowAnyHeader().AllowAnyMethod()));

// ---------- Erros (ProblemDetails + handler global) ----------
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

// ---------- Controllers + validação (FluentValidation) ----------
builder.Services
    .AddControllers(options => options.Filters.Add<ValidacaoFilter>())
    // Enums trafegam como texto ("Macho", "Femea"), legível no front-end e no Swagger.
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddValidatorsFromAssemblyContaining<Program>();

// ---------- OpenAPI / Swagger UI ----------
builder.Services.AddOpenApi(options => options.AddDocumentTransformer<BearerSecuritySchemeTransformer>());

// ---------- Serviços da aplicação ----------
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddScoped<IJwtTokenService, JwtTokenService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<ITutorService, TutorService>();
builder.Services.AddScoped<IAnimalService, AnimalService>();
builder.Services.AddScoped<IFuncionarioService, FuncionarioService>();
builder.Services.AddScoped<IPainelService, PainelService>();
builder.Services.AddScoped<IConsultaService, ConsultaService>();
builder.Services.AddScoped<IProntuarioService, ProntuarioService>();
builder.Services.AddScoped<IExameService, ExameService>();
builder.Services.AddScoped<IEstoqueService, EstoqueService>();
builder.Services.AddScoped<IReceituarioService, ReceituarioService>();
builder.Services.AddScoped<IVacinacaoService, VacinacaoService>();
builder.Services.AddScoped<IInternacaoService, InternacaoService>();
builder.Services.AddScoped<IFinanceiroService, FinanceiroService>();
builder.Services.AddScoped<IAreaTutorService, AreaTutorService>();
builder.Services.AddScoped<IDadosPessoaisService, DadosPessoaisService>();

// ---------- Arquivos de exames (RF15) — fora do wwwroot ----------
builder.Services.Configure<ArmazenamentoSettings>(builder.Configuration.GetSection(ArmazenamentoSettings.Secao));
builder.Services.AddSingleton<IArmazenamentoArquivos, ArmazenamentoLocal>();

// ---------- Repositórios ----------
builder.Services.AddScoped<IRefreshTokenRepository, RefreshTokenRepository>();
builder.Services.AddScoped<ITutorRepository, TutorRepository>();
builder.Services.AddScoped<IAnimalRepository, AnimalRepository>();
builder.Services.AddScoped<IFuncionarioRepository, FuncionarioRepository>();
builder.Services.AddScoped<IConsultaRepository, ConsultaRepository>();
builder.Services.AddScoped<IProntuarioRepository, ProntuarioRepository>();
builder.Services.AddScoped<IExameRepository, ExameRepository>();
builder.Services.AddScoped<IEstoqueRepository, EstoqueRepository>();
builder.Services.AddScoped<IReceituarioRepository, ReceituarioRepository>();
builder.Services.AddScoped<IVacinacaoRepository, VacinacaoRepository>();
builder.Services.AddScoped<IInternacaoRepository, InternacaoRepository>();
builder.Services.AddScoped<IFinanceiroRepository, FinanceiroRepository>();
builder.Services.AddScoped<IAreaTutorRepository, AreaTutorRepository>();
builder.Services.AddScoped<IDadosPessoaisRepository, DadosPessoaisRepository>();

var app = builder.Build();

// ---------- Pipeline HTTP ----------
app.UseExceptionHandler();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi().AllowAnonymous();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/openapi/v1.json", "VetCare API v1");
        options.RoutePrefix = "swagger";
    });
    app.UseCors(CorsFrontend);
}
else
{
    app.UseHsts();
}

app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

// ---------- Dados iniciais (perfis; administrador só em desenvolvimento) ----------
await DbSeeder.SeedAsync(app.Services);

app.Run();
