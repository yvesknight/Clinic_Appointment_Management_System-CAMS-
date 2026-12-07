
using System.Security.Claims;
using System.Text;
using System.Threading.RateLimiting;

using ClinicAppointmentSystem.Data;
using ClinicAppointmentSystem.Services;

using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.RateLimiting;

using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;

var builder = WebApplication.CreateBuilder(args);

// Render (and similar PaaS hosts) assign a dynamic port via $PORT.
var port = Environment.GetEnvironmentVariable("PORT");

if (!string.IsNullOrWhiteSpace(port))
{
    builder.WebHost.UseUrls($"http://0.0.0.0:{port}");
}

// ============================================================
// 1. CONTROLLERS
// ============================================================

builder.Services.AddControllers();

// ============================================================
// 2. DATA PROTECTION
// ============================================================

var dataProtection = builder.Services
    .AddDataProtection()
    .SetApplicationName("MediQueue Clinic");

var dataProtectionKeysPath =
    builder.Configuration["DataProtection:KeysPath"];

if (!string.IsNullOrWhiteSpace(dataProtectionKeysPath))
{
    Directory.CreateDirectory(dataProtectionKeysPath);

    dataProtection.PersistKeysToFileSystem(
        new DirectoryInfo(dataProtectionKeysPath));
}

// ============================================================
// 3. RATE LIMITING
// ============================================================


builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode =
        StatusCodes.Status429TooManyRequests;

    // Login: 8 attempts per IP every 15 minutes.
    options.AddPolicy("login", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey:
                context.Connection.RemoteIpAddress?.ToString()
                ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 8,
                Window = TimeSpan.FromMinutes(15),
                QueueLimit = 0,
                AutoReplenishment = true
            }));

    // Password recovery: separate limit from login.
    options.AddPolicy("password-recovery", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey:
                context.Connection.RemoteIpAddress?.ToString()
                ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 4,
                Window = TimeSpan.FromMinutes(15),
                QueueLimit = 0,
                AutoReplenishment = true
            }));

    // Other authentication endpoints.
    options.AddPolicy("auth", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey:
                context.Connection.RemoteIpAddress?.ToString()
                ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 8,
                Window = TimeSpan.FromMinutes(15),
                QueueLimit = 0,
                AutoReplenishment = true
            }));
});


// ============================================================
// 4. CORS
// ============================================================

var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>() ?? [];

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
    {
        if (allowedOrigins.Length == 0)
        {
            throw new InvalidOperationException(
                "Cors:AllowedOrigins must contain at least one trusted frontend origin.");
        }

        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

// ============================================================
// 5. JWT CONFIGURATION
// ============================================================

var jwtKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException(
        "Jwt:Key must be configured using user secrets or an environment variable.");

if (Encoding.UTF8.GetByteCount(jwtKey) < 32)
{
    throw new InvalidOperationException(
        "Jwt:Key must contain at least 32 UTF-8 bytes.");
}

var jwtIssuer = builder.Configuration["Jwt:Issuer"]
    ?? throw new InvalidOperationException(
        "Jwt:Issuer is missing.");

var jwtAudience = builder.Configuration["Jwt:Audience"]
    ?? throw new InvalidOperationException(
        "Jwt:Audience is missing.");

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters =
            new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidateAudience = true,
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,

                ValidIssuer = jwtIssuer,
                ValidAudience = jwtAudience,

                IssuerSigningKey = new SymmetricSecurityKey(
                    Encoding.UTF8.GetBytes(jwtKey)),

                ClockSkew = TimeSpan.Zero,

                NameClaimType = ClaimTypes.Name,
                RoleClaimType = ClaimTypes.Role
            };

        options.Events = new JwtBearerEvents
        {
            OnTokenValidated = async context =>
            {
                var principal = context.Principal;

                var userIdValue = principal?
                    .FindFirstValue(ClaimTypes.NameIdentifier);

                var versionValue = principal?
                    .FindFirstValue(JwtService.AuthVersionClaim);

                if (!int.TryParse(userIdValue, out var userId) ||
                    !int.TryParse(versionValue, out var tokenVersion))
                {
                    context.Fail(
                        "The authentication token is invalid.");

                    return;
                }

                var userRepository = context.HttpContext
                    .RequestServices
                    .GetRequiredService<UserRepository>();

                var cancellationToken =
                    context.HttpContext.RequestAborted;

                // Validate the account's current authentication version.
                var currentVersion =
                    await userRepository.GetAuthVersionAsync(
                        userId,
                        cancellationToken);

                if (currentVersion is null ||
                    currentVersion.Value != tokenVersion)
                {
                    context.Fail(
                        "The authentication session is no longer valid.");

                    return;
                }

                // Enrollment tokens must only work before MFA is enabled.
                var tokenType = principal?
                    .FindFirstValue(JwtService.TokenTypeClaim);

                if (tokenType == JwtService.EnrollmentTokenType)
                {
                    var user = await userRepository.GetByIdAsync(
                        userId,
                        cancellationToken);

                    if (user is null || user.MfaEnabled)
                    {
                        context.Fail(
                            "MFA enrollment is no longer available for this account.");

                        return;
                    }
                }
            }
        };
    });

