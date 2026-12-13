UPDATE todos SET completed = 0 WHERE completed IS NULL;
UPDATE todos SET priority = 'MEDIUM' WHERE priority IS NULL;

ALTER TABLE todos
    MODIFY completed TINYINT(1) NOT NULL DEFAULT 0,
    MODIFY priority ENUM('LOW', 'MEDIUM', 'HIGH') NOT NULL DEFAULT 'MEDIUM';
