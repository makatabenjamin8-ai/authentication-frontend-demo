import { URL } from "./constants.js";

const resetPasswordForm = document.getElementById("resetPasswordForm");
const message = document.getElementById("message");
const resetPasswordBtn = document.getElementById("resetPasswordBtn");
const token = new URLSearchParams(window.location.search).get("token");
let tokenCofirmed = false;

async function confirmResetToken() {
    if (!token) {
        message.textContent = "This password link is missing its token.";
        return;
    }

    try{
        const response = await fetch(`${URL}/auth/confirmtoken`, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            credentials: "include",
            body: JSON.stringify({ token})
        });
        const data = await response.json();
         
        if (!response.ok) {
            throw new Error(data.message || "This password reset link is invalid or expired.")
        }

        tokenCofirmed = true;
        message.textContent = data.message || "Reset link comfired. Enter your new password.";
        resetPasswordForm.hidden = false;
    }catch (error){
        console.error("Error confirming reset token:", error);
        message.textContent = error.message || "Unable to verify the password reset link.";
    }
}

resetPasswordForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!tokenCofirmed) {
        message.textContent = "Your reset link must be comfirmed before setting a new password.";
        return;
    }

    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (password !== confirmPassword) {
        message.textContent = "The passwords do not match.";
        return;
    }

    message.textContent = "Resetting your password...";
    resetPasswordBtn.disabled = true;

    try {

    const response = await fetch(`${URL}/auth/resetpassword`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ token, password })
    });

    const data = await response.json(); 

    if (!response.ok) {
        throw new Error(data.message || "password reset failed.");
    }

    resetPasswordForm.hidden = true;
    message.textContent = data. message || "Password reset successfully. You can now log in.";
    } catch (error) {
    console.error("Error resetting password:", error)
    message.textContent = error.message ||  "Unable to reset your password.";
    } finally{
    resetPasswordBtn.disabled = false;
    }

});

confirmResetToken();