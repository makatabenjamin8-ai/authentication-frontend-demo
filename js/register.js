import { URL } from "./constants.js";

const registerForm = document.getElementById("registerForm");
const registerMessage = document.getElementById("registerMessage");
const registerBtn = document.getElementById("registerBtn");
const passwordInput = document.getElementById("password");
const passwordToggle = document.querySelector(".password-toggle");


passwordToggle.addEventListener("click", () => {
  const isPasswordHidden = passwordInput.type === "password";
  passwordInput.type = isPasswordHidden ? "text" : "password";
  passwordToggle.textContent = isPasswordHidden ? "Hide" : "Show";
  passwordToggle.setAttribute("aria-label", `${isPasswordHidden ? "Hide" : "Show"} password`);
  passwordToggle.setAttribute("aria-pressed", String(isPasswordHidden));
});











registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();


  const formData = new FormData(registerForm);
  const ageValue = String(formData.get("age")).trim();
  const userData = {
    userName: String(formData.get("username")).trim(),
    fullName: String(formData.get("fullname")).trim(),
    email: String(formData.get("email")).trim(),
    password: String(formData.get("password")),
    phone: String(formData.get("phone")).trim(),
    gender: String(formData.get("gender")),
    address: String(formData.get("address")).trim(),
    age: Number(ageValue),
  };

  registerMessage.textContent = "Creating your account...";
  registerBtn.disabled = true;
  


  try {
    const response = await fetch(`${URL}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userData),
    });

    const data = await response.json();
  
    
    if (!response.ok) {
      throw new Error(data.message || "Unable to create your account");
    }

    if (typeof data.token !== "string" || !data.token) {
      throw new Error("The server response did not include an authentication token");
    }

    localStorage.setItem("token", data.token);
    localStorage.setItem("role", "user");
    localStorage.setItem("user", JSON.stringify({
      userName: userData.userName,
      fullName: userData.fullName,
      email: userData.email,
    }));
    
    localStorage.removeItem("auth_token");
    window.location.href = "./user-dashboard.html";

  } catch (error) {
    registerMessage.textContent =
      error instanceof Error ? error.message : "Unable to create your account";
    } finally {
      registerBtn.disabled = false;
    }





});