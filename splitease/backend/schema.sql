-- FILE: backend/schema.sql

USE splitease_db;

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

-- Indexes for performance
CREATE INDEX idx_expenses_group   ON expenses(group_id);
CREATE INDEX idx_expenses_paid_by ON expenses(paid_by);
CREATE INDEX idx_splits_expense   ON expense_splits(expense_id);
CREATE INDEX idx_splits_user      ON expense_splits(user_id);
CREATE INDEX idx_members_group    ON group_members(group_id);
CREATE INDEX idx_members_user     ON group_members(user_id);
