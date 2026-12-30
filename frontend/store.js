const GIFT_WRAP = 4;
const MAX_QUANTITY = 9;

const $ = (id) => document.getElementById(id);
const euros = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", minimumFractionDigits: 0 });
const findProduct = (id) => PRODUCTS.find((product) => product.id === id);

// Lines of { id, color, quantity }. Lines for bags the shop no longer has are dropped.
let cart = (load("localStorage", "cart") || []).filter((line) => findProduct(line.id)?.colors.includes(line.color));
let saved = (load("localStorage", "saved") || []).filter(findProduct);
let giftWrap = false;
let type = "All";
let pick = load("localStorage", "color");
if (!Object.hasOwn(COLORS, pick)) pick = "Chili";
let shown = {}; // the color each card shows, once a visitor has chosen one there

/** The markup below only holds texts from products.js and drawings.js, never anything a visitor typed. */
function drawing(product, color) {
  return `<svg class="bag" viewBox="0 0 200 220" style="--c: ${COLORS[color]}" aria-hidden="true">${DRAWINGS[product.id]}</svg>`;
}

/* ---- Shop ---- */

const colorOf = (product) => shown[product.id] || (product.colors.includes(pick) ? pick : product.colors[0]);

function renderColors() {
  $("colors").innerHTML = Object.keys(COLORS)
    .map((color) => `<button type="button" data-pick="${color}" aria-pressed="${color === pick}" style="--c: ${COLORS[color]}">${color}</button>`)
    .join("");
}

/** Hangs every bag that comes in the picked color on the rail. */
function renderRail() {
  document.documentElement.style.setProperty("--pick", COLORS[pick]);
  $("rail").innerHTML = PRODUCTS
    .filter((product) => product.colors.includes(pick))
    .map((product) => `
      <li>
        <button type="button" data-open="${product.id}">
          ${drawing(product, pick)}
          <b>${product.name}</b>
          <span>${euros.format(product.price)}</span>
        </button>
      </li>`)
    .join("");
  $("rail").scrollLeft = 0;
}

function renderFilters() {
  const types = ["All", ...new Set(PRODUCTS.map((product) => product.type))];
  $("filters").innerHTML = [...types, "Saved"]
    .map((name) => `<button type="button" data-type="${name}" aria-pressed="${name === type}">${name}</button>`)
    .join("");
  showSavedCount();
}

function showSavedCount() {
  $("filters").lastElementChild.textContent = saved.length ? `Saved (${saved.length})` : "Saved";
}

const liters = (product) => Number(product.details.match(/(\d+) liters/)?.[1] || 0);
const ORDERS = {
  cheap: (a, b) => a.price - b.price,
  expensive: (a, b) => b.price - a.price,
  big: (a, b) => liters(b) - liters(a),
};

/** The bags that fit the type and hold every word of the search. */
function visibleProducts() {
  const words = $("search").value.toLowerCase().split(/\s+/).filter(Boolean);
  const found = PRODUCTS.filter((product) => {
    const text = [product.name, product.type, product.about, product.details, ...product.colors].join(" ").toLowerCase();
    const fits = type === "All" || product.type === type || (type === "Saved" && saved.includes(product.id));
    return fits && words.every((word) => text.includes(word));
  });
  const order = ORDERS[$("sort").value];
  return order ? found.sort(order) : found;
}

function card(product) {
  const color = colorOf(product);
  return `
    <li data-card="${product.id}">
      <span class="shelf" style="--c: ${COLORS[color]}">${drawing(product, color)}</span>
      <button type="button" class="name" data-open="${product.id}">${product.name}</button>
      <span class="price">${euros.format(product.price)}</span>
      <span class="dots" role="group" aria-label="Color of ${product.name}">
        ${product.colors
          .map((name) => `<button type="button" data-show="${name}" aria-label="${name}" title="${name}" aria-pressed="${name === color}" style="--c: ${COLORS[name]}"></button>`)
          .join("")}
      </span>
      <button type="button" class="heart" data-save aria-label="Save ${product.name}" aria-pressed="${saved.includes(product.id)}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500 4.200 12.800a4.900 4.900 0 0 1 7-6.900l.8.800.8-.800a4.900 4.900 0 0 1 7 6.900Z"/></svg>
      </button>
      <button type="button" class="add" data-add aria-label="Add ${product.name} to cart">Add</button>
    </li>`;
}

function renderProducts() {
  const products = visibleProducts();
  $("products").innerHTML = products.map(card).join("");
  const nothingSaved = type === "Saved" && !saved.length;
  $("nothing-saved").hidden = !nothingSaved;
  $("no-products").hidden = products.length > 0 || nothingSaved;
}

