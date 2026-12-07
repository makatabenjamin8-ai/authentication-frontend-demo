import { URL} from "./constants.js"

const loginForm = document.getElementById("loginForm");

const message = document.getElementById("message");

const loginBtn = document.getElementById("loginBtn");
const passwordInput = document.getElementById("password");
const passwordToggle = document.querySelector(".password-toggle");


loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();
  message.textContent = "LOGGING IN...";
  loginBtn.disabled = true;
  
  try {
    const response = await fetch(`${URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      credentials:"include"
    });

    const data = await response.json();
    
    if (!response.ok) throw new Error(data.message || "LOGIN FAILED");

    const authData = data.response;
    
    const user = authData.user;
    const token = authData.token;
    const role = String(user.role).trim().toLowerCase();

    if (!token || !role) throw new Error("Login response is missing a token or user role");
    
    localStorage.setItem("token", token);
    localStorage.setItem("role", role);
    localStorage.setItem("user", JSON.stringify(user));
    message.textContent = data.message;
    
    if (role === "superadmin") {
      window.location.href = "./superadmin-dashboard.html";
    } else if (role === "admin") {
      window.location.href = "./user-dashboard.html";
    } else if (role === "user") {
      window.location.href = "./user-dashboard.html";
    } else {
      message.textContent = "Unknown user role";
    }
  } catch (error) {
    message.textContent = error.message;
  } finally {
    loginBtn.disabled = false;
  }
});





passwordToggle.addEventListener("click", () => {
  const isPasswordHidden = passwordInput.type === "password";
  passwordInput.type = isPasswordHidden ? "text" : "password";
  passwordToggle.textContent = isPasswordHidden ? "Hide" : "Show";
  passwordToggle.setAttribute("aria-label", `${isPasswordHidden ? "Hide" : "Show"} password`);
  passwordToggle.setAttribute("aria-pressed", String(isPasswordHidden));
});
