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
- Insert two admin accounts

### 3.4 Verify Database Creation

Run this query in SSMS:

```sql
USE ClinicAppointmentDB;
GO

SELECT * FROM Users;
```

You should see 2 rows:
- `AdminCams@gmail.com` (Admin)
- `SuperAdmin@gmail.com` (SuperAdmin)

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
      Now listening on: http://localhost:5266
info: Microsoft.Hosting.Lifetime[14]
      Now listening on: https://localhost:7004
```

**Keep this terminal window open** — the API must stay running.

### 4.8 Test the API

Open a browser and navigate to:
```
http://localhost:5266/swagger
```

You should see the Swagger UI with all API endpoints listed.

**Test Login:**
1. Expand `POST /api/auth/login`
2. Click **Try it out**
3. Enter:
   ```json
   {
     "email": "AdminCams@gmail.com",
     "password": "Admin@123"
   }
   ```
4. Click **Execute**
5. You should get a `200 OK` response with an `accessToken`

---

## Step 5: Set Up the Frontend (React)

Open a **new terminal window** (keep the API running in the first one).

### 5.1 Navigate to Frontend Project

```bash
cd frontend
```

### 5.2 Install Dependencies

```bash
npm install
```

This will install React, Vite, Axios, Bootstrap, and all other dependencies.

**If you see warnings about `axios` version**, it's safe to ignore them (the package.json has a minor version typo but npm will resolve it correctly).

### 5.3 Verify Vite Configuration

Open `vite.config.js` and confirm the proxy is configured:

```javascript
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5266',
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

### 6.2 Test Login as Admin

1. Enter:
   - **Email:** `AdminCams@gmail.com`
   - **Password:** `Admin@123`
2. Click **Login**
3. You should be redirected to the **Admin Dashboard**

### 6.3 Test Login as SuperAdmin

1. Log out (click the **Logout** button in the sidebar)
2. Log in with:
   - **Email:** `SuperAdmin@gmail.com`
   - **Password:** `SuperAdmin@123`
3. You should be redirected to the **SuperAdmin** page (Approve Doctors)

---

## Step 7: Test the Full Workflow

Follow this sequence to verify everything works:

### 7.1 Register a Patient

1. Log out if logged in
2. Click **Register** on the login page
3. Select **Patient** as the role
4. Fill in the form:
   - Full Name: `John Doe`
   - Email: `john@example.com`
   - Password: `Patient@123`
   - Confirm Password: `Patient@123`
5. Click **Register**
6. You should see: "Registration successful. You can now log in."
7. Log in with `john@example.com` / `Patient@123`
8. Verify the **Patient Dashboard** loads

### 7.2 Register a Doctor

1. Log out
2. Click **Register**
3. Select **Doctor** as the role
4. Fill in the form:
   - Full Name: `Dr. Sarah Smith`
   - Email: `sarah@example.com`
   - Password: `Doctor@123`
   - Confirm Password: `Doctor@123`
   - Bio: `Experienced cardiologist with 10 years of practice.`
   - **Profile Picture:** Upload any `.jpg` or `.png` image
   - **Certificate:** Upload any `.jpg`, `.png`, or `.pdf` file
5. Click **Register**
6. You should see: "Registration request submitted. You will be notified once approved."

### 7.3 Admin Sends Doctor for Approval

1. Log in as Admin (`AdminCams@gmail.com` / `Admin@123`)
2. Navigate to **Doctors** in the sidebar
3. Find `Dr. Sarah Smith` in the list
4. Click **Send for Approval**
5. Status should change to "Sent to SuperAdmin"

### 7.4 SuperAdmin Approves Doctor

1. Log out and log in as SuperAdmin (`SuperAdmin@gmail.com` / `SuperAdmin@123`)
2. You should see `Dr. Sarah Smith` in the pending list
3. Click **Approve**
4. The doctor should disappear from the list (now approved)

### 7.5 Doctor Sets Schedule

1. Log out and log in as the doctor (`sarah@example.com` / `Doctor@123`)
2. Navigate to **My Schedule** in the sidebar
3. Add schedule rows:
   - **Monday:** 09:00 - 17:00
   - **Tuesday:** 09:00 - 17:00
   - **Wednesday:** 09:00 - 17:00
4. Click **Save Schedule**
5. Reload the page and verify the schedule persists

### 7.6 Patient Books Appointment

1. Log out and log in as the patient (`john@example.com` / `Patient@123`)
2. Navigate to **Find Doctors**
3. Click **Book Appointment** next to `Dr. Sarah Smith`
4. Select:
   - **Service:** (you need to create one first as Admin — see Step 7.7)
   - **Date:** Tomorrow's date
   - **Time:** 10:00 - 11:00
5. Click **Book Appointment**
6. You should see: "Appointment booked successfully."
7. Navigate to **Appointments** to see your booking

### 7.7 Admin Creates Consultation Service (Required for Booking)

Before patients can book, you need at least one consultation service:

1. Log in as Admin
2. Navigate to **Services** (Consultation Services)
3. Click **Add Service** (or similar button)
4. Fill in:
   - **Name:** `General Consultation`
   - **Description:** `Standard consultation session`
   - **Duration:** `30` minutes
   - **Price:** `50.00`
5. Click **Save**

Now patients can select this service when booking.

### 7.8 Doctor Completes Appointment

1. Log in as the doctor (`sarah@example.com` / `Doctor@123`)
2. Navigate to **Appointments**
3. Find the appointment with `John Doe`
4. Click on it to view details
5. Click **Complete** (or change status to Completed)
6. Status should update to "Completed"

### 7.9 Patient Views History

1. Log in as the patient (`john@example.com` / `Patient@123`)
2. Navigate to **History** in the sidebar
3. You should see the completed appointment

---

## Step 8: Troubleshooting

### API Won't Start

**Error: "Login failed for user"**
- Fix: Update the connection string in `appsettings.json` with correct credentials

**Error: "Cannot find database ClinicAppointmentDB"**
- Fix: Re-run `Database/Db.sql` in SSMS

**Port 5266 is already in use**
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
- Ensure the API is running on `http://localhost:5266`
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

| Component | URL | Credentials |
|-----------|-----|-------------|
| **Frontend** | `http://localhost:5173` | See below |
| **API** | `http://localhost:5266` | N/A |
| **Swagger** | `http://localhost:5266/swagger` | N/A |
| **Admin** | Login page | `AdminCams@gmail.com` / `Admin@123` |
| **SuperAdmin** | Login page | `SuperAdmin@gmail.com` / `SuperAdmin@123` |
| **Database** | SSMS | `ClinicAppointmentDB` |

---

## Notes

- Always start the **API first**, then the **frontend**
- Both must be running simultaneously for the application to work
- The database only needs to be created once (unless you want to reset it)
- Uploaded files are stored in `ClinicAppointmentSystem/wwwroot/uploads/doctors/`
- JWT tokens expire after 60 minutes (configurable in `appsettings.json`)

---

**You're all set!** If you encounter issues not covered here, check the main `README.md` or review the error messages in the browser console and API terminal.
