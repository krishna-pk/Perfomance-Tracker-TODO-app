const API_URL = window.TODO_API_URL;

const registerForm = document.getElementById("register-form");

const message = document.getElementById("message");


registerForm.addEventListener("submit", async (e) => {

    e.preventDefault();

    const name = document.getElementById("name").value.trim();

    const email = document.getElementById("email").value.trim();

    const password = document.getElementById("password").value;


    try {

        const response = await fetch(`${API_URL}/auth/register`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },
            credentials: "include",

            body: JSON.stringify({
                name,
                email,
                password
            })

        });


        const data = await response.json();


        if (!response.ok) {

            message.textContent = data.message || "Registration failed";

            return;
        }


        message.textContent = "Registration successful!";

        registerForm.reset();


        setTimeout(() => {

            window.location.href = "login.html";

        }, 1000);


    } catch (error) {

        console.error("Registration error:", error);

        message.textContent =
            "Unable to connect to the server.";

    }

});