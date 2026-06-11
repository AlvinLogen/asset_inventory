-- Asset Inventory Database - Seed Data
-- Safe to run: Deletes all records and reseeds identity columns first

USE AssetInventory;
GO

-- ===================================================================================
-- Clear existing data (FK-safe order: assignments first, then assets, then employees)
-- ===================================================================================

DELETE FROM dbo.AssetAssignments;
DELETE FROM dbo.Assets;
DELETE FROM dbo.Employees;

DBCC CHECKIDENT ('dbo.AssetAssignments', RESEED, 0);
DBCC CHECKIDENT ('dbo.Assets',RESEED, 0);
DBCC CHECKIDENT ('dbo.Employees', RESEED, 0);
GO

-- ===================================================================================
-- Employees (10 Records)
-- ===================================================================================

INSERT INTO dbo.Employees (name, department, email) VALUES
('Alice Thompson', 'Engineering', 'alice.thompson@company.com'),
('Bob Ramirez',     'Engineering', 'bob.ramirez@company.com'),
('Carol Singh',     'Finance',     'carol.singh@company.com'),
('David Lee',       'Finance',     'david.lee@company.com'),
('Emma Clarke',     'Marketing',   'emma.clarke@company.com'),
('Frank Okonkwo',   'Marketing',   'frank.okonkwo@company.com'),
('Grace Patel',     'HR',          'grace.patel@company.com'),
('Henry Walsh',     'HR',          'henry.walsh@company.com'),
('Isabel Flores',   'Operations',  'isabel.flores@company.com'),
('James Nguyen',    'Operations',  'james.nguyen@company.com');
GO

-- ===================================================================================
-- Assets (30 Records)
-- ===================================================================================
INSERT INTO dbo.Assets (name, type, serial_number, purchase_date, cost, [status]) VALUES
-- Laptops (8)
('Dell XPS 15 9520',          'laptop',   'SN-LAP-001', '2024-01-15', 1499.00, 'assigned'),
('Dell XPS 15 9520',          'laptop',   'SN-LAP-002', '2024-01-15', 1499.00, 'assigned'),
('MacBook Pro 14" M3',        'laptop',   'SN-LAP-003', '2024-03-10', 1999.00, 'assigned'),
('MacBook Pro 14" M3',        'laptop',   'SN-LAP-004', '2024-03-10', 1999.00, 'available'),
('Lenovo ThinkPad X1 Carbon', 'laptop',   'SN-LAP-005', '2023-11-20', 1350.00, 'assigned'),
('Lenovo ThinkPad X1 Carbon', 'laptop',   'SN-LAP-006', '2023-11-20', 1350.00, 'retired'),
('HP EliteBook 840',          'laptop',   'SN-LAP-007', '2022-08-05', 1100.00, 'available'),
('HP EliteBook 840',          'laptop',   'SN-LAP-008', '2022-08-05', 1100.00, 'retired'),
-- Monitors (6)
('Dell U2722D 27"',           'monitor',  'SN-MON-001', '2024-02-28',  549.00, 'assigned'),
('Dell U2722D 27"',           'monitor',  'SN-MON-002', '2024-02-28',  549.00, 'assigned'),
('Dell U2722D 27"',           'monitor',  'SN-MON-003', '2024-02-28',  549.00, 'available'),
('LG 27UK850-W 4K',           'monitor',  'SN-MON-004', '2023-09-14',  489.00, 'assigned'),
('LG 27UK850-W 4K',           'monitor',  'SN-MON-005', '2023-09-14',  489.00, 'available'),
('Samsung 32" Odyssey G7',    'monitor',  'SN-MON-006', '2024-05-01',  699.00, 'assigned'),
-- Keyboards (5)
('Logitech MX Keys',          'keyboard', 'SN-KEY-001', '2024-01-20',  109.00, 'assigned'),
('Logitech MX Keys',          'keyboard', 'SN-KEY-002', '2024-01-20',  109.00, 'assigned'),
('Logitech MX Keys',          'keyboard', 'SN-KEY-003', '2024-01-20',  109.00, 'available'),
('Das Keyboard 4 Pro',        'keyboard', 'SN-KEY-004', '2023-06-10',  169.00, 'assigned'),
('Das Keyboard 4 Pro',        'keyboard', 'SN-KEY-005', '2023-06-10',  169.00, 'retired'),
-- Phones (5)
('iPhone 15 Pro',             'phone',    'SN-PHN-001', '2024-01-10',  999.00, 'assigned'),
('iPhone 15 Pro',             'phone',    'SN-PHN-002', '2024-01-10',  999.00, 'assigned'),
('Samsung Galaxy S24 Ultra',  'phone',    'SN-PHN-003', '2024-02-15', 1199.00, 'assigned'),
('Samsung Galaxy S24 Ultra',  'phone',    'SN-PHN-004', '2024-02-15', 1199.00, 'available'),
('Google Pixel 8 Pro',        'phone',    'SN-PHN-005', '2023-10-10',  899.00, 'assigned'),
-- Servers (6)
('Dell PowerEdge R750',       'server',   'SN-SRV-001', '2023-04-01', 8999.00, 'assigned'),
('Dell PowerEdge R750',       'server',   'SN-SRV-002', '2023-04-01', 8999.00, 'available'),
('HP ProLiant DL380',         'server',   'SN-SRV-003', '2022-12-01', 7499.00, 'assigned'),
('HP ProLiant DL380',         'server',   'SN-SRV-004', '2022-12-01', 7499.00, 'retired'),
('Synology RS1221+',          'server',   'SN-SRV-005', '2024-04-15', 1299.00, 'assigned'),
('ASUSTOR AS6702T',           'server',   'SN-SRV-006', '2024-04-15',  799.00, 'available');
GO

