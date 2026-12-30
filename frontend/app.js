const HISTORY_LIMIT = 6;
const WAKING_AFTER = 5000;
const WORD_DELAY = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 28;

// In the order of the topics in i18n.js: a parcel, a truck, a way back and a card.
const TOPIC_ICONS = [
  "M3.5 8 12 3.5 20.5 8v8.5L12 21l-8.5-4.5ZM3.5 8l8.5 4.5L20.5 8M12 12.5V21",
  "M2 6h12v10.5H2ZM14 10h4l4 3.5v3h-8M8.5 17.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm11 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
  "M8.5 14 4 9.5 8.5 5M4 9.5h10a5.5 5.5 0 0 1 0 11h-3",
  "M4.5 5h15A2.5 2.5 0 0 1 22 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 16.5v-9A2.5 2.5 0 0 1 4.5 5ZM2 10h20M6 15h4",
];

const params = new URLSearchParams(location.search);
const isEmbedded = params.has("embed");
const $ = (id) => document.getElementById(id);

// Finished messages: { role, content, language } plus, for answers, { id, followups, helpful }.
// "translations" holds the same texts by language, once the customer has switched.
// Not stored: whoever opens the page gets an empty chat.
let messages = [];
let request = null; // AbortController of the answer or translation being written
let language = "en";
let openTopic = null; // index of the topic whose questions are shown

const t = (key) => TEXTS[language][key];

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function button(text, onClick) {
  const node = element("button", "pill", text);
  node.type = "button";
  node.addEventListener("click", onClick);
  return node;
}

function isNearBottom() {
  const el = $("scroller");
  return el.scrollHeight - el.scrollTop - el.clientHeight < 80;
}

function scrollToBottom() {
  $("scroller").scrollTop = $("scroller").scrollHeight;
}

/* ---- Language ---- */

function setLanguage(code) {
  language = code;
  document.documentElement.lang = code;
  document.title = t("name");
  for (const node of document.querySelectorAll("[data-text]")) {
    node.textContent = t(node.dataset.text);
  }
  for (const node of document.querySelectorAll("[data-label]")) {
    const label = t(node.dataset.label);
    node.setAttribute("aria-label", label);
    if (node.tagName === "TEXTAREA") node.placeholder = label;
    else node.title = label;
  }
  renderTopics();
  if (!request) render();
}

/** Shows the topics or, once one is open, its questions. Only a click on a question asks something. */
function renderTopics() {
  const [name, ...questions] = t("topics")[openTopic] ?? [t("headline")];
  $("headline").textContent = name;
  $("topics").classList.toggle("open", openTopic !== null);

  if (openTopic === null) {
    $("topics").replaceChildren(
      ...t("topics").map(([title], i) => {
        const node = element("button");
        node.innerHTML = `<svg viewBox="0 0 24 24"><path d="${TOPIC_ICONS[i]}"/></svg>`;
        node.append(element("b", "", title));
        node.addEventListener("click", () => {
          showTopic(i);
          $("topics").querySelector("button").focus();
        });
        return node;
      })
    );
    return;
  }

  const back = element("button", "back", t("allTopics"));
  back.addEventListener("click", () => {
    const last = openTopic;
    showTopic(null);
    $("topics").children[last].focus();
  });
  $("topics").replaceChildren(
    back,
    ...questions.map((question) => {
      const node = element("button", "", question);
      node.addEventListener("click", () => ask(question));
      return node;
    })
  );
}

function showTopic(index) {
  openTopic = index;
  renderTopics();
}

function firstLanguage() {
  const wanted = [load("localStorage", "language"), params.get("lang"), ...navigator.languages];
  return wanted.map((code) => String(code).slice(0, 2)).find((code) => code in TEXTS) || "en";
}

/* ---- Messages ---- */

function addMessage(role, content) {
  const node = element("div", "message " + role);
  const bubble = element("div", "bubble");
  const text = element("p", "", content);
  text.dir = "auto";
  bubble.append(text);
  node.append(bubble);
  if (role === "assistant") {
    node.insertAdjacentHTML("afterbegin", '<svg class="avatar"><use href="#bag"/></svg>');
  }
  $("messages").append(node);
  return node;
}

