/**
Asset Inventory Database - Schema (migration 001)
Pre-requisites: AssetInventory database created
**/

USE AssetInventory;
GO

-- =======================================================================
-- Assets Table
-- =======================================================================
-- Stores every physical asset owned by the company
-- Status: 'available' (in stock), 'assigned' (with an employee), 'retired' (decommissioned)
-- =======================================================================

CREATE TABLE dbo.Assets (
  id            INT           IDENTITY(1,1) PRIMARY KEY,
  name          NVARCHAR(200) NOT NULL,
  type          NVARCHAR(100) NOT NULL,
  serial_number NVARCHAR(100) NOT NULL,
  purchase_date DATE          NOT NULL,
  cost          DECIMAL(10,2) NOT NULL,
  status        NVARCHAR(50)  NOT NULL CONSTRAINT DF_Assets_status DEFAULT 'available',
  created_at    DATETIME2     NOT NULL CONSTRAINT DF_Assets_created_at DEFAULT GETUTCDATE(),
  updated_at    DATETIME2     NOT NULL CONSTRAINT DF_Assets_updated_at DEFAULT GETUTCDATE(),
  CONSTRAINT    UQ_Assets_serial_number UNIQUE(serial_number),
  CONSTRAINT    CHK_Assets_status CHECK(status IN ('available', 'assigned', 'retired')),
  CONSTRAINT    CHK_Assets_cost   CHECK(cost >= 0)
); 
GO

-- =======================================================================
-- Employees table
-- =======================================================================
-- Stores every employee who can be assigned an asset.
-- department: free-text department name (e.g. 'Engineering', 'Finance')
-- email: unique - one employee, one email address
-- =======================================================================

CREATE TABLE dbo.Employees(
  id          INT             IDENTITY(1,1) PRIMARY KEY,
  name        NVARCHAR(200)   NOT NULL,
  department  NVARCHAR(100)   NOT NULL,
  email       NVARCHAR(255)   NOT NULL,
  created_at  DATETIME2       NOT NULL CONSTRAINT DF_Employees_created_at DEFAULT GETUTCDATE(),
  updated_at  DATETIME2       NOT NULL CONSTRAINT DF_Employees_updated_at DEFAULT GETUTCDATE(),
  CONSTRAINT  UQ_Employees_email UNIQUE (email)
);
GO

-- =======================================================================
-- AssetAssignments table
-- =======================================================================
-- Tracks which employee has which asset, and for how long.
-- returned_date: NULL = asset is still with the employee (current assignment).
--                date = asset was returned on that date (historical record)
-- This table is the junction between Assets and Employees (many-to-many over time).
-- =======================================================================

CREATE TABLE dbo.AssetAssignments (
  id            INT       IDENTITY(1,1) PRIMARY KEY,
  asset_id      INT       NOT NULL,
  employee_id   INT       NOT NULL,
  assigned_date DATE      NOT NULL,
  returned_date DATE      NULL,
  created_at    DATETIME2 NOT NULL CONSTRAINT DF_AssetsAssignments_created_at DEFAULT GETUTCDATE(),
  updated_at    DATETIME2 NOT NULL CONSTRAINT DF_AssetsAssignments_updated_at DEFAULT GETUTCDATE(),
  CONSTRAINT    FK_AssetAssignments_asset_id FOREIGN KEY(asset_id) REFERENCES dbo.Assets(id),
  CONSTRAINT    FK_AssetAssignments_employee_id FOREIGN KEY(employee_id) REFERENCES dbo.Employees(id) 
);
GO

-- =======================================================================
-- FK Indexes (mandatory - every FK column indexed)
-- =======================================================================

CREATE INDEX IX_AssetAssignments_asset_id ON dbo.AssetAssignments(asset_id);
CREATE INDEX IX_AssetAssignments_employee_id ON dbo.AssetAssignments(employee_id);

PRINT '001_schema.sql: schema created succesfully';
GO


