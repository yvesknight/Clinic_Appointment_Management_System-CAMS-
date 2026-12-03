# Clinic Appointment System

A comprehensive web-based appointment management system for medical clinics, enabling patients to book appointments online and doctors to manage their schedules and patient consultations.

## Project Overview

The Clinic Appointment System is a full-stack application that streamlines the appointment booking process between patients and doctors. It features role-based access control for Patients, Doctors, Admins, and SuperAdmins, with real-time schedule management, appointment tracking, and administrative oversight.

## Key Features

### Patient Portal
- Register and create patient profiles
- Search and filter available doctors by specialization
- Book appointments with real-time availability checking
- View appointment history and upcoming appointments
- Reschedule or cancel appointments
- Manage personal profile information

### Doctor Portal
- Register with professional credentials and certificates
- Set weekly availability schedules
- Manage unavailability periods (vacations, time off)
- View and manage appointments (confirm, complete, cancel)
- Update appointment statuses
- Maintain professional profile with qualifications

### Admin Dashboard
- Oversee all patients and doctors
- Review doctor registration requests
- Forward doctor approvals to SuperAdmin
- Manage specializations and consultation services
- Generate appointment reports with date range filters
- Monitor system statistics and activity

### SuperAdmin
- Approve or reject pending doctor registrations
- System-wide oversight and control

### Core Features
- JWT-based authentication and authorization
- File upload for doctor profile pictures and certificates
- Conflict detection for appointment scheduling
- Real-time appointment status tracking
- Comprehensive notification system
- Responsive UI with Bootstrap 5

## Technology Stack

### Backend
- **Framework:** ASP.NET Core 10.0 Web API
- **Language:** C# with .NET 10
- **Database:** Microsoft SQL Server
- **ORM/Data Access:** Dapper (micro-ORM)
- **Authentication:** JWT (JSON Web Tokens)
- **Password Hashing:** BCrypt.Net-Next
- **API Documentation:** Swagger/OpenAPI (Swashbuckle)

### Frontend
- **Framework:** React 19
- **Build Tool:** Vite
- **HTTP Client:** Axios
- **Routing:** React Router DOM v7
- **Styling:** Bootstrap 5 + Bootstrap Icons
- **Language:** JavaScript (JSX)

### Database
- **DBMS:** SQL Server
- **Connection:** ADO.NET with Microsoft.Data.SqlClient

## Installation and Setup

### Prerequisites
- **.NET 10 SDK** or later
- **SQL Server** (Express, Developer, or Enterprise)
- **Node.js 18+** and npm
- **SQL Server Management Studio** (optional, for database management)

### 1. Clone the Repository
```bash
git clone <repository-url>
cd Final
```

### 2. Database Setup

**Step 1:** Open SQL Server Management Studio and connect to your SQL Server instance.

**Step 2:** Run the database creation script:
```sql
-- Execute the script in Database/Db.sql
```
This creates the `ClinicAppointmentDB` database with all required tables and seed data.

**Default Admin Accounts:**
- **Admin:** `AdminCams@gmail.com` / `Admin@123`
- **SuperAdmin:** `SuperAdmin@gmail.com` / `SuperAdmin@123`

### 3. Backend (API) Setup

**Step 1:** Navigate to the API project:
```bash
cd ClinicAppointmentSystem
```

**Step 2:** Update the connection string in `appsettings.json` if needed:
```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Data Source=localhost;Initial Catalog=ClinicAppointmentDB;Integrated Security=True;Encrypt=True;TrustServerCertificate=True"
  }
}
```
Replace `localhost` with your SQL Server instance name if different.

**Step 3:** Restore dependencies and run the API:
```bash
dotnet restore
dotnet run
```

The API will start at:
- HTTP: `http://localhost:5266`
- HTTPS: `https://localhost:7004`

**Swagger UI:** Navigate to `http://localhost:5266/swagger` to explore and test API endpoints.

### 4. Frontend Setup

**Step 1:** Navigate to the frontend project:
```bash
cd frontend
```

**Step 2:** Install dependencies:
```bash
npm install
```

**Step 3:** Start the development server:
```bash
npm run dev
```

The frontend will start at `http://localhost:5173`.

### 5. Critical Configuration

**Add Static File Support:** Ensure the following line exists in `ClinicAppointmentSystem/Program.cs` before `app.MapControllers()`:
```csharp
app.UseStaticFiles();
```

This enables serving uploaded doctor profile pictures and certificates.

## How to Use

### Accessing the System

1. **Frontend Application:** Open your browser and navigate to `http://localhost:5173`
2. **API Documentation:** Navigate to `http://localhost:5266/swagger` for interactive API testing

### User Workflows