/** Stands all bags in a row, from small to big, at the same scale. --cm is the size of a centimeter. */
function renderLineup() {
  const bags = [...PRODUCTS].sort((a, b) => liters(a) - liters(b)).map((product) => {
    const centimeters = parseInt(product.details);
    const width = (centimeters * 200) / BODY_WIDTHS[product.id];
    return `
      <li>
        <button type="button" data-open="${product.id}" style="--width: ${width.toFixed(1)}">
          ${drawing(product, colorOf(product)).replace("<svg", `<svg preserveAspectRatio="xMidYMax"`)}
          <b>${product.name}</b>
          <span>${product.details.match(/(\d+ to )?\d+ liters/)?.[0] || `${centimeters} cm wide`}</span>
        </button>
      </li>`;
  });
  // The laptop is 36 cm wide.
  $("lineup").innerHTML = `
    <li class="laptop" style="--width: 40">
      <svg viewBox="0 0 200 140" preserveAspectRatio="xMidYMax" aria-hidden="true"><rect x="16" y="4" width="168" height="118" rx="8"/><path d="M4 134h192"/></svg>
      <b>Laptop</b>
      <span>36 cm wide</span>
    </li>${bags.join("")}`;
}

let toastTimer;
function showToast(text) {
  $("toast").innerHTML = `<span></span><button type="button">View cart</button>`;
  $("toast").firstChild.textContent = text;
  $("toast").lastChild.addEventListener("click", () => {
    $("toast").replaceChildren();
    openCart();
  });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").replaceChildren(), 6000);
}

/* ---- One bag ---- */

function openProduct(id) {
  const product = findProduct(id);
  const dialog = $("product");
  const firstColor = colorOf(product);
  dialog.innerHTML = `
    <button type="button" class="close" data-close aria-label="Close">×</button>
    <div class="shelf"></div>
    <form class="info">
      <h2 id="product-name">${product.name}</h2>
      <p class="price">${euros.format(product.price)}</p>
      <p>${product.about}</p>
      <p class="details">${product.details}</p>
      <fieldset>
        <legend>Color: <span></span></legend>
        ${product.colors
          .map((color) => `<input type="radio" name="color" value="${color}" aria-label="${color}" style="--c: ${COLORS[color]}" ${color === firstColor ? "checked" : ""}>`)
          .join("")}
      </fieldset>
      <button class="primary">Add to cart</button>
      <button type="button" class="link" id="copy-link">Copy a link to this bag</button>
      <div class="ask">
        <p>Ask the assistant</p>
        <button type="button" data-chat-question="What can I carry in the ${product.name}?">What can I carry in it?</button>
        <button type="button" data-chat-question="Can I return a product if I changed my mind?">Can I return it if I change my mind?</button>
        <button type="button" data-chat-question="Do you offer gift wrapping services?">Do you offer gift wrapping?</button>
      </div>
    </form>`;

  const form = dialog.querySelector("form");
  const showColor = () => {
    const color = form.elements.color.value;
    const shelf = dialog.querySelector(".shelf");
    shelf.style.setProperty("--c", COLORS[color]);
    shelf.innerHTML = drawing(product, color);
    form.querySelector("legend span").textContent = color;
  };
  form.addEventListener("change", showColor);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    addToCart(id, form.elements.color.value);
    dialog.close();
    openCart();
  });
  $("copy-link").addEventListener("click", async (event) => {
    const button = event.target;
    try {
      await navigator.clipboard.writeText(location.href);
      button.textContent = "Link copied";
    } catch {
      button.textContent = "Copy the address from your browser's address bar";
    }
  });
  showColor();
  // The address names the open bag, so it can be shared.
  history.replaceState(null, "", `#${id}`);
  if (!dialog.open) dialog.showModal();
}

$("product").addEventListener("close", () => {
  history.replaceState(null, "", location.pathname + location.search);
});

/** Opens the bag that the address names, if it names one. */
function openLinkedProduct() {
  const id = location.hash.slice(1);
  if (findProduct(id)) openProduct(id);
}

/* ---- Cart ---- */

function addToCart(id, color) {
  const line = cart.find((line) => line.id === id && line.color === color);
  if (line) line.quantity = Math.min(line.quantity + 1, MAX_QUANTITY);
  else cart.push({ id, color, quantity: 1 });
  cartChanged();
}

function cartChanged() {
  save("localStorage", "cart", cart);
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  $("cart-count").textContent = count;
  $("open-cart").setAttribute("aria-label", `Cart, ${count} ${count === 1 ? "item" : "items"}`);
}

function renderCart() {
  const subtotal = cart.reduce((sum, line) => sum + findProduct(line.id).price * line.quantity, 0);
  const lines = cart.map((line, i) => {
    const product = findProduct(line.id);
    const name = `${product.name}, ${line.color}`;
    return `
      <li>
        <span class="shelf" style="--c: ${COLORS[line.color]}">${drawing(product, line.color)}</span>
        <div>
          <b>${product.name}</b>
          <span>${line.color}</span>
          <div class="quantity">
            <button type="button" data-line="${i}" data-change="-1" aria-label="One fewer: ${name}">−</button>
            <output>${line.quantity}</output>
            <button type="button" data-line="${i}" data-change="1" aria-label="One more: ${name}" ${line.quantity === MAX_QUANTITY ? "disabled" : ""}>+</button>
          </div>
        </div>
        <b>${euros.format(product.price * line.quantity)}</b>
      </li>`;
  });

  $("cart").innerHTML = `
    <header>
      <h2 id="cart-title">Your cart</h2>
      <button type="button" class="close" data-close aria-label="Close">×</button>
    </header>
    ${cart.length
      ? `<ul class="lines">${lines.join("")}</ul>
        <div class="summary">
          <label><input type="checkbox" id="gift-wrap" ${giftWrap ? "checked" : ""}> Gift wrapping <span>${euros.format(GIFT_WRAP)}</span></label>
          <p class="total">Total before shipping <b>${euros.format(subtotal + (giftWrap ? GIFT_WRAP : 0))}</b></p>
          <button type="button" class="primary" id="checkout">Check out</button>
          <button type="button" class="link" data-chat-question="What payment methods do you accept?">How can I pay?</button>
        </div>`
      : `<div class="note">
          <p>Your cart is empty.</p>
          <button type="button" class="primary" data-close>Look at the bags</button>
        </div>`}`;
}

