USE [ClinicAppointmentDB];
GO

SET XACT_ABORT ON;
GO

BEGIN TRY
	BEGIN TRANSACTION;

	IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
		THROW 51000, 'dbo.Users must exist before applying the authentication migration.', 1;

	IF COL_LENGTH(N'dbo.Users', N'MfaEnabled') IS NULL
		ALTER TABLE dbo.Users ADD MfaEnabled BIT NOT NULL
			CONSTRAINT DF_Users_MfaEnabled DEFAULT (0) WITH VALUES;

	IF COL_LENGTH(N'dbo.Users', N'AuthVersion') IS NULL
		ALTER TABLE dbo.Users ADD AuthVersion INT NOT NULL
			CONSTRAINT DF_Users_AuthVersion DEFAULT (0) WITH VALUES;

	IF OBJECT_ID(N'dbo.UserMfaSecrets', N'U') IS NULL
	BEGIN
		CREATE TABLE dbo.UserMfaSecrets
		(
			UserId INT NOT NULL CONSTRAINT PK_UserMfaSecrets PRIMARY KEY,
			ProtectedTotpSecret VARBINARY(MAX) NULL,
			ProtectedPendingSecret VARBINARY(MAX) NULL,
			PendingSecretExpiresAt DATETIME2 NULL,
			LastAcceptedTotpStep BIGINT NULL
		);
	END;

	IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = N'FK_UserMfaSecrets_Users')
		ALTER TABLE dbo.UserMfaSecrets ADD CONSTRAINT FK_UserMfaSecrets_Users
			FOREIGN KEY (UserId) REFERENCES dbo.Users(UserId) ON DELETE CASCADE;

	IF OBJECT_ID(N'dbo.MfaRecoveryCodes', N'U') IS NULL
	BEGIN
		CREATE TABLE dbo.MfaRecoveryCodes
		(
			RecoveryCodeId BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_MfaRecoveryCodes PRIMARY KEY,
			UserId INT NOT NULL,
			CodeHash BINARY(32) NOT NULL,
			CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_MfaRecoveryCodes_CreatedAt DEFAULT (SYSUTCDATETIME()),
			UsedAt DATETIME2 NULL
		);
	END;

	IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = N'FK_MfaRecoveryCodes_Users')
		ALTER TABLE dbo.MfaRecoveryCodes ADD CONSTRAINT FK_MfaRecoveryCodes_Users
			FOREIGN KEY (UserId) REFERENCES dbo.Users(UserId) ON DELETE CASCADE;

	IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.MfaRecoveryCodes') AND name = N'UX_MfaRecoveryCodes_UserId_CodeHash')
		CREATE UNIQUE INDEX UX_MfaRecoveryCodes_UserId_CodeHash
			ON dbo.MfaRecoveryCodes(UserId, CodeHash);

	IF OBJECT_ID(N'dbo.MfaChallenges', N'U') IS NULL
	BEGIN
		CREATE TABLE dbo.MfaChallenges
		(
			ChallengeId UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_MfaChallenges PRIMARY KEY,
			UserId INT NOT NULL,
			ExpiresAt DATETIME2 NOT NULL,
			AttemptCount INT NOT NULL CONSTRAINT DF_MfaChallenges_AttemptCount DEFAULT (0),
			ConsumedAt DATETIME2 NULL,
			CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_MfaChallenges_CreatedAt DEFAULT (SYSUTCDATETIME()),
			CONSTRAINT CK_MfaChallenges_AttemptCount CHECK (AttemptCount >= 0)
		);
	END;

	IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = N'FK_MfaChallenges_Users')
		ALTER TABLE dbo.MfaChallenges ADD CONSTRAINT FK_MfaChallenges_Users
			FOREIGN KEY (UserId) REFERENCES dbo.Users(UserId) ON DELETE CASCADE;

	IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.MfaChallenges') AND name = N'IX_MfaChallenges_UserId_ExpiresAt')
		CREATE INDEX IX_MfaChallenges_UserId_ExpiresAt ON dbo.MfaChallenges(UserId, ExpiresAt);

	IF OBJECT_ID(N'dbo.PasswordResetTokens', N'U') IS NULL
	BEGIN
		CREATE TABLE dbo.PasswordResetTokens
		(
			PasswordResetTokenId BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_PasswordResetTokens PRIMARY KEY,
			UserId INT NOT NULL,
			TokenHash BINARY(32) NOT NULL,
			CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_PasswordResetTokens_CreatedAt DEFAULT (SYSUTCDATETIME()),
			ExpiresAt DATETIME2 NOT NULL,
			UsedAt DATETIME2 NULL
		);
	END;

	IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = N'FK_PasswordResetTokens_Users')
		ALTER TABLE dbo.PasswordResetTokens ADD CONSTRAINT FK_PasswordResetTokens_Users
			FOREIGN KEY (UserId) REFERENCES dbo.Users(UserId) ON DELETE CASCADE;

	IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.PasswordResetTokens') AND name = N'UX_PasswordResetTokens_TokenHash')
		CREATE UNIQUE INDEX UX_PasswordResetTokens_TokenHash ON dbo.PasswordResetTokens(TokenHash);

	IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.PasswordResetTokens') AND name = N'IX_PasswordResetTokens_UserId_UsedAt')
		CREATE INDEX IX_PasswordResetTokens_UserId_UsedAt ON dbo.PasswordResetTokens(UserId, UsedAt);

	COMMIT TRANSACTION;
END TRY
BEGIN CATCH
	IF XACT_STATE() <> 0
		ROLLBACK TRANSACTION;
	THROW;
END CATCH;
GO
