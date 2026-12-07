import { URL } from "./constants.js";

const resetBtn = document.getElementById("reset-btn");
const message = document.getElementById("message");


resetBtn.addEventListener("click",async(event) => {
    event.preventDefault();
    const email = document.getElementById("email").value;

    resetBtn.disabled = true;
    resetBtn.textContent = "Sending...";

    try {
        const response = await fetch("http://localhost:8000/auth/forgotpassword", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email })

});


    const data = await response.json();
    if (response.ok) throw new Error(data.message || "error sending link");

        message.textContent = data.message;

    }catch (error) {
        console.error(error);
        message.textContent = error.message;
    }finally {
        resetBtn.disabled = false;
        resetBtn.textContent = "Reset Password";    
    }
});

