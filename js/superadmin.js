import { URL } from "./constants.js";

const token = localStorage.getItem("token");
const role = (localStorage.getItem("role") || "").toLowerCase();
const total = document.getElementById("total");
const newtotal = document.getElementById("newtotal");




if (!token) {
  window.location.replace("index.html");
} else if (role === "user") {
  window.location.replace("user-dashboard.html");
} else if (role !== "admin" && role !== "superadmin") {
  window.location.replace("index.html");
} else {
  try {
    const user = JSON.parse(localStorage.getItem("user"));
    document.getElementById("userName").textContent = user.userName || user.name || "Admin";
  } catch (error) {
    console.error("Could not read saved user data:", error);
  }
}


function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("role");
  localStorage.removeItem("user");
  window.location.href = "index.html";
}

document.getElementById("logoutBtn").addEventListener("click", logout);



let deleteUser;
let userToDelete = null;

const deleteDialog = document.getElementById("deleteDialog");
const deleteDialogUser = document.getElementById("deleteDialogUser");
const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");

function openDeleteDialog(userId, username) {
  userToDelete = userId;
  deleteDialogUser.textContent = username;
  deleteDialog.showModal();
}

function closeDeleteDialog() {
  userToDelete = null;
  deleteDialog.close();
}

cancelDeleteBtn.addEventListener("click", closeDeleteDialog);
confirmDeleteBtn.addEventListener("click", async () => {
  if (userToDelete === null) return;

  confirmDeleteBtn.disabled = true;

  try {
    const response = await fetch(
      `${URL}/admin/users/${encodeURIComponent(String(userToDelete))}`,
      {
        method: "DELETE",
        credentials: "include",
      }
    );

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.message || "Failed to delete user");
    }

    closeDeleteDialog();
    await fetchTotalUsers();
  } catch (error) {
    console.error("Delete failed:", error);
    alert(error.message || "Failed to delete user");
  } finally {
    confirmDeleteBtn.disabled = false;
  }
});




async function fetchTotalUsers () {
  try {
    const fetchUsers = await fetch(`${URL}/admin/users`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      credentials: "include"
    });

    const data = await fetchUsers.json();
    console.log(data);

    if (!fetchUsers.ok) {
      throw new Error(data.message || "Failed to fetch total users");
    }
    
    const users = Array.isArray(data)
    ? data
      : [data.users, data.result, data.response?.users].find(Array.isArray);
      
      
    if (!users) {
      throw new Error("The response does not contain a list of users");
    }
    
    
    const userCount = data.result;
    total.textContent = userCount;
    newtotal.textContent = userCount;




    


    const htmlTemplate = users.map((user) => {
      const userName = user.userName;
      const userRole = user.role.toLowerCase();
      const userId = user.id ?? user._id ?? user.userId;
      const hasUserId = userId !== null && userId !== undefined && String(userId) !== "";
      
      return `
      <div class="userCard">
      <div class="user-avatar" aria-hidden="true">${userName.trim().toLocaleUpperCase()}</div>
      <h3 class="user-name">${userName}</h3>
      <p class="user-email">${user.email}</p>
          <button type="button">Edit</button>
          <button type="button" class="deleteBtn"${hasUserId ? "" : " disabled"}>Delete</button>
          <select class="roleSelect" aria-label="Role for ${userName}"${hasUserId ? "" : " disabled"}>
          <option value="user"${userRole === "user" ? " selected" : ""}>User</option>
                <option value="admin"${userRole === "admin" ? " selected" : ""}>admin</option>
                <option value="superadmin"${userRole === "superadmin" ? " selected" : ""}>superadmin</option>
                </select>
        </div>
        `;
    }).join("");

    userContainer.innerHTML = htmlTemplate;



deleteUser = document.querySelectorAll(".deleteBtn");

deleteUser.forEach((btn, index) => {
  btn.addEventListener("click", () => {
    const user = users[index];
    const username = btn.closest(".userCard").querySelector(".user-name").textContent;
    openDeleteDialog(user.id ?? user._id ?? user.userId, username);
  });
});




const roleSelects = userContainer.querySelectorAll(".roleSelect");

roleSelects.forEach((select, index) => {
  select.addEventListener("change", async () => {
    const user = users[index];
    const userId = user.id ?? user._id ?? user.userId;
    const previousRole = user.role.toLowerCase();
    const newRole = select.value;

    select.disabled = true;

    try {
      const response = await fetch(
        `${URL}/admin/users/${encodeURIComponent(String(userId))}/role`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ role: newRole }),
        }
      );

      if (!response.ok) {
        const responseText = await response.text();
        let errorMessage = responseText;

        try {
          const data = JSON.parse(responseText);
          errorMessage = data.message || data.error || responseText;
        } catch {
          // Keep the raw response text for non-JSON backend errors.
        }

        throw new Error(
          `Role update failed (HTTP ${response.status})${errorMessage ? `: ${errorMessage}` : ""}`
        );
      }

      user.role = newRole;
    } catch (error) {
      select.value = previousRole;
      console.error("Role update failed:", error);
      alert(error.message || "Failed to update user role");
    } finally {
      select.disabled = false;
    }
  });
});

  } catch (error) {
    console.error('Error fetching or mapping data:', error);
    userContainer.textContent = "Unable to load users. Please try again later.";
  }

}












  const userContainer = document.getElementById("userContainer");
  
  function updateUserAvatars() {
    userContainer.querySelectorAll(".userCard").forEach((card) => {
      const userName = card.querySelector(".user-name");
      if (!userName) return;
  
      let avatar = card.querySelector(".user-avatar");
      if (!avatar) {
        avatar = document.createElement("div");
        avatar.className = "user-avatar";
        avatar.setAttribute("aria-hidden", "true");
        card.insertBefore(avatar, userName);
      }
  
      const initial = userName.textContent.trim().charAt(0).toLocaleUpperCase() || "?";
      if (avatar.textContent !== initial) avatar.textContent = initial;
    });
  }
  
  updateUserAvatars();
  new MutationObserver(updateUserAvatars).observe(userContainer, {
    childList: true,
    characterData: true,
    subtree: true,
  });




fetchTotalUsers();