function addRating(node, message) {
  const row = element("div", "extras rating");
  if (message.helpful !== undefined) {
    row.textContent = t("thanks");
  } else {
    const rate = (helpful) => async () => {
      message.helpful = helpful;
      row.textContent = t("thanks");
      try {
        const res = await fetch(API_BASE + "/api/feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: message.id, helpful }),
        });
        if (!res.ok) throw new Error("Rating failed with status " + res.status);
      } catch (err) {
        // Offer the buttons again instead of claiming that it was saved.
        console.error(err);
        delete message.helpful;
        row.remove();
        addRating(node, message);
      }
    };
    row.append(element("span", "", t("helpful")), button(t("yes"), rate(true)), button(t("no"), rate(false)));
  }
  node.querySelector(".bubble").after(row);
}

function addFollowups(node, message) {
  const { followups } = shown(message);
  if (!followups?.length) return;
  const row = element("div", "extras followups");
  row.append(...followups.map((question) => button(question, () => ask(question))));
  node.append(row);
}

/** The message's texts in the page's language if there is a translation. */
function shown(message) {
  return message.translations?.[language] ?? message;
}

function render() {
  $("messages").replaceChildren();
  messages.forEach((message, i) => {
    const node = addMessage(message.role, shown(message).content);
    if (message.id) addRating(node, message);
    if (i === messages.length - 1) addFollowups(node, message);
  });
  updateControls();
  if (messages.length) scrollToBottom();
}

function updateControls() {
  const isEmpty = !$("messages").hasChildNodes();
  document.body.classList.toggle("empty", isEmpty);
  $("clear").hidden = isEmpty;
  $("send").disabled = Boolean(request) || !$("question").value.trim();
}

/* ---- Answers ---- */

/** Shows text word by word, however large the pieces it arrives in. */
function wordWriter(target) {
  let waiting = "";
  let isEnding = false;
  let timer = null;
  let onDone;
  const done = new Promise((resolve) => (onDone = resolve));

  function step() {
    const word = waiting.match(/^\s*\S{1,14}/)?.[0] ?? waiting;
    const follow = isNearBottom();
    target.append(word);
    waiting = waiting.slice(word.length);
    if (follow) scrollToBottom();
    timer = waiting ? setTimeout(step, WORD_DELAY) : null;
    if (!waiting && isEnding) onDone();
  }

  return {
    write(text) {
      waiting += text;
      if (!timer) step();
    },
    finish() {
      isEnding = true;
      if (!timer) onDone();
      return done;
    },
    stop() {
      clearTimeout(timer);
    },
  };
}

/** Yields the events the server sends while it writes the answer. */
async function* readEvents(response) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) return;
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split("\n\n");
    buffer = events.pop();
    for (const event of events) yield JSON.parse(event.replace(/^data: /, ""));
  }
}

function showError(question, userNode, node, text) {
  node.className = "message assistant error";
  node.querySelector(".bubble").replaceChildren(element("p", "", text));
  const row = element("div", "extras");
  row.append(
    button(t("retry"), () => {
      if (request) return;
      userNode.remove();
      node.remove();
      ask(question);
    })
  );
  node.append(row);
}

async function ask(question) {
  question = question.trim();
  if (!question || request) return;
  const current = (request = new AbortController());
  const askedIn = language;

  document.querySelectorAll(".followups").forEach((row) => row.remove());
  const userNode = addMessage("user", question);
  const node = addMessage("assistant", "");
  const text = node.querySelector("p");
  const waiting = element("div", "waiting", t("thinking"));
  text.before(waiting);
  node.classList.add("thinking");
  const wakingTimer = setTimeout(() => (waiting.textContent = t("waking")), WAKING_AFTER);
  const writer = wordWriter(text);
  $("messages").setAttribute("aria-busy", "true");
  updateControls();
  scrollToBottom();

  try {
    const res = await fetch(API_BASE + "/api/chat/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question,
        history: messages.slice(-HISTORY_LIMIT).map(({ role, content }) => ({ role, content })),
        // Only a language the customer picked. The page may have guessed the current one.
        language: load("localStorage", "language") ?? undefined,
      }),
      signal: current.signal,
    });
    if (!res.ok) {
      throw Object.assign(new Error("Request failed with status " + res.status), { status: res.status });
    }

    let content = "";
    let result = null;
    for await (const event of readEvents(res)) {
      if (event.error) throw new Error(event.error);
      if (event.text) {
        waiting.remove();
        node.classList.remove("thinking");
        content += event.text;
        writer.write(event.text);
      }
      if (event.done) result = event;
    }
    if (!result) throw new Error("The answer was cut off");
    await writer.finish();
    if (current.signal.aborted) return;

    const { id, followups } = result;
    const answer = { role: "assistant", content, language: result.language, id, followups };
    messages.push({ role: "user", content: question, language: result.question_language }, answer);

    const follow = isNearBottom();
    if (answer.id) addRating(node, answer);
    addFollowups(node, answer);
    if (follow) scrollToBottom();
  } catch (err) {
    writer.stop();
    if (current.signal.aborted) return; // the chat was cleared
    console.error(err);
    showError(question, userNode, node, t(err.status === 429 ? "tooMany" : "failed"));
    scrollToBottom();
  } finally {
    clearTimeout(wakingTimer);
    if (request === current) {
      request = null;
      $("messages").removeAttribute("aria-busy");
      updateControls();
      // The language was switched while this answer was being written.
      if (language !== askedIn && messages.length) translateChat();
    }
  }
}

