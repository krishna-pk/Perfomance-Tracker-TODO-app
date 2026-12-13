const isLocalDevelopment = ["localhost", "127.0.0.1"].includes(window.location.hostname);
const defaultApiUrl = isLocalDevelopment
  ? `${window.location.protocol}//${window.location.hostname}:5000/api`
  : `${window.location.origin}/api`;

window.TODO_API_URL = window.TODO_API_URL || defaultApiUrl;
localStorage.removeItem("token");
