// Locally the backend serves this page itself. The deployed page calls Render.
const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
const API_URL = (isLocal ? "" : "https://faq-chatbot-cepk.onrender.com") + "/api/chat";
const HISTORY_LIMIT = 6;
const chatHistory = [];
let isSending = false;

function getTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function addBotMessage(text) {
  const messages = document.getElementById("messages");
  const row = document.createElement("div");
  row.className = "msg-row bot";
  row.innerHTML =
    '<div class="avatar-sm">🛒</div>' +
    '<div class="msg-col">' +
      '<div class="bubble bot"></div>' +
      '<div class="msg-time">' + getTime() + '</div>' +
    '</div>';
  row.querySelector(".bubble").textContent = text;
  messages.appendChild(row);
  messages.scrollTop = messages.scrollHeight;
  return row;
}

function addUserMessage(text) {
  const messages = document.getElementById("messages");
  const row = document.createElement("div");
  row.className = "msg-row user";
  row.innerHTML =
    '<div class="msg-col">' +
      '<div class="bubble user"></div>' +
      '<div class="msg-time">' + getTime() + '</div>' +
    '</div>';
  row.querySelector(".bubble").textContent = text;
  messages.appendChild(row);
  messages.scrollTop = messages.scrollHeight;
}

function showTyping() {
  const messages = document.getElementById("messages");
  const row = document.createElement("div");
  row.className = "msg-row bot";
  row.innerHTML =
    '<div class="avatar-sm">🛒</div>' +
    '<div class="msg-col">' +
      '<div class="bubble typing">' +
        '<div class="dots"><span></span><span></span><span></span></div>' +
      '</div>' +
    '</div>';
  messages.appendChild(row);
  messages.scrollTop = messages.scrollHeight;
  return row;
}

async function sendMessage() {
  const input = document.getElementById("userInput");
  const btn = document.getElementById("sendBtn");
  const question = input.value.trim();
  if (!question || isSending) return;

  document.getElementById("chips").style.display = "none";
  addUserMessage(question);
  input.value = "";
  isSending = true;
  btn.disabled = true;

  const typingEl = showTyping();

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: question, history: chatHistory.slice(-HISTORY_LIMIT) })
    });
    if (!res.ok) throw new Error("Request failed with status " + res.status);
    const data = await res.json();
    typingEl.remove();
    addBotMessage(data.answer);
    chatHistory.push(
      { role: "user", content: question },
      { role: "assistant", content: data.answer }
    );
  } catch (err) {
    console.error(err);
    typingEl.remove();
    addBotMessage("Sorry, I could not get an answer right now. Please try again in a moment.");
  } finally {
    isSending = false;
    btn.disabled = false;
    input.focus();
  }
}

function ask(question) {
  document.getElementById("userInput").value = question;
  sendMessage();
}
