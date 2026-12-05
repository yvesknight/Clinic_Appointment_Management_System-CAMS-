# Project Execution Guide

Follow these steps in order to run the Clinic Appointment System successfully.

---

## Prerequisites

Ensure you have the following installed:

- **.NET 10 SDK** or later ([Download here](https://dotnet.microsoft.com/download))
- **SQL Server** (Express, Developer, or Enterprise Edition)
- **SQL Server Management Studio (SSMS)** (optional but recommended)
- **Node.js 18+** and **npm** ([Download here](https://nodejs.org/))
- A code editor (Visual Studio, VS Code, or Rider)

---

## Step 1: Verify Prerequisites

Open a terminal and verify installations:

```bash
# Check .NET version
dotnet --version

# Check Node.js version
node --version

# Check npm version
npm --version
```

Expected output:
- .NET: `10.x.x` or higher
- Node.js: `18.x.x` or higher
- npm: `9.x.x` or higher

---

## Step 2: Clone/Extract the Project

If you have the project as a ZIP file, extract it. If it's in a Git repository:

```bash
git clone <repository-url>
cd Final
```

Navigate to the project root directory:
```bash
cd "y:\YVES\Yves docs\AAUCA DOCS\Dotnet\Final"
```

---

## Step 3: Set Up the Database

### 3.1 Start SQL Server

Ensure your SQL Server instance is running. You can check this in:
- **Windows:** SQL Server Configuration Manager → SQL Server Services
- **Command Line:** 
  ```bash
  net start MSSQLSERVER
  ```

### 3.2 Connect to SQL Server

Open **SQL Server Management Studio (SSMS)** and connect to your SQL Server instance:
- **Server name:** `localhost` or `.\SQLEXPRESS` (depending on your installation)
- **Authentication:** Windows Authentication (or SQL Server Authentication if configured)

### 3.3 Run the Database Creation Script

1. In SSMS, click **File → Open → File**
2. Navigate to `Database/Db.sql`
3. Click **Execute** (or press `F5`)

This will:
- Create the `ClinicAppointmentDB` database
- Create all required tables
- Set up foreign keys and constraints

After the creation script finishes, execute `Database/Auth_Migrations.sql` against `ClinicAppointmentDB`. It adds MFA, challenge, recovery-code, password-reset, and authentication-version storage. The application does not run SQL migrations automatically.
No administrator accounts are seeded. Existing user rows are preserved by the auth migration. Public registration is limited to Patient and the existing approval-based Doctor workflow; Admin and SuperAdmin accounts require secure operator provisioning.

### 3.4 Verify Database Creation

Run this query in SSMS:

```sql
USE ClinicAppointmentDB;
GO

SELECT * FROM Users;
```

The new database starts without users. Create a test Patient account through the registration page, or provision administrative accounts through your controlled operator process.

---

## Step 4: Configure the Backend (API)

### 4.1 Navigate to API Project

```bash
cd ClinicAppointmentSystem
```

### 4.2 Update Connection String

Open `appsettings.json` and verify the connection string matches your SQL Server instance:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Data Source=localhost;Initial Catalog=ClinicAppointmentDB;Integrated Security=True;Encrypt=True;TrustServerCertificate=True"
  }
}
```

**If using SQL Server Express**, change `localhost` to `.\SQLEXPRESS` or `localhost\SQLEXPRESS`.

**If using SQL Server Authentication** (instead of Windows Auth), update to:
```json
"DefaultConnection": "Data Source=localhost;Initial Catalog=ClinicAppointmentDB;User Id=sa;Password=YourPassword;Encrypt=True;TrustServerCertificate=True"
```

### 4.2.1 Configure the JWT signing key

The API requires a private signing key of at least 32 UTF-8 bytes. Do not put it in source control. From the API project directory, create a local User Secrets store and set a random development key:

```powershell
dotnet user-secrets init
$jwtKey = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
dotnet user-secrets set "Jwt:Key" $jwtKey
```

For deployment, set `Jwt__Key` using the platform's secret manager. Configure `DataProtection__KeysPath` to a durable, access-restricted directory; protect the key ring at rest with deployment-managed encryption. Never share keys across untrusted applications.

Password-reset email uses the existing SMTP sender. Configure `Smtp__Host`, `Smtp__Port`, `Smtp__FromAddress`, `Smtp__EnableSsl`, and `Auth__PasswordResetUrl`. `Smtp__Username` and `Smtp__Password` must be set together when the server requires authentication. The reset URL must be HTTPS, except on loopback development. Without these values, the UI reports that reset delivery is unavailable.

### 4.3 Add Static File Support (Critical Fix)

Open `Program.cs` and ensure this line exists **before** `app.MapControllers()`:

```csharp
app.UseStaticFiles();
```

If it's missing, add it after `app.UseAuthorization();`:

```csharp
app.UseAuthentication();
app.UseAuthorization();

app.UseStaticFiles();  // ← Add this line

app.MapControllers();
```

### 4.4 Create Upload Directory

Ensure the uploads folder exists with a `.gitkeep` file:

```bash
# Windows (PowerShell)
New-Item -ItemType Directory -Force -Path "wwwroot\uploads\doctors"
New-Item -ItemType File -Force -Path "wwwroot\uploads\doctors\.gitkeep"
```

```bash
# Linux/macOS
mkdir -p wwwroot/uploads/doctors
touch wwwroot/uploads/doctors/.gitkeep
```

### 4.5 Restore Dependencies

```bash
dotnet restore
```

### 4.6 Build the Project

```bash
dotnet build
```

You should see: `Build succeeded. 0 Warning(s). 0 Error(s)`

### 4.7 Run the API

```bash
dotnet run
```

You should see output like:
```
info: Microsoft.Hosting.Lifetime[14]
      Now listening on: http://localhost:5223
info: Microsoft.Hosting.Lifetime[14]
      Now listening on: https://localhost:7075
```

**Keep this terminal window open** — the API must stay running.

### 4.8 Test the API

Open a browser and navigate to:
```
http://localhost:5223/swagger
```

You should see the Swagger UI with all API endpoints listed.

**Test Login:** use an account provisioned for your local environment. `POST /api/auth/login` returns an access token for users without MFA; users with MFA receive a short-lived challenge and must call `POST /api/auth/mfa/verify` with either a six-digit authenticator code or an unused recovery code before receiving a token.

---

## Step 5: Set Up the Frontend (React)

Open a **new terminal window** (keep the API running in the first one).

### 5.1 Navigate to Frontend Project

```bash
cd frontend
```

### 5.2 Install Dependencies

```bash
npm ci
```

This will install React, Vite, Axios, Bootstrap, and all other dependencies.

### 5.3 Verify Vite Configuration

Open `vite.config.js` and confirm the proxy is configured:

```javascript
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5223',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
```

This proxies all `/api/*` requests from the frontend to the backend.

### 5.4 Run the Frontend

```bash
npm run dev
```

### 5.5 Run authentication tests

From the repository root, use the test project. The tests use in-memory repositories and do not connect to SQL Server:

```powershell
dotnet test .\ClinicAppointmentSystem.Tests\ClinicAppointmentSystem.Tests.csproj
```

To build the API and frontend from the repository root:

```powershell
dotnet build .\ClinicAppointmentSystem\ClinicAppointmentSystem.csproj
npm --prefix .\frontend run build
```

You should see:
```
  VITE v8.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
```

---

## Step 6: Access the Application

### 6.1 Open the Application

Navigate to:
```
http://localhost:5173
```

You should see the **Login** page.

### 6.2 Sign in

Use an account provisioned for your local environment. A Patient account can be created through public registration. Admin and SuperAdmin accounts are not seeded and must be provisioned by a trusted operator.

---

## Step 7: Verify Authentication and Security

1. Register a local Patient account using a unique email and a password of at least 12 characters.
2. Sign in and verify the Patient dashboard opens. Directly visiting another role's dashboard should be denied by frontend routing; API authorization remains authoritative.
3. Open **Security**, begin authenticator enrollment, scan the QR code or enter the manual key, then confirm with the current six-digit authenticator code.
4. Save the recovery codes securely. Sign out and sign in again using a current TOTP code. Sign out and use one recovery code; confirm that reusing that code fails.
5. Test password change from **Security** with the current password and confirm the session ends after success.
6. To test password reset, configure SMTP first, request a reset, and use the emailed single-use link before its 30-minute expiry. Without SMTP configuration, reset delivery is unavailable and the API reports that explicitly.
7. Test Doctor signup with your own test details and valid files; approval still requires separately provisioned Admin and SuperAdmin accounts.

Automated service tests do not require a live SQL database. To validate actual SQL integration, use an isolated test database after manually applying the documented migrations.

---

## Step 8: Troubleshooting

### API Won't Start

**Error: "Login failed for user"**
- Fix: Update the connection string in `appsettings.json` with correct credentials

**Error: "Cannot find database ClinicAppointmentDB"**
- Fix: Re-run `Database/Db.sql` in SSMS

**Port 5223 is already in use**
- Fix: Kill the process using that port or change the port in `Properties/launchSettings.json`

### Frontend Won't Start

**Error: "Cannot find module"**
- Fix: Delete `node_modules` and run `npm install` again

**Port 5173 is already in use**
- Fix: Kill the process or change the port in `vite.config.js` and update CORS in `appsettings.json`

### Login Fails

**Error: "Invalid email or password"**
- Verify you're using the correct credentials (case-sensitive)
- Check the `Users` table in the database to confirm accounts exist

**Error: "Network Error"**
- Ensure the API is running on `http://localhost:5223`
- Check the browser console for CORS errors
- Verify CORS origins in `appsettings.json` include `http://localhost:5173`

### Doctor Registration Fails

**Error: "A profile picture is required"**
- Ensure you've uploaded both a profile picture AND a certificate file

**Uploaded images don't display**
- Verify `app.UseStaticFiles();` is in `Program.cs`
- Check `wwwroot/uploads/doctors/` folder exists
- Restart the API after adding `UseStaticFiles()`

### Appointment Booking Fails

**Error: "Cannot book appointment"**
- Create at least one **Consultation Service** as Admin first
- Ensure the doctor has set their weekly schedule
- Pick a time within the doctor's schedule hours

---

## Step 9: Stopping the Application

### Stop the Frontend
In the terminal running the frontend, press `Ctrl + C`

### Stop the API
In the terminal running the API, press `Ctrl + C`

---

## Step 10: Running Again Later

When you want to run the project again:

1. **Start SQL Server** (if not already running)
2. **Start the API:**
   ```bash
   cd ClinicAppointmentSystem
   dotnet run
   ```
3. **Start the Frontend** (in a new terminal):
   ```bash
   cd frontend
   npm run dev
   ```
4. Navigate to `http://localhost:5173`

The database persists, so all users and data will still be there.

---

## Quick Reference

| Component | URL | Notes |
|-----------|-----|-------|
| **Frontend** | `http://localhost:5173` | Vite development server |
| **API** | `http://localhost:5223` | HTTP launch profile |
| **API (HTTPS)** | `https://localhost:7075` | HTTPS launch profile |
| **Swagger** | `http://localhost:5223/swagger` | Development only |
| **Database** | SSMS | `ClinicAppointmentDB` |

---

## Notes

- Always start the **API first**, then the **frontend**
- Both must be running simultaneously for the application to work
- The database only needs to be created once (unless you want to reset it)
- Uploaded files are stored in `ClinicAppointmentSystem/wwwroot/uploads/doctors/`
- JWT tokens expire after 60 minutes (configurable in `appsettings.json`)
- No default admin credentials or user accounts are seeded.
- Run `dotnet test .\ClinicAppointmentSystem.Tests\ClinicAppointmentSystem.Tests.csproj` from the repository root to execute auth tests.
- Configure SMTP before testing password reset; configure `DataProtection__KeysPath` with durable protected storage for deployments.

---

**You're all set!** If you encounter issues not covered here, check the main `README.md` or review the error messages in the browser console and API terminal.
