const db = require("../config/db");
const { isValidDateOnly } = require("../utils/dateUtils");

const createTodo = async (req, res) => {
  try {
    const { title, description, priority, due_date } = req.body || {};

    if (typeof title !== "string" || !title.trim() || title.trim().length > 255) {
      return res.status(400).json({
        message: "Title is required and must be 255 characters or fewer",
      });
    }

    if (description != null && (typeof description !== "string" || description.length > 5000)) {
      return res.status(400).json({ message: "Description must be 5000 characters or fewer" });
    }
    if (priority != null && !["LOW", "MEDIUM", "HIGH"].includes(priority)) {
      return res.status(400).json({ message: "Priority must be LOW, MEDIUM, or HIGH" });
    }
    if (due_date != null && !isValidDateOnly(due_date)) {
      return res.status(400).json({ message: "Due date must be a valid date in YYYY-MM-DD format" });
    }

    const userId = req.user.userId;

    const [result] = await db.promise().query(
      `INSERT INTO todos
            (user_id, title, description, priority, due_date)
            VALUES (?, ?, ?, ?, ?)`,
      [
        userId,
        title.trim(),
        description || null,
        priority || "MEDIUM",
        due_date || null,
      ],
    );

    res.status(201).json({
      message: "Todo created successfully",
      todoId: result.insertId,
    });
  } catch (error) {
    console.error("Create todo error:", error);

    res.status(500).json({
      message: "Server error",
    });
  }
};

const getTodos = async (req, res) => {
    try {
        const userId = req.user.userId;

        const [todos] = await db.promise().query(
            `SELECT *
             FROM todos
             WHERE user_id = ?
             ORDER BY created_at DESC, id DESC`,
            [userId]
        );

        res.status(200).json(todos);

    } catch (error) {
        console.error("Get todos error:", error);

        res.status(500).json({
            message: "Server error"
        });
    }
};

const updateTodo = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body || {};
        const allowedFields = ["title", "description", "priority", "due_date", "completed"];
        const providedFields = allowedFields.filter((field) =>
            Object.prototype.hasOwnProperty.call(updates, field)
        );

        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({ message: "Todo ID must be a positive integer" });
        }
        if (providedFields.length === 0) {
            return res.status(400).json({ message: "At least one todo field must be provided" });
        }
        if (Object.prototype.hasOwnProperty.call(updates, "title") &&
            (typeof updates.title !== "string" || !updates.title.trim() || updates.title.trim().length > 255)) {
            return res.status(400).json({ message: "Title must be 1-255 characters" });
        }
        if (Object.prototype.hasOwnProperty.call(updates, "description") &&
            updates.description != null &&
            (typeof updates.description !== "string" || updates.description.length > 5000)) {
            return res.status(400).json({ message: "Description must be 5000 characters or fewer" });
        }
        if (Object.prototype.hasOwnProperty.call(updates, "priority") &&
            !["LOW", "MEDIUM", "HIGH"].includes(updates.priority)) {
            return res.status(400).json({ message: "Priority must be LOW, MEDIUM, or HIGH" });
        }
        if (Object.prototype.hasOwnProperty.call(updates, "due_date") &&
            updates.due_date != null && !isValidDateOnly(updates.due_date)) {
            return res.status(400).json({ message: "Due date must be a valid date in YYYY-MM-DD format" });
        }
        if (Object.prototype.hasOwnProperty.call(updates, "completed") &&
            typeof updates.completed !== "boolean") {
            return res.status(400).json({ message: "Completed must be a boolean" });
        }

        const userId = req.user.userId;

        const [todos] = await db.promise().query(
            "SELECT id FROM todos WHERE id = ? AND user_id = ?",
            [id, userId]
        );

        if (todos.length === 0) {
            return res.status(404).json({
                message: "Todo not found"
            });
        }

        const assignments = [];
        const values = [];
        const columns = {
            title: "title",
            description: "description",
            priority: "priority",
            due_date: "due_date"
        };

        providedFields.forEach((field) => {
            if (field === "completed") {
                assignments.push(
                    "completed_at = CASE WHEN ? = 1 THEN CASE WHEN completed = 0 OR completed_at IS NULL THEN CURRENT_TIMESTAMP ELSE completed_at END ELSE NULL END"
                );
                values.push(updates.completed ? 1 : 0);
                assignments.push("completed = ?");
                values.push(updates.completed ? 1 : 0);
                return;
            }

            assignments.push(`${columns[field]} = ?`);
            values.push(field === "title"
                ? updates[field].trim()
                : updates[field] === "" ? null : updates[field]);
        });

        if (assignments.length === 0) {
            return res.status(400).json({ message: "No valid todo fields were provided" });
        }

        await db.promise().query(
            `UPDATE todos SET ${assignments.join(", ")} WHERE id = ? AND user_id = ?`,
            [...values, id, userId]
        );

        res.status(200).json({
            message: "Todo updated successfully"
        });

    } catch (error) {
        console.error("Update todo error:", error);

        res.status(500).json({
            message: "Server error"
        });
    }
};

const deleteTodo = async (req, res) => {
    try {
        const { id } = req.params;
        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({ message: "Todo ID must be a positive integer" });
        }
        const userId = req.user.userId;

        const [result] = await db.promise().query(
            "DELETE FROM todos WHERE id = ? AND user_id = ?",
            [id, userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Todo not found"
            });
        }

        res.status(200).json({
            message: "Todo deleted successfully"
        });

    } catch (error) {
        console.error("Delete todo error:", error);

        res.status(500).json({
            message: "Server error"
        });
    }
};

module.exports = {
  createTodo,
  getTodos,
  updateTodo,
  deleteTodo
};
