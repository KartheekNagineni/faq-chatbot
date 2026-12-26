// Locally the backend serves these pages itself. The deployed ones call Render.
const API_BASE = ["localhost", "127.0.0.1"].includes(location.hostname)
  ? ""
  : "https://faq-chatbot-cepk.onrender.com";

// Browsers can block storage, for example inside another site's page. The chat
// still works then, but forgets its state.
function load(storage, key) {
  try {
    return JSON.parse(window[storage].getItem(key));
  } catch {
    return null;
  }
}

function save(storage, key, value) {
  try {
    window[storage].setItem(key, JSON.stringify(value));
  } catch {}
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
}

function currentTheme() {
  return document.documentElement.dataset.theme;
}

applyTheme(
  load("localStorage", "theme") ||
    (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
);

// The store and the chat inside it are two pages. When one changes the theme, the other follows.
addEventListener("storage", (event) => {
  if (event.key === "theme" && event.newValue) applyTheme(JSON.parse(event.newValue));
});