function openCart() {
  renderCart();
  $("cart").showModal();
}

function showCheckout() {
  $("cart").querySelector("#cart-title").textContent = "The demo ends here";
  $("cart").querySelector(".lines").remove();
  const note = document.createElement("div");
  note.className = "note";
  note.innerHTML = `
    <p>In a real shop, you would now enter your address and pay. Nothing was ordered or charged, and your cart is still saved.</p>
    <button type="button" class="primary" data-close>Keep looking around</button>`;
  $("cart").querySelector(".summary").replaceWith(note);
  note.querySelector("button").focus();
}

$("cart").addEventListener("change", (event) => {
  if (event.target.id !== "gift-wrap") return;
  giftWrap = event.target.checked;
  renderCart();
  $("gift-wrap").focus();
});

$("cart").addEventListener("click", (event) => {
  if (event.target.id === "checkout") return showCheckout();
  const { line, change } = event.target.dataset;
  if (!change) return;
  cart[line].quantity += Number(change);
  cart = cart.filter(({ quantity }) => quantity > 0);
  cartChanged();
  renderCart();
  // Drawing the cart again removed the button that had the focus.
  const again = $("cart").querySelector(`[data-line="${line}"][data-change="${change}"]:enabled`);
  (again || $("cart").querySelector("[data-close]")).focus();
});

/* ---- Clicks ---- */

document.addEventListener("click", (event) => {
  const target = event.target;
  const dialog = target.closest("dialog");
  // A click on the dialog itself is a click on the shade around it.
  // For a question, widget.js opens the chat, which a dialog would cover.
  if (dialog && (target === dialog || target.closest("[data-close], [data-chat-question]"))) dialog.close();

  const opener = target.closest("[data-open]");
  if (opener) openProduct(opener.dataset.open);
});

$("colors").addEventListener("click", (event) => {
  if (!event.target.dataset.pick) return;
  pick = event.target.dataset.pick;
  save("localStorage", "color", pick);
  shown = {};
  for (const button of $("colors").children) {
    button.setAttribute("aria-pressed", String(button.dataset.pick === pick));
  }
  renderRail();
  renderProducts();
  renderLineup();
  $("rail-status").textContent = `${$("rail").children.length} bags come in ${pick}`;
});

$("filters").addEventListener("click", (event) => {
  if (!event.target.dataset.type) return;
  type = event.target.dataset.type;
  for (const button of $("filters").children) {
    button.setAttribute("aria-pressed", String(button.dataset.type === type));
  }
  renderProducts();
});

$("products").addEventListener("click", (event) => {
  const id = event.target.closest("[data-card]")?.dataset.card;
  const { show, add } = event.target.dataset;
  const heart = event.target.closest("[data-save]");
  if (heart) {
    const isSaved = !saved.includes(id);
    saved = isSaved ? [...saved, id] : saved.filter((other) => other !== id);
    save("localStorage", "saved", saved);
    heart.setAttribute("aria-pressed", String(isSaved));
    showSavedCount();
    if (type === "Saved") {
      renderProducts();
      // The bag just left this list, and took the focus with it.
      ($("products").querySelector("[data-save]") || $("filters").lastElementChild).focus();
    }
  }
  if (show) {
    shown[id] = show;
    event.target.closest("li").outerHTML = card(findProduct(id));
    $("products").querySelector(`[data-card="${id}"] [data-show="${show}"]`).focus();
  }
  if (add !== undefined) {
    const product = findProduct(id);
    addToCart(id, colorOf(product));
    showToast(`Added ${product.name}, ${colorOf(product)}`);
  }
});

$("search").addEventListener("input", () => {
  $("ask-search").dataset.chatQuestion = `Do you have a bag like this: ${$("search").value.trim()}?`;
  renderProducts();
});
$("sort").addEventListener("change", renderProducts);

$("open-cart").addEventListener("click", openCart);
$("theme").addEventListener("click", () => {
  applyTheme(currentTheme() === "dark" ? "light" : "dark");
  save("localStorage", "theme", currentTheme());
});
addEventListener("hashchange", openLinkedProduct);

// The free backend sleeps when unused. This wakes it before a visitor opens the chat.
fetch(API_BASE + "/health").catch(() => {});

renderColors();
renderRail();
renderFilters();
renderProducts();
renderLineup();
cartChanged();
openLinkedProduct();
