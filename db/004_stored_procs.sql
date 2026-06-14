-- Asset Inventory — Stored Procedures + Application Login

USE AssetInventory;
GO

-- ================================================================
-- Stored Procedure 1: GetAssetsByStatus
-- ================================================================
-- Returns all assets with the given status.
-- ================================================================

create or alter procedure dbo.GetAssetsByStatus
  @status NVARCHAR(50)
as
begin
  set nocount on;
  select id, name, [type], serial_number, cost, purchase_date, [status]
  from dbo.Assets
  WHERE [status] = @status
  order by [type], name
end;
go

-- ================================================================+
-- Stored Procedure 2: GetAssetsByDepartment
-- ================================================================
-- Returns currently assigned assets for employees in a given department.
-- ================================================================+

create or alter procedure dbo.GetAssetsByDepartment
  @dept NVARCHAR(100)
as
begin
  set nocount on;
  select a.id as asset_id, a.name as asset_name, a.[type], a.serial_number, a.cost, e.name as assigned_to, e.department, aa.assigned_date
  from dbo.Assets a
  inner join dbo.AssetAssignments aa on aa.asset_id = a.id
  inner join dbo.Employees e on e.id = aa.employee_id
  where e.department = @dept
    and aa.returned_date is null
  order by a.[type], a.name
end;
go

grant execute on dbo.GetAssetsByStatus to asset_app_user;
grant execute on dbo.GetAssetsByDepartment to asset_app_user;
go


-- ================================================================
-- Test the stored procedures
-- ================================================================
-- exec dbo.GetAssetsByStatus @status = N'available';
-- exec dbo.GetAssetsByStatus @status = N'assigned';
-- exec dbo.GetAssetsByDepartment @dept = N'Engineering';
-- exec dbo.GetAssetsByDepartment @dept = N'Finance';
-- GO
