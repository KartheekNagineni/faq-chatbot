const GIFT_WRAP = 4;
const MAX_QUANTITY = 9;

const $ = (id) => document.getElementById(id);
const euros = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", minimumFractionDigits: 0 });
const findProduct = (id) => PRODUCTS.find((product) => product.id === id);

// Lines of { id, color, quantity }. Lines for bags the shop no longer has are dropped.
let cart = (load("localStorage", "cart") || []).filter((line) => findProduct(line.id)?.colors.includes(line.color));
let giftWrap = false;
let type = "All";
let pick = load("localStorage", "color");
if (!Object.hasOwn(COLORS, pick)) pick = "Chili";

/** The markup below only holds texts from products.js and drawings.js, never anything a visitor typed. */
function drawing(product, color) {
  return `<svg class="bag" viewBox="0 0 200 220" style="--c: ${COLORS[color]}" aria-hidden="true">${DRAWINGS[product.id]}</svg>`;
}

/* ---- Shop ---- */

const inPickedColor = (product) => (product.colors.includes(pick) ? pick : product.colors[0]);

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
  $("filters").innerHTML = types
    .map((name) => `<button type="button" data-type="${name}" aria-pressed="${name === type}">${name}</button>`)
    .join("");
}

function renderProducts() {
  $("products").innerHTML = PRODUCTS
    .filter((product) => type === "All" || product.type === type)
    .map((product) => `
      <li>
        <button type="button" data-open="${product.id}">
          <span class="shelf" style="--c: ${COLORS[inPickedColor(product)]}">${drawing(product, inPickedColor(product))}</span>
          <span class="name">${product.name}</span>
          <span class="price">${euros.format(product.price)}</span>
          <span class="dots" role="img" aria-label="Colors: ${product.colors.join(", ")}">
            ${product.colors.map((color) => `<i style="--c: ${COLORS[color]}"></i>`).join("")}
          </span>
        </button>
      </li>`)
    .join("");
}

/* ---- One bag ---- */

function openProduct(id) {
  const product = findProduct(id);
  const dialog = $("product");
  const firstColor = inPickedColor(product);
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
  showColor();
  dialog.showModal();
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
  for (const button of $("colors").children) {
    button.setAttribute("aria-pressed", String(button.dataset.pick === pick));
  }
  renderRail();
  renderProducts();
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

$("open-cart").addEventListener("click", openCart);

renderColors();
renderRail();
renderFilters();
renderProducts();
cartChanged();
