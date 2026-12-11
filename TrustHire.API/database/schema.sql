CREATE TABLE [Users] (
    [UserId] int NOT NULL IDENTITY,
    [FullName] nvarchar(100) NOT NULL,
    [Email] nvarchar(150) NOT NULL,
    [PasswordHash] nvarchar(255) NOT NULL,
    [Role] nvarchar(20) NOT NULL DEFAULT N'Student',
    [IsActive] bit NOT NULL DEFAULT CAST(1 AS bit),
    [TokenVersion] int NOT NULL DEFAULT 0,
    [CreatedAt] datetime2 NULL DEFAULT (sysdatetime()),
    CONSTRAINT [PK_Users] PRIMARY KEY ([UserId])
);
GO


CREATE TABLE [Companies] (
    [CompanyId] int NOT NULL IDENTITY,
    [CompanyName] nvarchar(150) NOT NULL,
    [OfficialDomain] nvarchar(255) NULL,
    [WebsiteUrl] nvarchar(500) NULL,
    [OwnerUserId] int NULL,
    [VerificationStatus] nvarchar(30) NOT NULL DEFAULT N'Pending',
    CONSTRAINT [PK_Companies] PRIMARY KEY ([CompanyId]),
    CONSTRAINT [FK_Companies_Users_OwnerUserId] FOREIGN KEY ([OwnerUserId]) REFERENCES [Users] ([UserId])
);
GO


