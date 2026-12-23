const MENU = [
  { id: 1, name: "Masala dosa", price: 80, category: "Meals", icon: "🥞", description: "Crispy dosa, spiced potato and chutney" },
  { id: 2, name: "Idli vada", price: 60, category: "Meals", icon: "🍚", description: "Soft idlis with crisp vada and sambar" },
  { id: 3, name: "Veg biryani", price: 150, category: "Meals", icon: "🍛", description: "Fragrant rice with garden vegetables" },
  { id: 4, name: "Chicken biryani", price: 200, category: "Meals", icon: "🍗", description: "Tender chicken with aromatic rice" },
  { id: 5, name: "Paneer roll", price: 110, category: "Snacks", icon: "🌯", description: "Spiced paneer wrapped in a soft roll" },
  { id: 6, name: "Filter coffee", price: 30, category: "Drinks", icon: "☕", description: "Traditional South Indian filter coffee" },
];
const STEPS = ["Order placed", "Preparing", "Out for delivery", "Delivered"];
const STEP_MS = 6000;
const $ = (id) => document.getElementById(id);
const form = $("checkout");
const cart = {}; // item id -> quantity
let timer;
let activeCategory = "All";
let toastTimer;

function save(order) { try { localStorage.setItem("order", JSON.stringify(order)); } catch {} }
function load() { try { return JSON.parse(localStorage.getItem("order")); } catch { return null; } }

function cartTotal() {
  return MENU.reduce((sum, item) => sum + item.price * (cart[item.id] || 0), 0);
}

function changeQty(id, delta) {
  cart[id] = Math.max(0, (cart[id] || 0) + delta);
  if (!cart[id]) delete cart[id];
  renderCart();
}

function button(text, label, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = text;
  b.setAttribute("aria-label", label);
  b.onclick = onClick;
  return b;
}

function renderMenu() {
  const query = $("search").value.trim().toLowerCase();
  const visible = MENU.filter((item) =>
    (activeCategory === "All" || item.category === activeCategory) &&
    item.name.toLowerCase().includes(query)
  );

  $("menu").replaceChildren(...visible.map((item) => {
    const card = document.createElement("article");
    card.className = "menu-card";
    card.innerHTML = `
      <div class="food-icon" aria-hidden="true">${item.icon}</div>
      <div class="menu-content">
        <h3>${item.name}</h3>
        <p>${item.description}</p>
        <div class="menu-footer">
          <strong>₹${item.price}</strong>
          <button type="button" class="add-button" aria-label="Add ${item.name}">Add</button>
        </div>
      </div>`;
    card.querySelector(".add-button").onclick = () => {
      changeQty(item.id, 1);
      showToast(`${item.name} added to cart`);
    };
    return card;
  }));
  $("noResults").hidden = visible.length > 0;
}

function renderCart() {
  const rows = MENU.filter((item) => cart[item.id]).map((item) => {
    const li = document.createElement("li");
    li.className = "row";
    li.innerHTML = `<div><strong>${item.name}</strong><span>₹${item.price * cart[item.id]}</span></div>`;
    const qty = document.createElement("span");
    qty.className = "qty";
    qty.append(
      button("−", `Remove one ${item.name}`, () => changeQty(item.id, -1)),
      String(cart[item.id]),
      button("+", `Add one ${item.name}`, () => changeQty(item.id, 1))
    );
    li.append(qty);
    return li;
  });
  const empty = document.createElement("li");
  empty.className = "empty-cart";
  empty.innerHTML = "<span aria-hidden=\"true\">🛒</span><p>Your cart is empty</p>";
  $("cart").replaceChildren(...(rows.length ? rows : [empty]));

  const total = cartTotal();
  const count = Object.values(cart).reduce((sum, qty) => sum + qty, 0);
  $("total").textContent = `₹${total}`;
  $("placeTotal").textContent = `₹${total}`;
  $("cartCount").textContent = count;
  $("clearCart").hidden = !count;
}

function validate({ name, phone, address, payment }) {
  if (!cartTotal()) return "Add at least one dish to your cart.";
  if (name.trim().length < 2) return "Enter your name.";
  if (!/^[6-9]\d{9}$/.test(phone)) return "Enter a valid 10-digit mobile number.";
  if (address.trim().length < 10) return "Enter your full address (at least 10 characters).";
  if (!payment) return "Choose a payment method.";
  return "";
}

function showToast(message) {
  clearTimeout(toastTimer);
  $("toast").textContent = message;
  $("toast").classList.add("visible");
  toastTimer = setTimeout(() => $("toast").classList.remove("visible"), 1800);
}

function showTracking(order) {
  form.hidden = true;
  $("tracking").hidden = false;
  $("orderId").textContent = order.id;
  $("summary").textContent = `${order.name}, ₹${order.total}, to ${order.address}`;
  clearInterval(timer);
  const update = () => {
    const stage = Math.min(STEPS.length - 1, Math.floor((Date.now() - order.time) / STEP_MS));
    $("steps").replaceChildren(...STEPS.map((text, i) => {
      const li = document.createElement("li");
      li.textContent = text;
      if (i <= stage) li.className = "done";
      return li;
    }));
    const cod = order.payment === "Cash on delivery";
    $("payStatus").textContent = cod
      ? (stage === 3 ? "Payment collected (simulated)" : "Payment due on delivery")
      : (stage === 0 ? "Payment processing (simulated)…" : "Payment successful (simulated)");
    if (stage === 3) clearInterval(timer);
  };
  timer = setInterval(update, 1000);
  update();
}


form.onsubmit = (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  $("error").textContent = validate(data);
  if ($("error").textContent) return;
  const order = { ...data, total: cartTotal(), time: Date.now(), id: "#" + String(Date.now()).slice(-6) };
  save(order);
  Object.keys(cart).forEach((id) => delete cart[id]);
  renderCart();
  form.reset();
  showTracking(order);
};

$("newOrder").onclick = () => {
  clearInterval(timer);
  try { localStorage.removeItem("order"); } catch {}
  $("tracking").hidden = true;
  form.hidden = false;
};

document.querySelectorAll(".filter").forEach((filter) => {
  filter.onclick = () => {
    activeCategory = filter.dataset.category;
    document.querySelectorAll(".filter").forEach((item) => item.classList.remove("active"));
    filter.classList.add("active");
    renderMenu();
  };
});
$("search").oninput = renderMenu;
$("cartJump").onclick = () => $("cartPanel").scrollIntoView({ behavior: "smooth", block: "start" });
$("clearCart").onclick = () => {
  Object.keys(cart).forEach((id) => delete cart[id]);
  renderCart();
  showToast("Cart cleared");
};

renderMenu();
renderCart();
const saved = load();
if (saved) showTracking(saved);
