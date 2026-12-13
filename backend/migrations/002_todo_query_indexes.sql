CREATE INDEX todos_user_created_index
    ON todos (user_id, created_at, id);

CREATE INDEX todos_user_completed_date_index
    ON todos (user_id, completed, completed_at);