#### As a Patient:
1. Register at `/register` with role "Patient"
2. Log in at `/login`
3. Navigate to "Find Doctors" to search by name or specialization
4. Click "Book Appointment" on a doctor's card
5. Select a consultation service, date, and time
6. View your appointments under "Appointments"
7. Reschedule or cancel appointments as needed
8. Check completed appointments in "History"

#### As a Doctor:
1. Register at `/register` with role "Doctor" (upload profile picture and certificate)
2. Wait for Admin to forward your application
3. Wait for SuperAdmin approval
4. Log in after approval
5. Set your weekly schedule under "My Schedule"
6. Add unavailability periods for vacations
7. View and manage appointments under "Appointments"
8. Mark appointments as Completed, Cancelled, or No Show

#### As an Admin:
1. Log in with `AdminCams@gmail.com` / `Admin@123`
2. View dashboard statistics
3. Navigate to "Doctors" to see pending registrations
4. Click "Send for Approval" to forward doctor applications to SuperAdmin
5. Manage patients, specializations, and consultation services
6. Generate reports with custom date ranges

#### As a SuperAdmin:
1. Log in with `SuperAdmin@gmail.com` / `SuperAdmin@123`
2. Navigate to "Approve Doctors"
3. Review pending doctor applications
4. Click "Approve" to activate doctor accounts

### API Usage (via Swagger or HTTP Client)

**Authentication:**
1. Call `POST /api/auth/login` with email and password
2. Copy the returned `accessToken`
3. In Swagger, click "Authorize" and enter `Bearer <token>`
4. All subsequent requests will include the JWT

**Example Endpoints:**
- `GET /api/patient/doctors` - List all active doctors
- `POST /api/patient/appointments` - Book an appointment
- `GET /api/doctor/dashboard` - Doctor's daily overview
- `PUT /api/doctor/appointments/{id}/status` - Update appointment status
- `GET /api/admin/reports` - Generate appointment reports

## Project Structure

```
Final/
├── ClinicAppointmentSystem/          # Backend API (.NET)
│   ├── Controllers/                   # API endpoint controllers
│   │   ├── AuthController.cs          # Login, register, logout
│   │   ├── PatientController.cs       # Patient-specific endpoints
│   │   ├── DoctorController.cs        # Doctor-specific endpoints
│   │   ├── AdminController.cs         # Admin management
│   │   └── SuperAdminController.cs    # Doctor approval
│   ├── Data/                          # Repository layer (data access)
│   │   ├── UserRepository.cs          # User CRUD operations
│   │   ├── PatientRepository.cs       # Patient data
│   │   ├── DoctorRepository.cs        # Doctor data
│   │   ├── AppointmentRepository.cs   # Appointment operations
│   │   └── ...
│   ├── DTOs/                          # Data transfer objects (request/response)
│   ├── Models/                        # Domain models
│   ├── Services/                      # Business logic
│   │   ├── JwtService.cs              # Token generation
│   │   ├── FileUploadService.cs       # File handling
│   │   └── PasswordHasher.cs          # BCrypt hashing
│   ├── Helpers/                       # Utility extensions
│   ├── wwwroot/uploads/doctors/       # Uploaded files storage
│   ├── Program.cs                     # API entry point
│   └── appsettings.json               # Configuration (DB, JWT, CORS)
│
├── frontend/                          # React SPA
│   ├── src/
│   │   ├── components/shared/         # Reusable UI components
│   │   │   ├── Sidebar.jsx            # Navigation sidebar
│   │   │   ├── DashboardLayout.jsx    # Layout wrapper
│   │   │   ├── ProtectedRoute.jsx     # Route authorization
│   │   │   └── ...
│   │   ├── pages/                     # Page components
│   │   │   ├── auth/                  # Login and Register
│   │   │   ├── patient/               # Patient portal pages
│   │   │   ├── doctor/                # Doctor portal pages
│   │   │   ├── admin/                 # Admin dashboard pages
│   │   │   └── superadmin/            # SuperAdmin pages
│   │   ├── services/                  # API client services
│   │   │   ├── api.js                 # Axios instance with interceptors
│   │   │   ├── authService.js         # Auth API calls
│   │   │   ├── patientService.js      # Patient API calls
│   │   │   ├── doctorService.js       # Doctor API calls
│   │   │   └── adminService.js        # Admin API calls
│   │   ├── context/                   # React context providers
│   │   │   └── AuthContext.jsx        # Authentication state
│   │   ├── App.jsx                    # Route definitions
│   │   └── main.jsx                   # React entry point
│   ├── vite.config.js                 # Vite configuration (proxy)
│   └── package.json                   # Frontend dependencies
│
└── Database/
    ├── Db.sql                         # Full schema creation script
    ├── Db_Migrations.sql              # Schema updates (if any)
    └── script.sql                     # Additional database scripts
```

