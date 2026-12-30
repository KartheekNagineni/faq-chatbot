// Adds the chat to any website:
//   <script src="https://resilient-lolly-285ab4.netlify.app/widget.js" async></script>
// A click on an element with data-chat-question="..." opens the chat and asks that.
// A click on an element with data-chat-open opens it without asking anything.
(() => {
  const chatUrl = new URL("chat.html", document.currentScript.src);
  chatUrl.searchParams.set("embed", "1");
  if (document.documentElement.lang) chatUrl.searchParams.set("lang", document.documentElement.lang);

  // A shadow root keeps the store's styles and the widget's apart.
  const host = document.createElement("div");
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <style>
      button {
        position: fixed; right: 20px; bottom: 20px; z-index: 2147483647;
        width: 60px; height: 60px; padding: 0; border: 0; border-radius: 50%;
        display: grid; place-items: center; cursor: pointer;
        background: #0a6b50; color: #fff; box-shadow: 0 6px 20px rgb(0 0 0 / 0.25);
      }
      button:hover { background: #08563f; }
      button:focus-visible { outline: 3px solid #ffc24b; outline-offset: 2px; }
      svg { width: 28px; height: 28px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
      iframe {
        position: fixed; right: 20px; bottom: 92px; z-index: 2147483647;
        width: 400px; height: min(640px, calc(100vh - 112px));
        border: 0; border-radius: 18px; box-shadow: 0 16px 50px rgb(0 0 0 / 0.3);
      }
      [hidden] { display: none; }
      @media (max-width: 480px), (max-height: 480px) {
        iframe { inset: 0; width: 100%; height: 100%; border-radius: 0; }
      }
    </style>
    <button type="button" aria-label="Chat with us" aria-expanded="false">
      <svg viewBox="0 0 24 24"><path d="M21 11.5a8.5 8.5 0 0 1-12.3 7.6L3 21l1.9-5.7A8.5 8.5 0 1 1 21 11.5Z"/></svg>
    </button>`;
  const button = root.querySelector("button");
  let frame = null;
  let isReady = false;
  let question = null; // waits here until the chat has loaded

  function toggle(isOpen) {
    if (isOpen && !frame) {
      // Loaded on the first click, so the widget does not slow the store down.
      frame = document.createElement("iframe");
      frame.title = "Chat with us";
      frame.src = chatUrl.href;
      root.append(frame);
    }
    frame.hidden = !isOpen;
    button.setAttribute("aria-expanded", String(isOpen));
    (isOpen ? frame : button).focus();
  }

  function sendQuestion() {
    if (!isReady || !question) return;
    frame.contentWindow.postMessage({ type: "faq-chatbot:ask", question }, chatUrl.origin);
    question = null;
  }

  button.addEventListener("click", () => toggle(!frame || frame.hidden));
  addEventListener("message", (event) => {
    if (!frame || event.source !== frame.contentWindow) return;
    if (event.data === "faq-chatbot:close") toggle(false);
    if (event.data === "faq-chatbot:ready") {
      isReady = true;
      sendQuestion();
    }
  });
  document.addEventListener("click", (event) => {
    if (event.target.closest?.("[data-chat-open]")) return toggle(true);
    const asker = event.target.closest?.("[data-chat-question]");
    if (!asker) return;
    question = asker.dataset.chatQuestion;
    toggle(true);
    sendQuestion();
  });

  const add = () => document.body.append(host);
  if (document.body) add();
  else addEventListener("DOMContentLoaded", add);
})();
