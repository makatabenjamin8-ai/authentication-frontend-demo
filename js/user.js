import { URL } from "./constants.js";

async function getUserData() {
  const token = localStorage.getItem("token");
  const role = (localStorage.getItem("role") || "").toLowerCase();

  if (!token) {
    window.location.replace("index.html");
    return;
  }

  if (role === "admin") {
    window.location.replace("admin-dashboard.html");
    return;
  }

  if (role !== "user") {
    window.location.replace("index.html");
    return;
  }

  try {
    const response = await fetch(`${URL}/user/`, {
      method: "GET",
      credentials: "include",
      // headers: {
      //   "Content-Type": "application/json",
      //   Authorization: `Bearer ${token}`,
      // },
    });
    

    if (response.status === 401 || response.status === 403) {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      localStorage.removeItem("user");
      window.location.replace("index.html");
      return;
    }

    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Failed to fetch user data");

    const user = data.user || data.response?.user || {};
    currentUser = user.userName || "";
    currentUserId = user.id || user._id || null;
    document.getElementById("userName").textContent = currentUser;
  } catch (error) {
    const savedUser = JSON.parse(localStorage.getItem("user") || "{}");
    currentUser = savedUser.userName || "";
    currentUserId = savedUser.id || savedUser._id || null;
    document.getElementById("userName").textContent = currentUser;
  }
}

getUserData();

function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("role");
  localStorage.removeItem("user");
  window.location.href = "index.html";
}

document.getElementById("logoutBtn").addEventListener("click", logout);




let currentUser = "";
let currentUserId = null;
const chatLauncher = document.getElementById("chatLauncher");
const chatPanel = document.getElementById("chatPanel");
const chatClose = document.getElementById("chatClose");
const chatStatus = document.getElementById("chatStatus");
const chatTitle = document.getElementById("chatTitle");
const chatMessages = document.getElementById("chatMessages");
const chatUsers = document.getElementById("chatUsers");
const onlineUserCount = document.getElementById("onlineUserCount");
const chatEveryone = document.getElementById("chatEveryone");
const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const chatSend = document.getElementById("chatSend");
const chatSendError = document.getElementById("chatSendError");
let socket;
let selectedUser = null;
let activeUsers = [];
const privateConversation = new Map();
const publicMessages = [];

function setChatStatus(text, state) {
  chatStatus.textContent = text;
  chatStatus.classList.toggle("is-connected", state === "connected");
  chatStatus.classList.toggle("is-error", state === "error");
}


function appendChatMessage({userName, message}) {
  const item = document.createElement("li");
  item.className = "chat-message";
  const sender = document.createElement("div");
  sender.className = "chat-message-user";
  sender.textContent = userName;
  const text = document.createElement("div");
  text.className = "chat-message-text";
  text.textContent = message;
  item.append(sender);  
  item.append(text);
  chatMessages.appendChild(item);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}


function showEmptyConversation(text) {
  const emptyState = document.createElement("li");
  emptyState.className = "chat-empty";
  emptyState.textContent = text;
  chatMessages.appendChild(emptyState);
}


function renderConversation() {
  chatMessages.replaceChildren();

  if (!selectedUser) {
    chatTitle.textContent = "Everyone";
    chatInput.placeholder = "Message everyone...";
    if (publicMessages.length === 0) {
      showEmptyConversation("No messages yet. Start the conversation!");
    } else {
      publicMessages.forEach(appendChatMessage);
    }
    return;
  }


  chatTitle.textContent = selectedUser.userName;
  chatInput.placeholder = `Message ${selectedUser.userName}...`;
  const message = privateConversation.get(String(selectedUser.id)) || [];
  if (message.length === 0) {
    showEmptyConversation(`No messages yet with ${selectedUser.userName}. Start the conversation!`);
  } else {
    message.forEach(appendChatMessage);
  }
}

function openConversation(user) {
  selectedUser = user;
  chatEveryone.classList.remove("is-selected");
  chatEveryone.setAttribute("aria-pressed", "false");
  renderConversation();
  updateActiveUsers(activeUsers);
}

function openPublicChat() {
  selectedUser = null;
  chatEveryone.classList.add("is-selected");
  chatEveryone.setAttribute("aria-pressed", "true");
  renderConversation();
  updateActiveUsers(activeUsers);
}


function addPrivateMessage(message, senderName, conversationUserId) {
  const userId = String(conversationUserId);
  if (!userId || userId === "undefined" || userId === "null") return;
  
  const messages = privateConversation.get(userId) || [];
  messages.push({ userName: senderName, message: message.message });
  privateConversation.set(userId, messages);

  if (selectedUser && String(selectedUser.id) === userId) {
    renderConversation();
  }
}

