
const API_URL = window.TODO_API_URL;

const loginForm = document.getElementById("login-form");

const message = document.getElementById("message");

loginForm.addEventListener("submit", async (e) => {

    e.preventDefault();

    const email = document.getElementById("email").value.trim();

    const password = document.getElementById("password").value;

    try {

        const response = await fetch(`${API_URL}/auth/login`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },
            credentials: "include",

            body: JSON.stringify({
                email,
                password
            })

        });

        const data = await response.json();

        if (!response.ok) {

            message.textContent =
                data.message || "Login failed";

            return;
        }

        localStorage.removeItem("token");

        message.textContent = "Login successful!";

        // Go to Todo app
        setTimeout(() => {

            window.location.href = "index.html";

        }, 500);

    } catch (error) {

        console.error("Login error:", error);

        message.textContent =
            "Unable to connect to the server.";

    }

});