CREATE TABLE [JobListings] (
    [JobId] int NOT NULL IDENTITY,
    [UserId] int NULL,
    [RecruiterUserId] int NULL,
    [CompanyId] int NULL,
    [JobTitle] nvarchar(150) NOT NULL,
    [Description] nvarchar(max) NOT NULL,
    [Domain] nvarchar(100) NULL,
    [Technologies] nvarchar(300) NULL,
    [Skills] nvarchar(400) NULL,
    [Location] nvarchar(150) NULL,
    [ExperienceLevel] nvarchar(120) NULL,
    [RecruiterEmail] nvarchar(150) NULL,
    [ApplicationUrl] nvarchar(2048) NULL,
    [Salary] decimal(12,2) NULL,
    [HasRegistrationFee] bit NOT NULL DEFAULT CAST(0 AS bit),
    [CreatedAt] datetime2 NULL DEFAULT (sysdatetime()),
    [JobStatus] nvarchar(max) NOT NULL DEFAULT N'Pending',
    CONSTRAINT [PK_JobListings] PRIMARY KEY ([JobId]),
    CONSTRAINT [FK_JobListings_Companies_CompanyId] FOREIGN KEY ([CompanyId]) REFERENCES [Companies] ([CompanyId]),
    CONSTRAINT [FK_JobListings_Users_RecruiterUserId] FOREIGN KEY ([RecruiterUserId]) REFERENCES [Users] ([UserId]),
    CONSTRAINT [FK_JobListings_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([UserId])
);
GO


CREATE TABLE [AnalysisResults] (
    [AnalysisId] int NOT NULL IDENTITY,
    [JobId] int NULL,
    [StudentUserId] int NULL,
    [JobTitle] nvarchar(150) NULL,
    [CompanyName] nvarchar(150) NULL,
    [RecruiterEmail] nvarchar(150) NULL,
    [ApplicationUrl] nvarchar(2048) NULL,
    [SubmittedDescription] nvarchar(max) NULL,
    [RiskScore] int NOT NULL,
    [RiskLevel] nvarchar(20) NOT NULL,
    [RiskCategory] nvarchar(80) NULL,
    [Recommendations] nvarchar(max) NULL,
    [AnalyzedAt] datetime2 NULL DEFAULT (sysdatetime()),
    CONSTRAINT [PK_AnalysisResults] PRIMARY KEY ([AnalysisId]),
    CONSTRAINT [FK_AnalysisResults_JobListings_JobId] FOREIGN KEY ([JobId]) REFERENCES [JobListings] ([JobId]),
    CONSTRAINT [FK_AnalysisResults_Users_StudentUserId] FOREIGN KEY ([StudentUserId]) REFERENCES [Users] ([UserId])
);
GO


CREATE TABLE [Applications] (
    [ApplicationId] int NOT NULL IDENTITY,
    [StudentUserId] int NOT NULL,
    [JobId] int NOT NULL,
    [AppliedAt] datetime2 NOT NULL DEFAULT (sysdatetime()),
    [Status] nvarchar(30) NOT NULL DEFAULT N'Submitted',
    CONSTRAINT [PK_Applications] PRIMARY KEY ([ApplicationId]),
    CONSTRAINT [FK_Applications_JobListings_JobId] FOREIGN KEY ([JobId]) REFERENCES [JobListings] ([JobId]),
    CONSTRAINT [FK_Applications_Users_StudentUserId] FOREIGN KEY ([StudentUserId]) REFERENCES [Users] ([UserId])
);
GO


CREATE TABLE [Bookmarks] (
    [StudentUserId] int NOT NULL,
    [JobId] int NOT NULL,
    [SavedAt] datetime2 NOT NULL DEFAULT (sysdatetime()),
    CONSTRAINT [PK_Bookmarks] PRIMARY KEY ([StudentUserId], [JobId]),
    CONSTRAINT [FK_Bookmarks_JobListings_JobId] FOREIGN KEY ([JobId]) REFERENCES [JobListings] ([JobId]),
    CONSTRAINT [FK_Bookmarks_Users_StudentUserId] FOREIGN KEY ([StudentUserId]) REFERENCES [Users] ([UserId])
);
GO


CREATE TABLE [Reports] (
    [ReportId] int NOT NULL IDENTITY,
    [JobId] int NULL,
    [UserId] int NOT NULL,
    [AnalysisId] int NULL,
    [JobTitle] nvarchar(150) NULL,
    [CompanyName] nvarchar(150) NULL,
    [RecruiterEmail] nvarchar(150) NULL,
    [ApplicationUrl] nvarchar(2048) NULL,
    [Reason] nvarchar(150) NOT NULL,
    [Description] nvarchar(max) NULL,
    [SupportingEvidence] nvarchar(max) NULL,
    [Status] nvarchar(30) NOT NULL DEFAULT N'Pending',
    [CreatedAt] datetime2 NULL DEFAULT (sysdatetime()),
    CONSTRAINT [PK_Reports] PRIMARY KEY ([ReportId]),
    CONSTRAINT [FK_Reports_AnalysisResults_AnalysisId] FOREIGN KEY ([AnalysisId]) REFERENCES [AnalysisResults] ([AnalysisId]),
    CONSTRAINT [FK_Reports_JobListings_JobId] FOREIGN KEY ([JobId]) REFERENCES [JobListings] ([JobId]),
    CONSTRAINT [FK_Reports_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([UserId])
);
GO


CREATE TABLE [RiskFindings] (
    [FindingId] int NOT NULL IDENTITY,
    [AnalysisId] int NOT NULL,
    [RuleName] nvarchar(100) NOT NULL,
    [Points] int NOT NULL,
    [Explanation] nvarchar(500) NOT NULL,
    CONSTRAINT [PK_RiskFindings] PRIMARY KEY ([FindingId]),
    CONSTRAINT [FK_RiskFindings_AnalysisResults_AnalysisId] FOREIGN KEY ([AnalysisId]) REFERENCES [AnalysisResults] ([AnalysisId])
);
GO


CREATE INDEX [IX_AnalysisResults_JobId] ON [AnalysisResults] ([JobId]);
GO


CREATE INDEX [IX_AnalysisResults_StudentUserId] ON [AnalysisResults] ([StudentUserId]);
GO


CREATE INDEX [IX_Applications_JobId] ON [Applications] ([JobId]);
GO


CREATE UNIQUE INDEX [IX_Applications_StudentUserId_JobId] ON [Applications] ([StudentUserId], [JobId]);
GO


CREATE INDEX [IX_Bookmarks_JobId] ON [Bookmarks] ([JobId]);
GO


CREATE INDEX [IX_Companies_OwnerUserId] ON [Companies] ([OwnerUserId]);
GO


CREATE INDEX [IX_JobListings_CompanyId] ON [JobListings] ([CompanyId]);
GO


CREATE INDEX [IX_JobListings_RecruiterUserId] ON [JobListings] ([RecruiterUserId]);
GO


CREATE INDEX [IX_JobListings_UserId] ON [JobListings] ([UserId]);
GO


CREATE INDEX [IX_Reports_AnalysisId] ON [Reports] ([AnalysisId]);
GO


CREATE INDEX [IX_Reports_JobId] ON [Reports] ([JobId]);
GO


CREATE INDEX [IX_Reports_UserId] ON [Reports] ([UserId]);
GO


CREATE INDEX [IX_RiskFindings_AnalysisId] ON [RiskFindings] ([AnalysisId]);
GO


CREATE UNIQUE INDEX [IX_Users_Email] ON [Users] ([Email]);
GO


