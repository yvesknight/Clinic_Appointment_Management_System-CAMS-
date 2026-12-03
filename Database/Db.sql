IF DB_ID('ClinicAppointmentDB') IS NULL
    CREATE DATABASE ClinicAppointmentDB;
GO

USE ClinicAppointmentDB;
GO

-- Users
CREATE TABLE Users (
    UserId INT IDENTITY(1,1) PRIMARY KEY,
    FullName NVARCHAR(300) NOT NULL,
    Email NVARCHAR(512) NOT NULL UNIQUE,
    PhoneNumber NVARCHAR(60) NULL,
    PasswordHash NVARCHAR(MAX) NOT NULL,
    Role NVARCHAR(40) NOT NULL CONSTRAINT CK_Users_Role CHECK (Role IN ('Patient', 'Doctor', 'Admin', 'SuperAdmin')),
    IsActive BIT NOT NULL DEFAULT (1),
    IsOnline BIT NOT NULL DEFAULT (0),
    DateOfBirth DATE NULL,
    Gender NVARCHAR(20) NULL,
    Address NVARCHAR(300) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT (SYSUTCDATETIME())
);
GO

-- Specializations
CREATE TABLE Specializations (
    SpecializationId INT IDENTITY(1,1) PRIMARY KEY,
    Name NVARCHAR(200) NOT NULL UNIQUE,
    Description NVARCHAR(1000) NULL,
    IsActive BIT NOT NULL DEFAULT (1),
    CreatedAt DATETIME2 NOT NULL DEFAULT (SYSUTCDATETIME())
);
GO

-- ConsultationServices
CREATE TABLE ConsultationServices (
    ConsultationServiceId INT IDENTITY(1,1) PRIMARY KEY,
    Name NVARCHAR(300) NOT NULL UNIQUE,
    Description NVARCHAR(1000) NULL,
    DurationMinutes INT NOT NULL CONSTRAINT CK_ConsultationServices_Duration CHECK (DurationMinutes > 0),
    Price DECIMAL(10,2) NOT NULL DEFAULT (0),
    IsActive BIT NOT NULL DEFAULT (1),
    CreatedAt DATETIME2 NOT NULL DEFAULT (SYSUTCDATETIME())
);
GO

-- Doctors
CREATE TABLE Doctors (
    DoctorId INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NOT NULL UNIQUE,
    SpecializationId INT NULL,
    LicenseNumber NVARCHAR(200) NULL,
    Qualifications NVARCHAR(1000) NULL,
    YearsOfExperience INT NOT NULL DEFAULT (0) CONSTRAINT CK_Doctors_Experience CHECK (YearsOfExperience >= 0),
    Biography NVARCHAR(2000) NULL,
    ProfilePicturePath NVARCHAR(500) NULL,
    CertificatePath NVARCHAR(500) NULL,
    ApprovalStatus NVARCHAR(20) NOT NULL DEFAULT ('Pending') CONSTRAINT CK_Doctors_ApprovalStatus CHECK (ApprovalStatus IN ('Pending', 'Active')),
    ApprovalRequestSentAt DATETIME2 NULL
);
GO

-- Multiple doctors can be created without a license number yet (self-registration doesn't collect
-- one), but once set, it must be unique. A plain UNIQUE constraint would reject a second NULL.
SET QUOTED_IDENTIFIER ON;
GO
CREATE UNIQUE INDEX UQ_Doctors_LicenseNumber ON Doctors(LicenseNumber) WHERE LicenseNumber IS NOT NULL;
GO

-- Patients
CREATE TABLE Patients (
    PatientId INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NOT NULL UNIQUE
);
GO

