
const isLocalDevelopment = ["localhost", "127.0.0.1"].includes(
    window.location.hostname
);

const defaultApiUrl = isLocalDevelopment
    ? `${window.location.protocol}//${window.location.hostname}:5000/api`
    : "https://perfomance-tracker-todo-app-backend.onrender.com/api";

window.TODO_API_URL = window.TODO_API_URL || defaultApiUrl;

localStorage.removeItem("token");
