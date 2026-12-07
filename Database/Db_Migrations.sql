-- Run this against an existing ClinicAppointmentDB created from an older Db.sql.
USE ClinicAppointmentDB;
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('Users') AND name = 'IsOnline')
    ALTER TABLE Users ADD IsOnline BIT NOT NULL DEFAULT (0);
GO
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('Users') AND name = 'DateOfBirth')
    ALTER TABLE Users ADD DateOfBirth DATE NULL;
GO
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('Users') AND name = 'Gender')
    ALTER TABLE Users ADD Gender NVARCHAR(20) NULL;
GO
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('Users') AND name = 'Address')
    ALTER TABLE Users ADD Address NVARCHAR(300) NULL;
GO

-- Older databases may have a role constraint that does not allow admin accounts.
IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id = OBJECT_ID('Users') AND definition NOT LIKE '%''Admin''%')
BEGIN
    DECLARE @roleConstraint NVARCHAR(200) = (
        SELECT TOP (1) name
        FROM sys.check_constraints
        WHERE parent_object_id = OBJECT_ID('Users') AND definition NOT LIKE '%''Admin''%');
    EXEC('ALTER TABLE Users DROP CONSTRAINT ' + QUOTENAME(@roleConstraint));
    ALTER TABLE Users ADD CONSTRAINT CK_Users_Role CHECK (Role IN ('Patient', 'Doctor', 'Admin', 'SuperAdmin'));
END
GO

IF OBJECT_ID('dbo.DoctorUnavailability') IS NULL
BEGIN
    CREATE TABLE dbo.DoctorUnavailability (
        DoctorUnavailabilityId INT IDENTITY(1,1) PRIMARY KEY,
        DoctorId INT NOT NULL,
        UnavailableDate DATE NOT NULL,
        Reason NVARCHAR(500) NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT FK_DoctorUnavailability_Doctors FOREIGN KEY (DoctorId) REFERENCES Doctors(DoctorId),
        CONSTRAINT UQ_DoctorUnavailability_DoctorDate UNIQUE (DoctorId, UnavailableDate)
    );
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('ConsultationServices') AND name = 'Price')
    ALTER TABLE ConsultationServices ADD Price DECIMAL(10,2) NOT NULL DEFAULT (0);
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('Doctors') AND name = 'ProfilePicturePath')
    ALTER TABLE Doctors ADD ProfilePicturePath NVARCHAR(500) NULL;
GO
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('Doctors') AND name = 'CertificatePath')
    ALTER TABLE Doctors ADD CertificatePath NVARCHAR(500) NULL;
GO
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('Doctors') AND name = 'ApprovalStatus')
    ALTER TABLE Doctors ADD ApprovalStatus NVARCHAR(20) NOT NULL DEFAULT ('Pending') CONSTRAINT CK_Doctors_ApprovalStatus CHECK (ApprovalStatus IN ('Pending', 'Active'));
GO
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('Doctors') AND name = 'ApprovalRequestSentAt')
    ALTER TABLE Doctors ADD ApprovalRequestSentAt DATETIME2 NULL;
GO

-- SpecializationId / LicenseNumber become optional (doctor self-registration no longer collects them up front)
IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('Doctors') AND name = 'SpecializationId' AND is_nullable = 0)
BEGIN
    DECLARE @fk NVARCHAR(200) = (SELECT name FROM sys.foreign_keys WHERE parent_object_id = OBJECT_ID('Doctors') AND referenced_object_id = OBJECT_ID('Specializations'));
    IF @fk IS NOT NULL EXEC('ALTER TABLE Doctors DROP CONSTRAINT ' + @fk);
    ALTER TABLE Doctors ALTER COLUMN SpecializationId INT NULL;
    EXEC('ALTER TABLE Doctors ADD CONSTRAINT FK_Doctors_Specializations FOREIGN KEY (SpecializationId) REFERENCES Specializations(SpecializationId)');
END
GO
IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('Doctors') AND name = 'LicenseNumber' AND is_nullable = 0)
    ALTER TABLE Doctors ALTER COLUMN LicenseNumber NVARCHAR(200) NULL;
GO

-- A plain UNIQUE constraint on LicenseNumber rejects a second NULL (multiple doctors with no
-- license number yet). Replace it with a filtered unique index that only checks non-null values.
IF EXISTS (SELECT 1 FROM sys.key_constraints kc
           JOIN sys.index_columns ic ON ic.object_id = kc.parent_object_id AND ic.index_id = kc.unique_index_id
           JOIN sys.columns c ON c.object_id = ic.object_id AND c.column_id = ic.column_id
           WHERE kc.parent_object_id = OBJECT_ID('Doctors') AND c.name = 'LicenseNumber')