-- DoctorSchedules
CREATE TABLE DoctorSchedules (
    ScheduleId INT IDENTITY(1,1) PRIMARY KEY,
    DoctorId INT NOT NULL,
    DayOfWeek TINYINT NOT NULL CONSTRAINT CK_DoctorSchedules_Day CHECK (DayOfWeek BETWEEN 0 AND 6),
    StartTime TIME(7) NOT NULL,
    EndTime TIME(7) NOT NULL,
    IsActive BIT NOT NULL DEFAULT (1),
    CONSTRAINT CK_DoctorSchedules_Time CHECK (StartTime < EndTime)
);
GO

-- DoctorUnavailability
CREATE TABLE DoctorUnavailability (
    UnavailabilityId INT IDENTITY(1,1) PRIMARY KEY,
    DoctorId INT NOT NULL,
    StartAt DATETIME2 NOT NULL,
    EndAt DATETIME2 NOT NULL,
    Reason NVARCHAR(500) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT CK_DoctorUnavailability_Dates CHECK (StartAt < EndAt)
);
GO

-- Appointments
CREATE TABLE Appointments (
    AppointmentId INT IDENTITY(1,1) PRIMARY KEY,
    PatientId INT NOT NULL,
    DoctorId INT NOT NULL,
    ConsultationServiceId INT NOT NULL,
    StartAt DATETIME2 NOT NULL,
    EndAt DATETIME2 NOT NULL,
    Status NVARCHAR(40) NOT NULL DEFAULT ('Confirmed') CONSTRAINT CK_Appointments_Status CHECK (Status IN ('Confirmed', 'Completed', 'Cancelled', 'NoShow')),
    CreatedAt DATETIME2 NOT NULL DEFAULT (SYSUTCDATETIME()),
    UpdatedAt DATETIME2 NULL,
    RowVersion ROWVERSION,
    CONSTRAINT CK_Appointments_Dates CHECK (StartAt < EndAt)
);
GO

-- Payments
CREATE TABLE Payments (
    PaymentId INT IDENTITY(1,1) PRIMARY KEY,
    AppointmentId INT NOT NULL,
    Amount DECIMAL(10,2) NOT NULL,
    PaidAt DATETIME2 NOT NULL DEFAULT (SYSUTCDATETIME())
);
GO

-- AppointmentHistory
CREATE TABLE AppointmentHistory (
    HistoryId INT IDENTITY(1,1) PRIMARY KEY,
    AppointmentId INT NOT NULL,
    ChangedByUserId INT NOT NULL,
    ChangeType NVARCHAR(60) NOT NULL CONSTRAINT CK_AppointmentHistory_ChangeType CHECK (ChangeType IN ('Created', 'Rescheduled', 'Cancelled', 'Completed', 'NoShow')),
    OldStartAt DATETIME2 NULL,
    OldEndAt DATETIME2 NULL,
    NewStartAt DATETIME2 NULL,
    NewEndAt DATETIME2 NULL,
    OldStatus NVARCHAR(40) NULL,
    NewStatus NVARCHAR(40) NULL,
    ChangedAt DATETIME2 NOT NULL DEFAULT (SYSUTCDATETIME())
);
GO

-- Notifications
CREATE TABLE Notifications (
    NotificationId INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NOT NULL,
    AppointmentId INT NULL,
    Title NVARCHAR(300) NOT NULL,
    Message NVARCHAR(2000) NOT NULL,
    IsRead BIT NOT NULL DEFAULT (0),
    CreatedAt DATETIME2 NOT NULL DEFAULT (SYSUTCDATETIME())
);
GO

-- ReminderDeliveries
CREATE TABLE ReminderDeliveries (
    ReminderId INT IDENTITY(1,1) PRIMARY KEY,
    AppointmentId INT NOT NULL,
    Channel NVARCHAR(20) NOT NULL CONSTRAINT CK_ReminderDeliveries_Channel CHECK (Channel IN ('SMS', 'Email')),
    ScheduledAt DATETIME2 NOT NULL,
    SentAt DATETIME2 NULL,
    Status NVARCHAR(40) NOT NULL DEFAULT ('Pending') CONSTRAINT CK_ReminderDeliveries_Status CHECK (Status IN ('Pending', 'Sent', 'Failed')),
    AttemptCount INT NOT NULL DEFAULT (0) CONSTRAINT CK_ReminderDeliveries_Attempts CHECK (AttemptCount >= 0)
);
GO