function updateActiveUsers(payload) {
  const users = Array.isArray(payload)
    ? payload
    : payload && Array.isArray(payload.users)
      ? payload.users
      : null;

  if (!users) {
    console.error("Received an invalid active users payload.");
    return;
  }

  activeUsers = users
    .filter((user) => user && typeof user === "object")
    .map((user) => ({
      ...user,
      id: user.id ?? user.userId ?? user._id ?? user.socketId,
      userName: user.userName ?? user.username ?? user.name ?? "Online user",
    }));

  chatUsers.replaceChildren();
  onlineUserCount.textContent = String(activeUsers.length);

  if (activeUsers.length === 0) {
    const emptyState = document.createElement("li")
    emptyState.className = "chat-user-empty";
    emptyState.textContent = "No users online";
    chatUsers.appendChild(emptyState);
    return;
  }

  activeUsers.forEach((user) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    const isCurrentUser = (
      (currentUserId !== null && String(user.id) === String(currentUserId))
      || (currentUser && user.userName === currentUser)
    );
    const hasUserId = user.id !== undefined && user.id !== null;

    button.type = "button";
    button.className = "chat-user-button";
    button.textContent = `${user.userName}${user.connection > 1 ? ` · ${user.connection} tabs` : ""}`;
    button.disabled = Boolean(isCurrentUser || !hasUserId);
    button.setAttribute(
      "aria-pressed",
      String(Boolean(selectedUser && String(selectedUser.id) === String(user.id)))
    );

    if (selectedUser && String(selectedUser.id) === String(user.id)) {
      button.classList.add("is-selected");
    }

    button.addEventListener("click", ()=> openConversation(user));
    item.appendChild(button);
    chatUsers.appendChild(item);
  });
}

if (typeof window.io !== "function") {
    setChatStatus("Chat is unavailable", "error");
} else {
  socket = window.io( `${URL}` , {
  withCredentials: true
});

socket.on("connect", () => {
  setChatStatus("connected", "connected")
  chatSend.disabled = false;    
});

socket.on("connect_error", (error) => {
  setChatStatus(error.message || "Could not connect", "error");
  chatSend.disabled = true;
});

socket.on("disconnect", () => {
  setChatStatus("Disconnected", "error");
  chatSend.disabled = true;
});

socket.on("chat message", (message) => {
  if(
  message
  && typeof message.userName === "string"
  && typeof message.message === "string"
  && message.message.trim()
  ) {
    publicMessages.push({ userName: message.userName, message: message.message });
    if (!selectedUser) renderConversation();
  }
});

  socket.on("active users", updateActiveUsers);

  socket.on("private message", (message) => {
    if(
    !message
    || typeof message.senderId !== "string"
    || typeof message.senderName !== "string"
    || typeof message.recipentId !== "string"
    || !message.message.trim()
    ) return;

    addPrivateMessage(message, message.senderName, message.senderId);
  });
}

chatLauncher.addEventListener("click", () => {
  if (!chatPanel.hidden)  {
  closeChat();
  return;
  }
  
  chatPanel.hidden = false;
  chatLauncher.setAttribute("aria-expanded", "true");
  chatLauncher.setAttribute("aria-label", "Close chat");
  chatInput.focus();
});

function closeChat() {
  chatPanel.hidden = true;
  chatLauncher.setAttribute("aria-expanded", "false");
  chatLauncher.setAttribute("aria-label", "Open chat");
  chatLauncher.focus();
}

chatClose.addEventListener("click", closeChat);
chatEveryone.addEventListener("click", openPublicChat);

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const message = chatInput.value.trim();
  if (!message || !socket || !socket.connected) return;
  chatSendError.hidden = true;

  if (!selectedUser) {
    socket.emit("chat message", { message });
    chatInput.value = "";
    chatInput.focus();
    return;
  }

  const recipient = selectedUser;
  socket.emit("private message", { 
  recipientId: recipient.id,
  message 
  }, (result) => {
    chatSend.disabled = !socket.connected;
    if (!result || result.error) {
      chatSendError.textContent = result && result.error
       ? result.error
       : "could not send private message. Please try again.";
      chatSendError.hidden = false;    
      return;
    }

    if (result.message) {
      addPrivateMessage(
      result.message,
      result.message.senderName || currentUser || "You",
      recipient.id
      );
    }

    if (selectedUser && String(selectedUser.id) === String(recipient.id)) {
      chatInput.value = "";
      chatInput.focus();
    }

  });
});