### Key Files and Folders

**Backend:**
- `Program.cs` - Configures services, middleware, JWT auth, CORS, and Swagger
- `appsettings.json` - Database connection, JWT secret, file upload limits, CORS origins
- `Controllers/` - RESTful API endpoints grouped by role and functionality
- `Data/` - Direct database access using Dapper for queries and commands
- `Services/` - Business logic including authentication and file handling

**Frontend:**
- `App.jsx` - Defines all application routes with role-based protection
- `services/api.js` - Axios instance with JWT auto-injection and 401 handling
- `context/AuthContext.jsx` - Manages login state and user session
- `vite.config.js` - Proxies `/api/*` requests to backend during development

**Database:**
- `Db.sql` - Creates database, tables, foreign keys, seed accounts

---

## Notes

- The system uses JWT tokens stored in browser `localStorage` for session management
- File uploads are limited to 5 MB per file (configurable in `appsettings.json`)
- Appointment conflicts are automatically detected based on doctor schedules
- All timestamps use UTC for consistency
- Passwords are hashed with BCrypt (cost factor 11)
- CORS is configured for `http://localhost:5173` and `http://localhost:3000`

---

# Clinic Appointment Management System - Database ERD

![Database ERD](https://github.com/Paccyfic/Clinic_Appointment_Management_System-CAMS-/blob/Database/ClinicAppointment%20Diagram.png)

## Overview
MediQueue is a clinic appointment management platform. This relational database schema supports user authentication, patient and doctor profiles, medical specializations, doctor availability, consultation services, appointment lifecycle tracking, and automated notifications/reminders.

---

## Database Schema Breakdown

### 1. User Management & Roles
* **`Users`**: Stores core authentication and account details (`FullName`, `Email`, `PhoneNumber`, `PasswordHash`, `Role`, `IsActive`, `CreatedAt`) for all system users.
* **`Patients`**: Extends `Users` (`UserId`) with patient-specific profile records (`PatientId`).
* **`Doctors`**: Extends `Users` (`UserId`) with medical practitioner details, including `SpecializationId`, `LicenseNumber`, `Qualifications`, `YearsOfExperience`, and biography.
* **`Specializations`**: Lookup table categorizing medical fields (`Name`, `Description`, `IsActive`, `CreatedAt`).

### 2. Doctor Availability & Services
* **`DoctorSchedules`**: Defines recurring weekly working hours (`DayOfWeek`, `StartTime`, `EndTime`, `IsActive`) for each doctor (`DoctorId`).
* **`DoctorUnavailability`**: Tracks specific time-off periods, vacations, or blocked slots (`StartAt`, `EndAt`, `Reason`, `CreatedAt`) for a doctor (`DoctorId`).
* **`ConsultationServices`**: Catalog of medical services/appointment types (`Name`, `Description`, `DurationMinutes`, `IsActive`, `CreatedAt`).

### 3. Appointments & Audit History
* **`Appointments`**: The central transactional table linking a `PatientId`, `DoctorId`, and `ConsultationServiceId` with scheduled timestamps (`StartAt`, `EndAt`), `Status`, audit dates (`CreatedAt`, `UpdatedAt`), and concurrency tracking (`RowVersion`).
* **`AppointmentHistory`**: Audit log recording modifications to appointments (`ChangeType`, `OldStartAt`, `NewStartAt`, `OldEndAt`, `NewEndAt`, `OldStatus`, `NewStatus`, `ChangedAt`) along with who made the change (`ChangedByUserId`).

### 4. Notifications & Reminders
* **`Notifications`**: In-app user alerts (`Title`, `Message`, `IsRead`, `CreatedAt`) linked to a `UserId` and optionally an `AppointmentId`.
* **`ReminderDeliveries`**: Tracks automated outbound appointment reminders (`Channel`, `ScheduledAt`, `SentAt`, `Status`, `AttemptCount`) tied to a specific `AppointmentId`.

---

## Key Relationships
* **One-to-One / Role Extension:** `Users` links to `Patients` and `Doctors` via `UserId`.
* **One-to-Many:**
  * One `Specialization` applies to many `Doctors`.
  * One `Doctor` has many `DoctorSchedules`, `DoctorUnavailability` blocks, and `Appointments`.
  * One `Patient` can book many `Appointments`.
  * One `ConsultationService` can be used across many `Appointments`.
  * One `Appointment` generates multiple `AppointmentHistory` logs, `Notifications`, and `ReminderDeliveries`.


**For deployment:** Update the connection string, JWT secret, CORS origins, and ensure HTTPS is enforced. Consider using environment variables for sensitive configuration.
