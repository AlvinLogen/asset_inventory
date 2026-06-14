-- Asset Inventory Database - Queries
-- Run each section independently in SSMS

USE AssetInventory;
GO

-- ================================================================
-- QUERIES 1–5: Basic SELECT, WHERE, ORDER BY
-- ================================================================

-- Query 1: All assets, ordered by type then name
select id, name, type, serial_number, status, cost, purchase_date
from dbo.Assets
order by [type], name;

-- Query 2: All available assets
select id, name, type, serial_number, cost
from dbo.Assets
where [status] = 'available'
order by [type], name;

-- Query 3: All assigned assets
select id, name, type, serial_number, cost
from dbo.Assets
where [status] = 'assigned'
order by [type], name;

-- Query 4: All retired assets
select id, name, type, serial_number, cost 
from dbo.Assets
where [status] = 'retired'
order by [type], name;

-- Query 5: Assets costing more than 1,000
select id, name, type, cost, status
from dbo.Assets
where cost > 1000.00
order by cost desc;

-- ================================================================
-- QUERIES 6–10: Date filtering, BETWEEN, aggregate functions
-- ================================================================

-- Query 6: Assets purchased in 2024
select id, name, type, cost, purchase_date
from dbo.Assets
where purchase_date >= '2024-01-01' 
and purchase_date < '2025-01-01'
order by purchase_date;

-- Query 7: Total count of all assets
select COUNT(id) as total_assets
from dbo.Assets;

-- Query 8: count of assets by status
select status, count(id) as count
from dbo.Assets
group by [status]
order by [count] desc;

-- Query 9: Count of assets by type
select type, count(id) as count
from dbo.Assets
group by [type]
order by [count] desc;

-- Query 10: Total cost of the entire asset inventory
select count(id) as total_assets, sum(cost) as total_cost, avg(cost) as average_cost, min(cost) as cheapeset, max(cost) as most_expensive
from dbo.Assets;

-- ================================================================
-- QUERIES 11–22: JOINs, HAVING, subqueries, advanced analysis
-- ================================================================

-- Query 11: Average cost by asset type
select type, count(id) as count, avg(cost) as avg_cost, sum(cost) as total_cost
from dbo.Assets
group by [type]
order by avg_cost desc;

-- Query 12: The single most expensive asset
select top 1 id, name, [type], cost, [status]
from dbo.Assets
order by cost DESC;

-- Query 13: All currently assigned assets with employee details (JOIN)
-- returned_date IS NULL = the assignment has not ended
select a.id as asset_id, a.name as asset_name, a.[type], a.serial_number, e.name as assigned_to, e.department, aa.assigned_date
from dbo.Assets a 
inner join dbo.AssetAssignments aa on aa.asset_id = a.id
inner join dbo.Employees e on e.id = aa.employee_id
where aa.returned_date is null 
order by e.department, e.name, a.[type];

-- Query 14: Which department has the most currently assigned assets?
select e.department, count(aa.id) as assigned_count
from dbo.AssetAssignments aa
inner join dbo.Employees e on e.id = aa.employee_id
where aa.returned_date is null 
group by e.department
order by assigned_count desc; 

-- Query 15: Assets that have never been assigned (subquery approach)
select id, name, [type], serial_number, [status]
from dbo.Assets
where id not in (
  select distinct asset_id from dbo.AssetAssignments
)
order by type, name;

-- Query 16: Employees with no current asset assignments
select e.id, e.name, e.department, e.email 
from dbo.Employees e
where e.id not in (
  select distinct employee_id
  from dbo.AssetAssignments
  where returned_date is null
)
order by e.department, e.name;

-- Query 17: Assignments older than 365 days that are still active
select a.name as asset_name, a.[type], e.name as assigned_to, e.department, aa.assigned_date, DATEDIFF(DAY, aa.assigned_date, GETDATE()) as days_assigned
from dbo.AssetAssignments aa
inner join dbo.Assets a on a.id = aa.asset_id
inner join dbo.Employees e on e.id = aa.employee_id
where aa.returned_date is null
  and DATEDIFF(DAY, aa.assigned_date, GETDATE()) > 365
order by days_assigned desc; 

-- Query 18: Full assignment history for a specific employee (id = 1= Alice)
select a.name as asset_name, a.[type], aa.assigned_date, ISNULL(CAST(aa.returned_date as nvarchar(20)), 'Currently assigned') as returned_date, 
       DATEDIFF(DAY, aa.assigned_date, ISNULL(aa.returned_date, GETDATE())) as days_held
from dbo.AssetAssignments aa
inner join dbo.Assets a on a.id = aa.asset_id
where aa.employee_id = 1
order by aa.assigned_date;

-- Query 19: Total cost of currently assigned assets by department
select e.department, COUNT(a.id) as asset_count, sum(a.cost) as total_asset_value
from dbo.Assets a 
inner join dbo.AssetAssignments aa on aa.asset_id = a.id
inner join dbo.Employees e on e.id = aa.employee_id
where aa.returned_date is null
group by e.department
order by total_asset_value desc;

-- Query 20: Top 3 most expensive currently assigned assets
select top 3 a.name, a.[type], a.cost, e.name as assigned_to, e.department
from dbo.Assets a
inner join dbo.AssetAssignments aa on aa.asset_id = a.id
inner join dbo.Employees e on e.id = aa.employee_id
where aa.returned_date is null 
order by a.cost desc; 

-- Query 21: Full history of returned (past) assignments
select a.name as asset_name, a.[type], e.name as was_assigned_to, e.department, aa.assigned_date, aa.returned_date, DATEDIFF(DAY, aa.assigned_date, aa.returned_date) as days_held
from dbo.AssetAssignments aa
inner join dbo.Assets a on a.id = aa.asset_id
inner join dbo.Employees e on e.id = aa.employee_id
where aa.returned_date is not null
order by aa.returned_date desc; 

-- Query 22: Assets in a cost range using BETWEEN
select id, name, [type], cost, [status]
from dbo.Assets
where cost between 500.00 and 1500.00
order by cost desc;

-- Query 23: Departments with MORE THAN 2 currently assigned assets (Having filter)
-- Having filters after aggregation - does not exist until group by has run
select e.department, COUNT(aa.id) as assigned_count
from dbo.AssetAssignments aa 
inner join dbo.Employees e on e.id = aa.employee_id
where aa.returned_date is null 
group by e.department
having COUNT(aa.id) > 2
order by assigned_count DESC;