// ============================================================
// 6. AUTHORIZATION POLICIES
// ============================================================

builder.Services.AddAuthorization(options =>
{
    var authenticatedMfaPolicy =
        new AuthorizationPolicyBuilder()
            .RequireAuthenticatedUser()
            .RequireClaim(
                JwtService.MfaVerifiedClaim,
                "true")
            .Build();

    options.DefaultPolicy = authenticatedMfaPolicy;
    options.FallbackPolicy = authenticatedMfaPolicy;

    options.AddPolicy(
        "SuperAdminOnly",
        policy => policy
            .RequireRole("SuperAdmin")
            .RequireClaim(JwtService.MfaVerifiedClaim, "true"));

    options.AddPolicy(
        "AdminOnly",
        policy => policy
            .RequireRole("Admin")
            .RequireClaim(JwtService.MfaVerifiedClaim, "true"));

    options.AddPolicy(
        "DoctorOnly",
        policy => policy
            .RequireRole("Doctor")
            .RequireClaim(JwtService.MfaVerifiedClaim, "true"));

    options.AddPolicy(
        "PatientOnly",
        policy => policy
            .RequireRole("Patient")
            .RequireClaim(JwtService.MfaVerifiedClaim, "true"));

    options.AddPolicy(
        "MfaEnrollmentOnly",
        policy => policy
            .RequireAuthenticatedUser()
            .RequireClaim(
                JwtService.TokenTypeClaim,
                JwtService.EnrollmentTokenType));
});

// ============================================================
// 7. SWAGGER / OPENAPI
// ============================================================

builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "MediQueue Clinic API",
        Version = "v1",
        Description =
            "Clinic Appointment Management System API"
    });

    options.AddSecurityDefinition("Bearer",
        new OpenApiSecurityScheme
        {
            Name = "Authorization",
            Type = SecuritySchemeType.Http,
            Scheme = "bearer",
            BearerFormat = "JWT",
            In = ParameterLocation.Header,
            Description =
                "Enter your JWT access token."
        });

    options.AddSecurityRequirement(_ =>
        new OpenApiSecurityRequirement
        {
            {
                new OpenApiSecuritySchemeReference("Bearer"),
                new List<string>()
            }
        });
});

// ============================================================
// 8. REPOSITORIES
// ============================================================

builder.Services.AddScoped<UserRepository>();
builder.Services.AddScoped<AuthenticationRepository>();

builder.Services.AddScoped<IAuthenticationUserRepository>(
    services =>
        services.GetRequiredService<UserRepository>());

builder.Services.AddScoped<IAuthenticationDoctorRepository>(
    services =>
        services.GetRequiredService<DoctorRepository>());

builder.Services.AddScoped<IAuthenticationRepository>(
    services =>
        services.GetRequiredService<AuthenticationRepository>());

builder.Services.AddScoped<PatientRepository>();
builder.Services.AddScoped<DoctorRepository>();
builder.Services.AddScoped<SpecializationRepository>();
builder.Services.AddScoped<ConsultationServiceRepository>();
builder.Services.AddScoped<NotificationRepository>();
builder.Services.AddScoped<AppointmentRepository>();
builder.Services.AddScoped<PatientDashboardRepository>();
builder.Services.AddScoped<DoctorDashboardRepository>();
builder.Services.AddScoped<DoctorUnavailabilityRepository>();

// ============================================================
// 9. APPLICATION SERVICES
// ============================================================

builder.Services.AddScoped<JwtService>();
builder.Services.AddScoped<TotpService>();
builder.Services.AddScoped<MfaService>();
builder.Services.AddScoped<AuthenticationService>();

builder.Services.AddScoped<IEmailSender, SmtpEmailSender>();

builder.Services.AddScoped<FileUploadService>();

// ============================================================
// 10. HTTP CONTEXT
// ============================================================

builder.Services.AddHttpContextAccessor();

// Trust the reverse proxy's scheme/IP headers (Render, Railway, etc.
// terminate TLS at the edge and forward plain HTTP to the container).
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders =
        ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;

    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
});

// ============================================================
// 11. BUILD APPLICATION
// ============================================================

var app = builder.Build();

// ============================================================
// 12. HTTP PIPELINE
// ============================================================

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();

    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint(
            "/swagger/v1/swagger.json",
            "MediQueue Clinic API v1");

        options.RoutePrefix = "swagger";
    });
}

app.UseForwardedHeaders();

app.UseHttpsRedirection();

app.UseStaticFiles();

app.UseRouting();

app.UseCors("FrontendPolicy");

app.UseAuthentication();

app.UseRateLimiter();

app.UseAuthorization();

// ============================================================
// 13. MAP CONTROLLERS
// ============================================================

app.MapControllers();

app.Run();
