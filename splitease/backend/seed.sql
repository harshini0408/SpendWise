-- FILE: backend/seed.sql

INSERT INTO users (name, email, password_hash) VALUES
('Arjun Sharma',  'arjun@test.com',  '$2b$12$examplehashfortest1'),
('Priya Nair',    'priya@test.com',   '$2b$12$examplehashfortest2'),
('Rohan Das',     'rohan@test.com',   '$2b$12$examplehashfortest3');

INSERT INTO `groups` (group_name, description, invite_code, created_by) VALUES
('Goa Trip 2025', 'Friends trip to Goa', 'GOA2025XY', 1),
('Flat 4B', 'Monthly shared apartment expenses', 'FLAT4BABC', 1);

INSERT INTO group_members (group_id, user_id) VALUES
(1,1),(1,2),(1,3),(2,1),(2,2);

INSERT INTO expenses (group_id, title, amount, category, paid_by, split_type) VALUES
(1, 'Hotel booking', 9000.00, 'Travel',  1, 'equal'),
(1, 'Beach dinner',   2400.00, 'Food',    2, 'equal'),
(2, 'Electricity bill', 1800.00, 'Utilities', 1, 'equal');

INSERT INTO expense_splits (expense_id, user_id, share_amount) VALUES
(1, 1, 3000.00),(1, 2, 3000.00),(1, 3, 3000.00),
(2, 1,  800.00),(2, 2,  800.00),(2, 3,  800.00),
(3, 1,  900.00),(3, 2,  900.00);

INSERT INTO settlements (group_id, paid_by, paid_to, amount) VALUES
(1, 2, 1, 3000.00);