-- ===================================================================================
-- AssetAssignments (30 Records)
-- ===================================================================================
INSERT INTO dbo.AssetAssignments (asset_id, employee_id, assigned_date) VALUES
(1,  1,  '2024-01-16'),   -- Alice: Dell XPS #1
(2,  2,  '2024-01-16'),   -- Bob: Dell XPS #2
(3,  3,  '2024-03-11'),   -- Carol: MacBook Pro #3
(5,  4,  '2023-11-21'),   -- David: ThinkPad #5
(9,  5,  '2024-03-01'),   -- Emma: Dell Monitor #9
(10, 6,  '2024-03-01'),   -- Frank: Dell Monitor #10
(12, 1,  '2023-09-15'),   -- Alice also: LG 4K Monitor #12
(14, 2,  '2024-05-02'),   -- Bob also: Samsung Odyssey Monitor #14
(15, 7,  '2024-01-21'),   -- Grace: Logitech MX Keys #15
(16, 8,  '2024-01-21'),   -- Henry: Logitech MX Keys #16
(18, 9,  '2023-06-11'),   -- Isabel: Das Keyboard #18
(20, 3,  '2024-01-11'),   -- Carol also: iPhone 15 Pro #20
(21, 4,  '2024-01-11'),   -- David also: iPhone 15 Pro #21
(22, 5,  '2024-02-16'),   -- Emma: Galaxy S24 Ultra #22
(25, 10, '2023-04-02');   -- James: Dell PowerEdge R750 #25
GO

-- Historical (returned) assignments
INSERT INTO dbo.AssetAssignments (asset_id, employee_id, assigned_date, returned_date) VALUES 
(6,1,'2023-11-21', '2024-05-31'), -- Alice had ThinkPad 6 (now retired)
(8,5, '2022-08-06', '2023-07-31'), -- Emma had HP Elitebook #8 (now retired)
(19,6, '2023-06-11', '2024-01-14');
GO

PRINT '002_seed.sql: seed inserted successfully.';
PRINT 'Employees: 10 | Assets: 30 | Assignments: 18 (15 current + 3 hostorically)';
GO
