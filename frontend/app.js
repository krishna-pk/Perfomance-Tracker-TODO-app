const API_URL = window.TODO_API_URL;

// Get elements
const todoForm = document.querySelector("form");
const todoInput = document.getElementById("todo-input");
const todoListUL = document.getElementById("todo-list");
const priorityInput = document.getElementById("priority-input");

loadTodos();

document.getElementById("logout-btn").addEventListener("click", async () => {
  try {
    const response = await fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      credentials: "include",
    });
    if (!response.ok) {
      throw new Error(`Logout failed with status ${response.status}`);
    }
    window.location.href = "login.html";
  } catch (error) {
    console.error("Logout error:", error);
    alert("Could not log out. Please check your connection and try again.");
  }
});

// ===============================
// ADD TODO
// ===============================

todoForm.addEventListener("submit", async function (e) {
  e.preventDefault();

  const todoText = todoInput.value.trim();

  if (todoText.length === 0) {
    return;
  }

  try {
    const response = await fetch(`${API_URL}/todos`, {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",

      body: JSON.stringify({
        title: todoText,
        description: "",
        priority: priorityInput.value,
        due_date: null,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401) {
        window.location.href = "login.html";
        return;
      }
      alert(data.message || "Failed to add todo");
      return;
    }

    todoInput.value = "";
    priorityInput.value = "MEDIUM";

    loadTodos();
  } catch (error) {
    console.error("Add todo error:", error);
  }
});

// ===============================
// GET TODOS
// ===============================

async function loadTodos() {
  try {
    const response = await fetch(`${API_URL}/todos`, {
      method: "GET",
      credentials: "include",
    });

    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401) {
        window.location.href = "login.html";
        return;
      }
      alert(data.message || "Failed to load todos");
      return;
    }

    updateTodoList(data);
  } catch (error) {
    console.error("Load todos error:", error);
  }
}

// ===============================
// DISPLAY TODOS
// ===============================

function updateTodoList(todos) {
  todoListUL.innerHTML = "";

  todos.forEach((todo) => {
    const todoItem = createTodoItem(todo);

    todoListUL.append(todoItem);
  });
}

// ===============================
// CREATE TODO ELEMENT
// ===============================

function createTodoItem(todo) {
  const todoLI = document.createElement("li");
  todoLI.className = "todo";
  todoLI.innerHTML = `
        <input type="checkbox">

        <label class="custom-checkbox">
            <svg
                fill="transparent"
                xmlns="http://www.w3.org/2000/svg"
                height="24px"
                viewBox="0 -960 960 960"
                width="24px">

                <path d="M382-240 154-468l57-57 171 171 367-367 57 57-424 424Z"/>
            </svg>
        </label>

        <label class="todo-text">
        </label>
        <span class="priority"></span>

        <button class="delete-button">

            <svg
                fill="var(--secondary-color)"
                xmlns="http://www.w3.org/2000/svg"
                height="24px"
                viewBox="0 -960 960 960"
                width="24px">

                <path d="M280-120q-33 0-56.5-23.5T200-200v-520h-40v-80h200v-40h240v40h200v80h-40v520q0 33-23.5 56.5T680-120H280Zm400-600H280v520h400v-520ZM360-280h80v-360h-80v360Zm160 0h80v-360h-80v360ZM280-720v520-520Z"/>

            </svg>

        </button>
    `;

  const checkbox = todoLI.querySelector("input");
  checkbox.id = `todo-${todo.id}`;
  todoLI.querySelector(".custom-checkbox").htmlFor = checkbox.id;
  const title = todoLI.querySelector(".todo-text");
  title.htmlFor = checkbox.id;
  title.textContent = todo.title;
  const priority = typeof todo.priority === "string" ? todo.priority : "MEDIUM";
  const priorityElement = todoLI.querySelector(".priority");
  priorityElement.classList.add(`priority-${priority.toLowerCase()}`);
  priorityElement.textContent = priority;

  // ===============================
  // CHECKBOX
  // ===============================

  checkbox.checked = todo.completed === 1 || todo.completed === true;

  checkbox.addEventListener("change", () => {
    updateTodoStatus(todo, checkbox);
  });

  // ===============================
  // DELETE
  // ===============================

  const deleteButton = todoLI.querySelector(".delete-button");

  deleteButton.addEventListener("click", () => {
    deleteTodo(todo.id);
  });

  return todoLI;
}

// ===============================
// UPDATE TODO STATUS
// ===============================

async function updateTodoStatus(todo, checkbox) {
  const completed = checkbox.checked;
  try {
    const response = await fetch(`${API_URL}/todos/${todo.id}`, {
      method: "PATCH",

      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",

      body: JSON.stringify({
        completed,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401) {
        window.location.href = "login.html";
        return;
      }
      checkbox.checked = !completed;
      alert(data.message || "Failed to update todo");

      return;
    }

    loadTodos();
  } catch (error) {
    checkbox.checked = !completed;
    console.error("Update todo error:", error);
  }
}

// ===============================
// DELETE TODO
// ===============================

async function deleteTodo(todoId) {
  try {
    const response = await fetch(`${API_URL}/todos/${todoId}`, {
      method: "DELETE",
      credentials: "include",
    });

    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401) {
        window.location.href = "login.html";
        return;
      }
      alert(data.message || "Failed to delete todo");

      return;
    }

    loadTodos();
  } catch (error) {
    console.error("Delete todo error:", error);
  }
}
