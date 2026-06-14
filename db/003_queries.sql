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

