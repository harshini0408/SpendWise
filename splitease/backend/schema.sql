-- FILE: backend/schema.sql

USE splitease_db;

-- Drop in reverse order of dependencies
DROP VIEW IF EXISTS detailed_expenses_view;
DROP VIEW IF EXISTS group_user_balances;
DROP TABLE IF EXISTS settlements;
DROP TABLE IF EXISTS expense_splits;
DROP TABLE IF EXISTS expenses;
DROP TABLE IF EXISTS group_members;
DROP TABLE IF EXISTS `groups`;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
    user_id     INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    email       VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE `groups` (
    group_id    INT AUTO_INCREMENT PRIMARY KEY,
    group_name  VARCHAR(100) NOT NULL,
    description TEXT,
    invite_code VARCHAR(20) NOT NULL UNIQUE,
    created_by  INT NOT NULL,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE group_members (
    member_id   INT AUTO_INCREMENT PRIMARY KEY,
    group_id    INT NOT NULL,
    user_id     INT NOT NULL,
    joined_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (group_id) REFERENCES `groups`(group_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id)  REFERENCES users(user_id) ON DELETE CASCADE,
    UNIQUE KEY unique_membership (group_id, user_id)
);

CREATE TABLE expenses (
    expense_id  INT AUTO_INCREMENT PRIMARY KEY,
    group_id    INT NOT NULL,
    title       VARCHAR(200) NOT NULL,
    amount      DECIMAL(10,2) NOT NULL,
    category    ENUM('Food','Travel','Utilities','Entertainment','Shopping','Other') DEFAULT 'Other',
    paid_by     INT NOT NULL,
    split_type  ENUM('equal','exact','percent') DEFAULT 'equal',
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (group_id) REFERENCES `groups`(group_id) ON DELETE CASCADE,
    FOREIGN KEY (paid_by)  REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE expense_splits (
    split_id     INT AUTO_INCREMENT PRIMARY KEY,
    expense_id   INT NOT NULL,
    user_id      INT NOT NULL,
    share_amount DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (expense_id) REFERENCES expenses(expense_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id)    REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE settlements (
    settlement_id INT AUTO_INCREMENT PRIMARY KEY,
    group_id    INT NOT NULL,
    paid_by     INT NOT NULL,
    paid_to     INT NOT NULL,
    amount      DECIMAL(10,2) NOT NULL,
    settled_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (group_id) REFERENCES `groups`(group_id) ON DELETE CASCADE,
    FOREIGN KEY (paid_by)  REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (paid_to)  REFERENCES users(user_id) ON DELETE CASCADE
);

-- View: net balance per user per group (used in balance calculation)
CREATE VIEW group_user_balances AS
SELECT
    gm.group_id,
    gm.user_id,
    COALESCE(SUM(CASE WHEN e.paid_by = gm.user_id THEN e.amount ELSE 0 END), 0)
        - COALESCE((SELECT SUM(es.share_amount)
                    FROM expense_splits es
                    JOIN expenses ex ON es.expense_id = ex.expense_id
                    WHERE ex.group_id = gm.group_id AND es.user_id = gm.user_id), 0)
        + COALESCE((SELECT SUM(s.amount)
                    FROM settlements s
                    WHERE s.group_id = gm.group_id AND s.paid_to = gm.user_id), 0)
        - COALESCE((SELECT SUM(s.amount)
                    FROM settlements s
                    WHERE s.group_id = gm.group_id AND s.paid_by = gm.user_id), 0)
    AS net_balance
FROM group_members gm
LEFT JOIN expenses e ON e.group_id = gm.group_id AND e.paid_by = gm.user_id
GROUP BY gm.group_id, gm.user_id;

-- Views for easier data access
CREATE OR REPLACE VIEW detailed_expenses_view AS
SELECT 
    e.expense_id, e.group_id, g.group_name, e.title, e.amount, e.category, 
    u.name AS paid_by_name, e.created_at
FROM expenses e
JOIN `groups` g ON e.group_id = g.group_id
JOIN users u ON e.paid_by = u.user_id;

-- Function: Calculate net balance of a user in a group
DROP FUNCTION IF EXISTS GetUserBalanceInGroup;
DELIMITER //
CREATE FUNCTION GetUserBalanceInGroup(p_user_id INT, p_group_id INT) 
RETURNS DECIMAL(10,2)
DETERMINISTIC
BEGIN
    DECLARE v_balance DECIMAL(10,2);
    SELECT net_balance INTO v_balance 
    FROM group_user_balances 
    WHERE user_id = p_user_id AND group_id = p_group_id;
    RETURN COALESCE(v_balance, 0);
END //
DELIMITER ;

-- Procedure: Add an expense and split it EQUALLY among all group members
-- This ensures ATOMICITY: either the expense and all splits are added, or none are.
DROP PROCEDURE IF EXISTS AddExpenseEqual;
DELIMITER //
CREATE PROCEDURE AddExpenseEqual(
    IN p_group_id INT,
    IN p_title VARCHAR(200),
    IN p_amount DECIMAL(10,2),
    IN p_category VARCHAR(50),
    IN p_paid_by INT
)
BEGIN
    DECLARE v_expense_id INT;
    DECLARE v_member_count INT;
    DECLARE v_share DECIMAL(10,2);

    -- Start Transaction for ACID compliance
    START TRANSACTION;

    -- Get member count
    SELECT COUNT(*) INTO v_member_count FROM group_members WHERE group_id = p_group_id;

    IF v_member_count > 0 THEN
        SET v_share = p_amount / v_member_count;

        -- Insert Expense
        INSERT INTO expenses (group_id, title, amount, category, paid_by, split_type)
        VALUES (p_group_id, p_title, p_amount, p_category, p_paid_by, 'equal');
        
        SET v_expense_id = LAST_INSERT_ID();

        -- Insert Splits for all members
        INSERT INTO expense_splits (expense_id, user_id, share_amount)
        SELECT v_expense_id, user_id, v_share
        FROM group_members
        WHERE group_id = p_group_id;

        COMMIT;
    ELSE
        ROLLBACK;
    END IF;
END //
DELIMITER ;

-- Trigger: Data Integrity for Settlements
-- Ensures consistency by preventing invalid business logic at the DB level
DELIMITER //
CREATE TRIGGER BeforeSettlementInsert
BEFORE INSERT ON settlements
FOR EACH ROW
BEGIN
    IF NEW.paid_by = NEW.paid_to THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A user cannot settle with themselves.';
    END IF;
    IF NEW.amount <= 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Settlement amount must be greater than zero.';
    END IF;
END //
DELIMITER ;