-- Foreign keys
ALTER TABLE Doctors ADD CONSTRAINT FK_Doctors_Users FOREIGN KEY (UserId) REFERENCES Users(UserId);
ALTER TABLE Doctors ADD CONSTRAINT FK_Doctors_Specializations FOREIGN KEY (SpecializationId) REFERENCES Specializations(SpecializationId);
ALTER TABLE Patients ADD CONSTRAINT FK_Patients_Users FOREIGN KEY (UserId) REFERENCES Users(UserId);
ALTER TABLE DoctorSchedules ADD CONSTRAINT FK_DoctorSchedules_Doctors FOREIGN KEY (DoctorId) REFERENCES Doctors(DoctorId);
ALTER TABLE DoctorUnavailability ADD CONSTRAINT FK_DoctorUnavailability_Doctors FOREIGN KEY (DoctorId) REFERENCES Doctors(DoctorId);
ALTER TABLE Appointments ADD CONSTRAINT FK_Appointments_Patients FOREIGN KEY (PatientId) REFERENCES Patients(PatientId);
ALTER TABLE Appointments ADD CONSTRAINT FK_Appointments_Doctors FOREIGN KEY (DoctorId) REFERENCES Doctors(DoctorId);
ALTER TABLE Appointments ADD CONSTRAINT FK_Appointments_ConsultationServices FOREIGN KEY (ConsultationServiceId) REFERENCES ConsultationServices(ConsultationServiceId);
ALTER TABLE Payments ADD CONSTRAINT FK_Payments_Appointments FOREIGN KEY (AppointmentId) REFERENCES Appointments(AppointmentId);
ALTER TABLE AppointmentHistory ADD CONSTRAINT FK_AppointmentHistory_Appointments FOREIGN KEY (AppointmentId) REFERENCES Appointments(AppointmentId);
ALTER TABLE AppointmentHistory ADD CONSTRAINT FK_AppointmentHistory_Users FOREIGN KEY (ChangedByUserId) REFERENCES Users(UserId);
ALTER TABLE Notifications ADD CONSTRAINT FK_Notifications_Users FOREIGN KEY (UserId) REFERENCES Users(UserId);
ALTER TABLE Notifications ADD CONSTRAINT FK_Notifications_Appointments FOREIGN KEY (AppointmentId) REFERENCES Appointments(AppointmentId);
ALTER TABLE ReminderDeliveries ADD CONSTRAINT FK_ReminderDeliveries_Appointments FOREIGN KEY (AppointmentId) REFERENCES Appointments(AppointmentId);
GO

-- Seed Admin and SuperAdmin accounts (password shown is the plain value hashed with BCrypt)
-- Admin login: AdminCams@gmail.com / Admin@123
-- SuperAdmin login: SuperAdmin@gmail.com / SuperAdmin@123
INSERT INTO Users (FullName, Email, PasswordHash, Role, IsActive, CreatedAt)
VALUES ('Admin', 'AdminCams@gmail.com', '$2a$11$SY33StHVPDJMt8ad3.UmWuANCFAzyyvgHSANfPHjLZqpg.VfBxp3K', 'Admin', 1, SYSUTCDATETIME());

INSERT INTO Users (FullName, Email, PasswordHash, Role, IsActive, CreatedAt)
VALUES ('Super Admin', 'SuperAdmin@gmail.com', '$2a$11$N0cFbnMioltMCyr4gifsReq4.Znj8JrRG4UIPbRGQM4A5XLjqWI0O', 'SuperAdmin', 1, SYSUTCDATETIME());
GO
