using System.Text;
using ClinicAppointmentSystem.Data;
using ClinicAppointmentSystem.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;

var builder = WebApplication.CreateBuilder(args);

// ─── Controllers ────────────────────────────────────────────────────────────
builder.Services.AddControllers();

// ─── CORS ───────────────────────────────────────────────────────────────────
var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>() ?? [];

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
    {
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

// ─── JWT Authentication ──────────────────────────────────────────────────────
var jwtKey    = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("Jwt:Key is missing from appsettings.");
var jwtIssuer = builder.Configuration["Jwt:Issuer"]
    ?? throw new InvalidOperationException("Jwt:Issuer is missing from appsettings.");
var jwtAudience = builder.Configuration["Jwt:Audience"]
    ?? throw new InvalidOperationException("Jwt:Audience is missing from appsettings.");

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer           = true,
            ValidateAudience         = true,
            ValidateLifetime         = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer              = jwtIssuer,
            ValidAudience            = jwtAudience,
            IssuerSigningKey         = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ClockSkew                = TimeSpan.Zero   // tokens expire exactly on time
        };
    });

// ─── Authorization Policies ──────────────────────────────────────────────────
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("SuperAdminOnly", policy => policy.RequireRole("SuperAdmin"));
    options.AddPolicy("AdminOnly",      policy => policy.RequireRole("Admin"));
    options.AddPolicy("DoctorOnly",     policy => policy.RequireRole("Doctor"));
    options.AddPolicy("PatientOnly",    policy => policy.RequireRole("Patient"));
});

// ─── Swagger / OpenAPI ───────────────────────────────────────────────────────
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title       = "Clinic Appointment System API",
        Version     = "v1",
        Description = "ASP.NET Core Web API for the Clinic Appointment System"
    });

    // Allow JWT tokens to be tested directly in the Swagger UI
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name         = "Authorization",
        Type         = SecuritySchemeType.Http,
        Scheme       = "bearer",
        BearerFormat = "JWT",
        In           = ParameterLocation.Header,
        Description  = "Enter your JWT token. Example: Bearer <token>"
    });

    // Microsoft.OpenApi 2.x uses OpenApiSecuritySchemeReference instead of OpenApiReference.
    // Swashbuckle 10 changed AddSecurityRequirement to take a Func<OpenApiDocument, ...>.
    options.AddSecurityRequirement(_ => new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecuritySchemeReference("Bearer"),
            new List<string>()
        }
    });
});

// ─── Repositories (Data layer) ───────────────────────────────────────────────
builder.Services.AddScoped<UserRepository>();
builder.Services.AddScoped<PatientRepository>();
builder.Services.AddScoped<DoctorRepository>();
builder.Services.AddScoped<SpecializationRepository>();
builder.Services.AddScoped<ConsultationServiceRepository>();
builder.Services.AddScoped<NotificationRepository>();
builder.Services.AddScoped<AppointmentRepository>();
builder.Services.AddScoped<PatientDashboardRepository>();
builder.Services.AddScoped<DoctorDashboardRepository>();
builder.Services.AddScoped<DoctorUnavailabilityRepository>();

// ─── Services (Business logic layer) ────────────────────────────────────────
builder.Services.AddScoped<JwtService>();
builder.Services.AddScoped<FileUploadService>();

// ─── HttpContextAccessor (used by services that need the current user) ───────
builder.Services.AddHttpContextAccessor();

// ─── Build ───────────────────────────────────────────────────────────────────
var app = builder.Build();

// ─── Middleware Pipeline ─────────────────────────────────────────────────────
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/swagger/v1/swagger.json", "Clinic Appointment System API v1");
        options.RoutePrefix = "swagger";   // available at /swagger
    });
}

app.UseHttpsRedirection();

app.UseCors("FrontendPolicy");

app.UseAuthentication();
app.UseAuthorization();

app.UseStaticFiles();

app.MapControllers();

app.Run();