/* ---- Switching language during a chat ---- */

/** Splits the messages without a translation into requests of a size the server accepts. */
function untranslated() {
  const batches = [];
  let size = Infinity;
  for (const message of [...messages].reverse()) {
    if (message.language === language || message.translations?.[language]) continue;
    // Only the last answer still shows its follow-ups.
    const followups = (message === messages.at(-1) && message.followups) || [];
    const texts = [message.content, ...followups];
    const length = texts.join("").length;
    if (size + length > 2500 || batches.at(-1).flatMap((item) => item.texts).length + texts.length > 20) {
      batches.push([]);
      size = 0;
    }
    batches.at(-1).push({ message, texts });
    size += length;
  }
  return batches;
}

async function translateChat() {
  const batches = untranslated();
  render();
  if (!batches.length) return;

  const current = (request = new AbortController());
  current.isTranslation = true;
  const target = language;
  $("messages").setAttribute("aria-busy", "true");
  $("messages").classList.add("translating");
  updateControls();

  let failed = false;
  try {
    for (const batch of batches) {
      const res = await fetch(API_BASE + "/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: target, texts: batch.flatMap((item) => item.texts) }),
        signal: current.signal,
      });
      if (!res.ok) throw new Error("Translation failed with status " + res.status);
      const { texts } = await res.json();
      for (const item of batch) {
        const [content, ...followups] = texts.splice(0, item.texts.length);
        (item.message.translations ??= {})[target] = { content, followups };
      }
    }
  } catch (err) {
    if (current.signal.aborted) return; // cleared, or switched again
    console.error(err);
    failed = true;
  }
  request = null;
  stopTranslating();
  render();
  if (failed) {
    $("messages").append(element("p", "remark", t("untranslated")));
    scrollToBottom();
  }
}

function stopTranslating() {
  $("messages").classList.remove("translating");
  $("messages").removeAttribute("aria-busy");
}

/* ---- Controls ---- */

$("composer").addEventListener("submit", (event) => {
  event.preventDefault();
  if (request) return;
  const question = $("question").value;
  $("question").value = "";
  ask(question);
});

$("question").addEventListener("input", updateControls);
$("question").addEventListener("keydown", (event) => {
  // Enter also confirms a word in some keyboards, such as Japanese ones.
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    $("composer").requestSubmit();
  }
});

$("clear").addEventListener("click", () => {
  request?.abort();
  request = null;
  messages = [];
  stopTranslating();
  showTopic(null);
  render();
  $("question").focus();
});

$("theme").addEventListener("click", () => {
  applyTheme(currentTheme() === "dark" ? "light" : "dark");
  save("localStorage", "theme", currentTheme());
});

$("language").append(...Object.entries(TEXTS).map(([code, { language }]) => new Option(language, code)));
$("language").addEventListener("change", (event) => {
  if (request?.isTranslation) {
    request.abort();
    request = null;
    stopTranslating();
  }
  setLanguage(event.target.value);
  save("localStorage", "language", language);
  if (!request) translateChat();
});

if (isEmbedded) {
  // widget.js on the store's page listens for this. It says nothing private.
  const close = () => parent.postMessage("faq-chatbot:close", "*");
  $("close").hidden = false;
  $("close").addEventListener("click", close);
  addEventListener("keydown", (event) => event.key === "Escape" && close());
}

setLanguage(firstLanguage());
$("language").value = language;

if (isEmbedded) {
  // A question the customer clicked on the store's page.
  addEventListener("message", ({ source, data }) => {
    if (source !== parent || data?.type !== "faq-chatbot:ask") return;
    const question = String(data.question).slice(0, 500);
    if (!request) return ask(question);
    // Still answering the previous one, so leave this one ready to send.
    $("question").value = question;
    updateControls();
  });
  parent.postMessage("faq-chatbot:ready", "*");
}

// Render's free server sleeps when unused, so start waking it before the first question.
fetch(API_BASE + "/health").catch(() => {});