BEGIN
    DECLARE @licenseConstraint NVARCHAR(200) = (
        SELECT kc.name FROM sys.key_constraints kc
        JOIN sys.index_columns ic ON ic.object_id = kc.parent_object_id AND ic.index_id = kc.unique_index_id
        JOIN sys.columns c ON c.object_id = ic.object_id AND c.column_id = ic.column_id
        WHERE kc.parent_object_id = OBJECT_ID('Doctors') AND c.name = 'LicenseNumber');
    EXEC('ALTER TABLE Doctors DROP CONSTRAINT ' + @licenseConstraint);
END
GO
SET QUOTED_IDENTIFIER ON;
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UQ_Doctors_LicenseNumber' AND object_id = OBJECT_ID('Doctors'))
    CREATE UNIQUE INDEX UQ_Doctors_LicenseNumber ON Doctors(LicenseNumber) WHERE LicenseNumber IS NOT NULL;
GO

-- Doctor approval workflow now supports a Declined status (SuperAdmin can reject a registration).
IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id = OBJECT_ID('Doctors') AND definition LIKE '%ApprovalStatus%' AND definition NOT LIKE '%''Declined''%')
BEGIN
    DECLARE @approvalConstraint NVARCHAR(200) = (
        SELECT TOP (1) name
        FROM sys.check_constraints
        WHERE parent_object_id = OBJECT_ID('Doctors') AND definition LIKE '%ApprovalStatus%' AND definition NOT LIKE '%''Declined''%');
    EXEC('ALTER TABLE Doctors DROP CONSTRAINT ' + @approvalConstraint);
    ALTER TABLE Doctors ADD CONSTRAINT CK_Doctors_ApprovalStatus CHECK (ApprovalStatus IN ('Pending', 'Active', 'Declined'));
END
GO

-- Appointment status model: 'Confirmed' -> 'Approved', 'NoShow' -> 'Missed', plus a new
-- 'Pending' initial state that a doctor must explicitly approve. Drop the old check
-- constraint (whatever it is currently named) before touching existing data, migrate the
-- data, then add the new constraint and default.
IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id = OBJECT_ID('Appointments') AND definition LIKE '%Status%' AND definition NOT LIKE '%''Missed''%')
BEGIN
    DECLARE @apptStatusConstraint NVARCHAR(200) = (
        SELECT TOP (1) name
        FROM sys.check_constraints
        WHERE parent_object_id = OBJECT_ID('Appointments') AND definition LIKE '%Status%' AND definition NOT LIKE '%''Missed''%');
    EXEC('ALTER TABLE Appointments DROP CONSTRAINT ' + @apptStatusConstraint);
END
GO

UPDATE Appointments SET Status = 'Approved' WHERE Status = 'Confirmed';
UPDATE Appointments SET Status = 'Missed' WHERE Status = 'NoShow';
GO

IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id = OBJECT_ID('Appointments') AND definition LIKE '%Missed%')
    ALTER TABLE Appointments ADD CONSTRAINT CK_Appointments_Status CHECK (Status IN ('Pending', 'Approved', 'Completed', 'Cancelled', 'Missed'));
GO

IF NOT EXISTS (SELECT 1 FROM sys.default_constraints WHERE name = 'DF_Appointments_Status_Pending')
BEGIN
    DECLARE @apptStatusDefault NVARCHAR(200) = (
        SELECT dc.name
        FROM sys.default_constraints dc
        JOIN sys.columns c ON c.object_id = dc.parent_object_id AND c.column_id = dc.parent_column_id
        WHERE dc.parent_object_id = OBJECT_ID('Appointments') AND c.name = 'Status');
    IF @apptStatusDefault IS NOT NULL
        EXEC('ALTER TABLE Appointments DROP CONSTRAINT ' + @apptStatusDefault);
    ALTER TABLE Appointments ADD CONSTRAINT DF_Appointments_Status_Pending DEFAULT ('Pending') FOR Status;
END
GO

IF OBJECT_ID('Payments') IS NULL
BEGIN
    CREATE TABLE Payments (
        PaymentId INT IDENTITY(1,1) PRIMARY KEY,
        AppointmentId INT NOT NULL,
        Amount DECIMAL(10,2) NOT NULL,
        PaidAt DATETIME2 NOT NULL DEFAULT (SYSUTCDATETIME())
    );
    ALTER TABLE Payments ADD CONSTRAINT FK_Payments_Appointments FOREIGN KEY (AppointmentId) REFERENCES Appointments(AppointmentId);
END
GO
