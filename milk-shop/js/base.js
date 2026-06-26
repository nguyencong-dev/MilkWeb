(function () {
  "use strict";

  const STORE_KEY = "milkhouse.store.v1";
  const SESSION_KEY = "milkhouse.session.v1";
  const ADMIN_SESSION_KEY = "milkhouse.admin.session.v1";
  const DATA_VERSION = 9;
  const PAGE_SIZE = 8;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      console.error(error);
      return fallback;
    }
  }

  function writeJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function makeInitialState() {
    return {
      version: DATA_VERSION,
      categories: clone(window.MilkShopSeed.categories),
      products: clone(window.MilkShopSeed.products),
      users: clone(window.MilkShopSeed.users),
      orders: clone(window.MilkShopSeed.orders),
      reviews: clone(window.MilkShopSeed.reviews || []),
      carts: {
        guest: [],
      },
    };
  }

  function getState() {
    const stored = readJSON(STORE_KEY, null);
    if (!stored || stored.version !== DATA_VERSION || !Array.isArray(stored.products) || !Array.isArray(stored.users)) {
      const initial = makeInitialState();
      writeJSON(STORE_KEY, initial);
      return initial;
    }

    let changed = false;
    stored.categories = stored.categories || clone(window.MilkShopSeed.categories);
    stored.orders = stored.orders || [];
    if (!Array.isArray(stored.reviews)) {
      stored.reviews = clone(window.MilkShopSeed.reviews || []);
      changed = true;
    }
    stored.carts = stored.carts || { guest: [] };
    stored.users.forEach((user) => {
      user.role = user.role || "customer";
    });
    if (changed) writeJSON(STORE_KEY, stored);
    return stored;
  }

  function saveState(state) {
    writeJSON(STORE_KEY, state);
  }

  function withState(mutator) {
    const state = getState();
    const result = mutator(state);
    saveState(state);
    return result;
  }

  function escapeHTML(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function normalizeText(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  function formatMoney(value) {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
      maximumFractionDigits: 0,
    }).format(Number(value || 0));
  }

  function formatDate(value) {
    return new Intl.DateTimeFormat("vi-VN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  }

  function formatInputDate(date = new Date()) {
    return date.toISOString().slice(0, 10);
  }

  function formatInputMonth(date = new Date()) {
    return date.toISOString().slice(0, 7);
  }

  function productById(id, state = getState()) {
    return state.products.find((product) => product.id === id);
  }

  function currentCustomerSession() {
    const session = readJSON(SESSION_KEY, null);
    return session && session.role === "customer" && session.userId ? session : null;
  }

  function currentAdminSession() {
    const session = readJSON(ADMIN_SESSION_KEY, null);
    if (!session || session.role !== "admin" || !session.ok || !session.userId) return null;
    const user = getState().users.find((item) => item.id === session.userId);
    if (!user || user.locked || user.role !== "admin") return null;
    return session;
  }

  function currentAccount() {
    const adminSession = currentAdminSession();
    const customerSession = currentCustomerSession();
    const session = adminSession || customerSession;
    if (!session) return null;
    const user = getState().users.find((item) => item.id === session.userId);
    if (!user || user.locked) return null;
    return user;
  }

  function hasRole(role) {
    if (role === "customer") return Boolean(currentAccount());
    if (role === "admin") return Boolean(currentAdminSession());
    return false;
  }

  function redirectForRole(role) {
    return "auth.html";
  }

  function safeNextUrl() {
    const next = new URLSearchParams(window.location.search).get("next");
    if (!next || next.startsWith("http") || next.startsWith("//") || next.includes("\\")) return "";
    return next;
  }

  function resolvePostLoginUrl(user) {
    const next = safeNextUrl();
    if (next && (!next.startsWith("admin-") || user.role === "admin")) return next;
    return user.role === "admin" ? "admin-dashboard.html" : "index.html";
  }

  function currentUser() {
    return currentAccount();
  }

  function currentCartKey() {
    const user = currentUser();
    return user ? user.id : "guest";
  }

  function mergeGuestCart(userId) {
    withState((state) => {
      const guestCart = state.carts.guest || [];
      if (!guestCart.length) return;
      state.carts[userId] = state.carts[userId] || [];
      guestCart.forEach((guestItem) => {
        const item = state.carts[userId].find((entry) => entry.productId === guestItem.productId);
        if (item) item.quantity += guestItem.quantity;
        else state.carts[userId].push(guestItem);
      });
      state.carts.guest = [];
    });
  }

  function loginAccount(email, password) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const state = getState();
    const user = state.users.find((item) => item.email.toLowerCase() === cleanEmail);
    if (!user || user.password !== password) {
      throw new Error("Email hoặc mật khẩu không đúng.");
    }
    if (user.locked) {
      throw new Error("Tài khoản đang bị khóa. Vui lòng liên hệ quản trị viên.");
    }

    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(ADMIN_SESSION_KEY);

    if (user.role === "admin") {
      writeJSON(ADMIN_SESSION_KEY, {
        ok: true,
        role: "admin",
        userId: user.id,
        email: user.email,
        name: user.name,
        loggedAt: new Date().toISOString(),
      });
    } else {
      writeJSON(SESSION_KEY, { role: "customer", userId: user.id, loggedAt: new Date().toISOString() });
      mergeGuestCart(user.id);
    }

    updateShell();
    return user;
  }

  function registerCustomer(payload) {
    const email = String(payload.email || "").trim().toLowerCase();
    if (!email || !payload.password || !payload.name) {
      throw new Error("Vui lòng nhập đầy đủ họ tên, email và mật khẩu.");
    }
    return withState((state) => {
      if (state.users.some((user) => user.email.toLowerCase() === email)) {
        throw new Error("Email đã được đăng ký.");
      }
      const user = {
        id: `u${Date.now()}`,
        name: payload.name.trim(),
        email,
        password: payload.password,
        phone: payload.phone || "",
        address: payload.address || "",
        role: "customer",
        locked: false,
        createdAt: new Date().toISOString(),
      };
      state.users.unshift(user);
      state.carts[user.id] = [];
      localStorage.removeItem(ADMIN_SESSION_KEY);
      writeJSON(SESSION_KEY, { role: "customer", userId: user.id, loggedAt: new Date().toISOString() });
      return user;
    });
  }

  function logoutAccount() {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(ADMIN_SESSION_KEY);
    updateShell();
  }

  function logoutAdmin() {
    logoutAccount();
    window.location.href = "auth.html";
  }

  function getCartItems(state = getState()) {
    const key = currentCartKey();
    const cart = state.carts[key] || [];
    return cart
      .map((item) => {
        const product = productById(item.productId, state);
        if (!product) return null;
        const quantity = Math.max(1, Number(item.quantity || 1));
        return {
          ...item,
          quantity,
          product,
          lineTotal: product.price * quantity,
        };
      })
      .filter(Boolean);
  }

  function cartSubtotal(state = getState()) {
    return getCartItems(state).reduce((sum, item) => sum + item.lineTotal, 0);
  }

  function cartCount(state = getState()) {
    const cart = state.carts[currentCartKey()] || [];
    return cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  }

  function addToCart(productId, quantity = 1) {
    if (!hasRole("customer")) {
      const error = new Error("Vui lòng đăng nhập để thêm sản phẩm vào giỏ.");
      error.redirect = "auth.html";
      throw error;
    }

    return withState((state) => {
      const product = productById(productId, state);
      if (!product) throw new Error("Không tìm thấy sản phẩm.");
      if (product.stock <= 0) throw new Error("Sản phẩm đã hết hàng.");

      const key = currentCartKey();
      state.carts[key] = state.carts[key] || [];
      const cart = state.carts[key];
      const wanted = Math.max(1, Number(quantity || 1));
      const item = cart.find((entry) => entry.productId === productId);
      const currentQty = item ? item.quantity : 0;
      const nextQty = Math.min(product.stock, currentQty + wanted);

      if (item) item.quantity = nextQty;
      else cart.push({ productId, quantity: nextQty });

      return product;
    });
  }

  function updateCartItem(productId, quantity) {
    withState((state) => {
      const key = currentCartKey();
      const product = productById(productId, state);
      if (!product) return;
      state.carts[key] = state.carts[key] || [];
      const cleanQty = Math.min(product.stock, Math.max(0, Number(quantity || 0)));
      state.carts[key] = state.carts[key]
        .map((item) => (item.productId === productId ? { ...item, quantity: cleanQty } : item))
        .filter((item) => item.quantity > 0);
    });
  }

  function removeCartItem(productId) {
    withState((state) => {
      const key = currentCartKey();
      state.carts[key] = (state.carts[key] || []).filter((item) => item.productId !== productId);
    });
  }

  function clearCart(userId = currentCartKey()) {
    withState((state) => {
      state.carts[userId] = [];
    });
  }

  function createOrder(payload) {
    const user = currentUser();
    if (!user) throw new Error("Vui lòng đăng nhập trước khi thanh toán.");

    return withState((state) => {
      const items = getCartItems(state);
      if (!items.length) throw new Error("Giỏ hàng đang trống.");

      items.forEach((item) => {
        const product = productById(item.productId, state);
        if (!product || product.stock < item.quantity) {
          throw new Error(`Sản phẩm ${item.product.name} không đủ tồn kho.`);
        }
      });

      const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
      const shipping = subtotal >= 250000 ? 0 : 18000;
      const order = {
        id: `OD${new Date().toISOString().slice(2, 10).replaceAll("-", "")}${String(Date.now()).slice(-4)}`,
        userId: user.id,
        customerName: payload.name,
        phone: payload.phone,
        address: payload.address,
        paymentMethod: payload.paymentMethod,
        status: payload.paymentMethod === "Visa/MasterCard" ? "Đã thanh toán" : "Đang xử lý",
        createdAt: new Date().toISOString(),
        items: items.map((item) => ({
          productId: item.productId,
          name: item.product.name,
          price: item.product.price,
          quantity: item.quantity,
        })),
        shipping,
        total: subtotal + shipping,
        cardLast4: payload.cardLast4 || "",
      };

      order.items.forEach((item) => {
        const product = productById(item.productId, state);
        product.stock -= item.quantity;
        product.sold += item.quantity;
      });

      const profile = state.users.find((item) => item.id === user.id);
      if (profile) {
        profile.name = payload.name;
        profile.phone = payload.phone;
        profile.address = payload.address;
      }

      state.orders.unshift(order);
      state.carts[user.id] = [];
      return order;
    });
  }

  function productImage(product) {
    if (product.image) return product.image;

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="420" viewBox="0 0 340 300" role="img" aria-label="${escapeHTML(product.name)}">
      <defs>
        <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stop-color="#f8fafc"/>
          <stop offset="1" stop-color="#dff7ef"/>
        </linearGradient>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="16" stdDeviation="14" flood-color="#0f172a" flood-opacity=".16"/>
        </filter>
      </defs>
      <rect width="340" height="300" rx="28" fill="url(#bg)"/>
      <circle cx="68" cy="70" r="34" fill="#2563eb" opacity=".14"/>
      <circle cx="284" cy="82" r="48" fill="#2f9e44" opacity=".12"/>
      <g filter="url(#shadow)">
        <path d="M115 92l55-44 55 44v150H115z" fill="#ffffff"/>
        <path d="M115 92h110v150H115z" fill="#2f9e44"/>
        <path d="M115 92l55-44 55 44z" fill="#f8fafc"/>
        <rect x="137" y="126" width="66" height="72" rx="10" fill="#ffffff"/>
        <circle cx="170" cy="162" r="21" fill="#2563eb"/>
      </g>
      <path d="M78 260c44 20 140 19 186 0" stroke="#94a3b8" stroke-width="9" stroke-linecap="round" opacity=".28"/>
    </svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  function showToast(message, type = "success") {
    let host = $(".toast-host");
    if (!host) {
      host = document.createElement("div");
      host.className = "toast-host";
      document.body.appendChild(host);
    }
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    host.appendChild(toast);
    setTimeout(() => toast.classList.add("is-visible"), 10);
    setTimeout(() => {
      toast.classList.remove("is-visible");
      setTimeout(() => toast.remove(), 220);
    }, 2800);
  }

  function showLoading(target, count = 4) {
    if (!target) return;
    target.innerHTML = Array.from({ length: count })
      .map(
        () => `
          <div class="skeleton-card" aria-hidden="true">
            <div class="skeleton-media"></div>
            <div class="skeleton-line wide"></div>
            <div class="skeleton-line"></div>
            <div class="skeleton-line short"></div>
          </div>
        `,
      )
      .join("");
  }

  function emptyState(title, text, href, label, showIcon = true) {
    return `
      <div class="state-panel empty-state">
        ${showIcon ? '<div class="state-icon">□</div>' : ""}
        <h2>${escapeHTML(title)}</h2>
        <p>${escapeHTML(text)}</p>
        ${href ? `<a class="btn btn-primary" href="${href}">${escapeHTML(label || "Xem sản phẩm")}</a>` : ""}
      </div>
    `;
  }

  function errorState(title, text) {
    return `
      <div class="state-panel error-state">
        <div class="state-icon">!</div>
        <h2>${escapeHTML(title)}</h2>
        <p>${escapeHTML(text)}</p>
      </div>
    `;
  }

  function statusClass(status) {
    const map = {
      "Đang xử lý": "processing",
      "Đã thanh toán": "paid",
      "Đã giao": "delivered",
      "Đã hủy": "cancelled",
    };
    return map[status] || "processing";
  }

  function renderStatus(status) {
    return `<span class="status-pill status-${statusClass(status)}">${escapeHTML(status)}</span>`;
  }

  function renderProductCard(product) {
    const disabled = product.stock <= 0;
    const summary = reviewSummary(product.id);
    const shortDescription =
      product.description.length > 102 ? `${product.description.slice(0, 102)}...` : product.description;
    return `
      <article class="product-card" data-product-id="${escapeHTML(product.id)}">
        <a class="product-media" href="product-detail.html?id=${encodeURIComponent(product.id)}" aria-label="Xem ${escapeHTML(product.name)}">
          <img src="${productImage(product)}" alt="${escapeHTML(product.name)}" loading="lazy">
          <span class="product-badge">${escapeHTML(product.badge)}</span>
        </a>
        <div class="product-content">
          <div class="product-meta">
            <span>${escapeHTML(product.category)}</span>
            <span>${escapeHTML(product.brand)}</span>
          </div>
          <h3><a href="product-detail.html?id=${encodeURIComponent(product.id)}">${escapeHTML(product.name)}</a></h3>
          <div class="product-rating">
            ${renderStars(summary.average)}
            <span>${summary.count ? `${summary.average.toFixed(1)} (${summary.count})` : "Chưa có đánh giá"}</span>
          </div>
          <p>${escapeHTML(shortDescription)}</p>
          <div class="price-row">
            <strong>${formatMoney(product.price)}</strong>
            <span>${formatMoney(product.oldPrice)}</span>
          </div>
          <div class="stock-row">
            <span>Còn ${Number(product.stock)}</span>
            <span>Đã bán ${Number(product.sold)}</span>
          </div>
          <div class="card-actions">
            <button class="btn btn-primary" type="button" data-add-cart="${escapeHTML(product.id)}" ${disabled ? "disabled" : ""}>
              ${disabled ? "Hết hàng" : "Thêm vào giỏ"}
            </button>
            <a class="btn btn-ghost" href="product-detail.html?id=${encodeURIComponent(product.id)}">Chi tiết</a>
          </div>
        </div>
      </article>
    `;
  }

  function updateShell() {
    const account = currentAccount();
    const isAdmin = Boolean(account && account.role === "admin");
    $$("[data-cart-count]").forEach((node) => {
      node.textContent = String(cartCount());
    });

    $$("[data-auth-link]").forEach((link) => {
      if (account) {
        link.textContent = account.name.split(" ")[0] || "Tài khoản";
        link.href = "auth.html";
      } else {
        link.textContent = "Đăng nhập";
        link.href = "auth.html";
      }
    });

    $$("[data-user-name]").forEach((node) => {
      node.textContent = account ? account.name : "Khách";
    });

    $$("[data-admin-only]").forEach((node) => {
      node.hidden = !isAdmin;
    });

    $$("[data-guest-only]").forEach((node) => {
      node.hidden = Boolean(account);
    });
  }

  function pulseCart() {
    $$("[data-cart-count]").forEach((node) => {
      node.classList.remove("is-pulsing");
      window.requestAnimationFrame(() => node.classList.add("is-pulsing"));
    });
  }

  function animateAdd(button) {
    if (!button) return;
    button.classList.add("is-adding");
    const dot = document.createElement("span");
    dot.className = "cart-fly-dot";
    button.appendChild(dot);
    setTimeout(() => {
      button.classList.remove("is-adding");
      dot.remove();
    }, 700);
  }

  function bindCartButtons(root = document) {
    root.addEventListener("click", (event) => {
      const button = event.target.closest("[data-add-cart]");
      if (!button) return;

      const qtySelector = button.dataset.qtySource;
      const quantity = qtySelector ? Number($(qtySelector)?.value || 1) : Number(button.dataset.qty || 1);
      try {
        const product = addToCart(button.dataset.addCart, quantity);
        updateShell();
        pulseCart();
        animateAdd(button);
        showToast(`Đã thêm ${product.name} vào giỏ hàng.`);
      } catch (error) {
        showToast(error.message, "error");
        if (error.redirect) {
          setTimeout(() => {
            window.location.href = error.redirect;
          }, 650);
        }
      }
    });
  }

  function paginate(items, page, size = PAGE_SIZE) {
    const totalPages = Math.max(1, Math.ceil(items.length / size));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const start = (safePage - 1) * size;
    return {
      page: safePage,
      totalPages,
      totalItems: items.length,
      items: items.slice(start, start + size),
    };
  }

  function renderPagination(container, pagination, onPage) {
    if (!container) return;
    const { page, totalPages, totalItems } = pagination;
    if (totalItems <= PAGE_SIZE) {
      container.innerHTML = "";
      return;
    }

    const buttons = [];
    buttons.push(`<button type="button" data-page="${page - 1}" ${page === 1 ? "disabled" : ""}>Trước</button>`);
    for (let i = 1; i <= totalPages; i += 1) {
      buttons.push(`<button type="button" data-page="${i}" class="${i === page ? "is-active" : ""}">${i}</button>`);
    }
    buttons.push(`<button type="button" data-page="${page + 1}" ${page === totalPages ? "disabled" : ""}>Sau</button>`);
    container.innerHTML = `<div class="pagination">${buttons.join("")}</div>`;
    container.onclick = (event) => {
      const button = event.target.closest("button[data-page]");
      if (!button || button.disabled) return;
      onPage(Number(button.dataset.page));
    };
  }

  function filterProducts(products, options) {
    const query = normalizeText(options.query);
    let list = products.filter((product) => {
      const matchesQuery =
        !query ||
        normalizeText(`${product.name} ${product.brand} ${product.category} ${product.description}`).includes(query);
      const matchesCategory = !options.category || product.category === options.category;
      const price = Number(product.price);
      const matchesPrice =
        !options.price ||
        (options.price === "under-10000" && price < 10000) ||
        (options.price === "10000-30000" && price >= 10000 && price <= 30000) ||
        (options.price === "30000-60000" && price > 30000 && price <= 60000) ||
        (options.price === "over-60000" && price > 60000);
      return matchesQuery && matchesCategory && matchesPrice;
    });

    if (options.sort === "price-asc") list = list.sort((a, b) => a.price - b.price);
    else if (options.sort === "price-desc") list = list.sort((a, b) => b.price - a.price);
    else if (options.sort === "name") list = list.sort((a, b) => a.name.localeCompare(b.name, "vi"));
    else if (options.sort === "stock") list = list.sort((a, b) => b.stock - a.stock);
    else list = list.sort((a, b) => b.sold - a.sold);

    return list;
  }

  function populateCategorySelect(select, includeAll = true) {
    if (!select) return;
    const categories = getState().categories;
    select.innerHTML = `${includeAll ? '<option value="">Tất cả danh mục</option>' : ""}${categories
      .map((category) => `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`)
      .join("")}`;
  }

  function installPullToRefresh(callback) {
    const hint = $("[data-pull-hint]");
    const button = $("[data-refresh]");
    let startY = 0;
    let armed = false;

    if (button) {
      button.addEventListener("click", () => {
        button.classList.add("is-loading");
        setTimeout(() => {
          callback();
          button.classList.remove("is-loading");
          showToast("Đã làm mới dữ liệu.");
        }, 350);
      });
    }

    if (!hint) return;
    document.addEventListener(
      "touchstart",
      (event) => {
        if (window.scrollY === 0) startY = event.touches[0].clientY;
      },
      { passive: true },
    );
    document.addEventListener(
      "touchmove",
      (event) => {
        if (!startY) return;
        const distance = event.touches[0].clientY - startY;
        armed = distance > 72;
        hint.classList.toggle("is-visible", distance > 36);
      },
      { passive: true },
    );
    document.addEventListener("touchend", () => {
      if (armed) {
        callback();
        showToast("Đã làm mới dữ liệu.");
      }
      hint.classList.remove("is-visible");
      startY = 0;
      armed = false;
    });
  }

  function requireRoleAccess() {
    const requiredRole = document.body.dataset.roleRequired || (document.body.dataset.adminProtected === "true" ? "admin" : "");
    if (!requiredRole || hasRole(requiredRole)) return true;

    const currentPage = `${window.location.pathname.split("/").pop() || "index.html"}${window.location.search}`;
    const loginPage = redirectForRole(requiredRole);
    const separator = loginPage.includes("?") ? "&" : "?";
    window.location.href = `${loginPage}${separator}next=${encodeURIComponent(currentPage)}`;
    return false;
  }

  function paidOrders(state = getState()) {
    return state.orders.filter((order) => order.status !== "Đã hủy");
  }

  function orderRevenue(orders) {
    return orders.reduce((sum, order) => sum + Number(order.total || 0), 0);
  }

  function bestSellers(state = getState(), limit = 5) {
    return state.products
      .slice()
      .sort((a, b) => b.sold - a.sold)
      .slice(0, limit);
  }

  function productReviews(productId, state = getState()) {
    return (state.reviews || [])
      .filter((review) => review.productId === productId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  function reviewSummary(productId, state = getState()) {
    const reviews = productReviews(productId, state);
    const average = reviews.length
      ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length
      : 0;
    return {
      average,
      count: reviews.length,
    };
  }

  function purchasedProductIds(userId, state = getState()) {
    return new Set(
      paidOrders(state)
        .filter((order) => order.userId === userId)
        .flatMap((order) => order.items.map((item) => item.productId)),
    );
  }

  function canReviewProduct(productId, user = currentUser(), state = getState()) {
    if (!user || user.role !== "customer") return false;
    return purchasedProductIds(user.id, state).has(productId);
  }

  function reviewOrderForProduct(productId, userId, state = getState()) {
    return paidOrders(state).find(
      (order) => order.userId === userId && order.items.some((item) => item.productId === productId),
    );
  }

  function submitProductReview(productId, payload) {
    const user = currentUser();
    if (!user || user.role !== "customer") {
      throw new Error("Vui lòng đăng nhập tài khoản khách hàng để đánh giá.");
    }

    return withState((state) => {
      if (!productById(productId, state)) throw new Error("Không tìm thấy sản phẩm.");
      if (!canReviewProduct(productId, user, state)) {
        throw new Error("Bạn chỉ có thể đánh giá sản phẩm đã mua.");
      }

      const rating = Math.min(5, Math.max(1, Number(payload.rating || 0)));
      const content = String(payload.content || "").trim();
      if (!rating || !content) throw new Error("Vui lòng chọn số sao và nhập nội dung đánh giá.");

      const existing = (state.reviews || []).find((review) => review.productId === productId && review.userId === user.id);
      const order = reviewOrderForProduct(productId, user.id, state);
      const review = {
        id: existing?.id || `rv${Date.now()}`,
        productId,
        userId: user.id,
        customerName: user.name,
        rating,
        title: String(payload.title || "").trim(),
        content,
        experience: String(payload.experience || "").trim(),
        orderId: order?.id || "",
        createdAt: new Date().toISOString(),
      };

      if (existing) Object.assign(existing, review);
      else {
        state.reviews = state.reviews || [];
        state.reviews.unshift(review);
      }
      return review;
    });
  }

  function renderStars(rating, label = "") {
    const score = Math.round(Number(rating || 0));
    const stars = Array.from({ length: 5 }, (_, index) => (index < score ? "★" : "☆")).join("");
    return `<span class="review-stars" aria-label="${escapeHTML(label || `${score} trên 5 sao`)}">${stars}</span>`;
  }

  function renderMetric(selector, value) {
    const node = $(selector);
    if (node) node.textContent = value;
  }

  function renderBarList(container, items, valueKey = "value") {
    if (!container) return;
    const max = Math.max(1, ...items.map((item) => Number(item[valueKey] || 0)));
    container.innerHTML = items
      .map((item) => {
        const width = Math.max(4, (Number(item[valueKey] || 0) / max) * 100);
        return `
          <div class="bar-row">
            <span>${escapeHTML(item.label)}</span>
            <div class="bar-track"><i style="width:${width}%"></i></div>
            <strong>${escapeHTML(item.display || item[valueKey])}</strong>
          </div>
        `;
      })
      .join("");
  }

  function iconSVG(name, className = "") {
    const paths = {
      "arrow-up": '<path d="m18 15-6-6-6 6"/>',
      banknote: '<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
      "credit-card": '<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>',
      facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3.2l.8-4H14V7a1 1 0 0 1 1-1h3z"/>',
      instagram: '<rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><path d="M17.5 6.5h.01"/>',
      "map-pin": '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
      tiktok: '<path d="M9 12a4 4 0 1 0 4 4V3c1 3 3 5 6 5"/>',
      phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
      "shopping-cart": '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57L22 7H5.12"/>',
    };
    return `<svg class="ui-icon ${escapeHTML(className)}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths[name] || ""}</svg>`;
  }

  function installIcons(root = document) {
    $$("[data-icon]", root).forEach((node) => {
      node.outerHTML = iconSVG(node.dataset.icon, node.className);
    });
  }

  function installCustomerShell() {
    if (document.body.classList.contains("admin-body")) return;

    $$(".cart-link").forEach((link) => {
      if (!link.querySelector(".ui-icon")) link.insertAdjacentHTML("afterbegin", iconSVG("shopping-cart"));
    });

    if (!$(".site-footer")) {
      document.body.insertAdjacentHTML(
        "beforeend",
        `
          <section class="service-strip" aria-label="Cam kết dịch vụ MilkHouse">
            <div class="container service-strip-grid">
              <article>
                <span class="service-icon">🚚</span>
                <h2>Giao nhanh trong ngày</h2>
                <p>Sản phẩm sữa được đóng gói cẩn thận, giao tận nhà tại TP.HCM.</p>
              </article>
              <article>
                <span class="service-icon">🔄</span>
                <h2>Đổi trả dễ dàng</h2>
                <p>Hỗ trợ đổi trả trong 7 ngày nếu sản phẩm lỗi, móp méo hoặc sai đơn.</p>
              </article>
              <article>
                <span class="service-icon">🔒</span>
                <h2>Thanh toán an toàn</h2>
                <p>Hỗ trợ COD, thẻ Visa/MasterCard và bảo mật thông tin đơn hàng.</p>
              </article>
            </div>
          </section>
          <footer class="site-footer">
            <div class="container footer-grid">
              <section class="footer-brand">
                <a class="footer-logo" href="index.html" aria-label="MilkHouse">
                  <img src="assets/logo.jpg" alt="">
                  <strong>MilkHouse</strong>
                </a>
                <p>Sữa hộp, sữa tươi và sữa hạt chất lượng cho mỗi ngày.</p>
                <div class="social-links" aria-label="Mạng xã hội">
                  <a href="https://www.facebook.com/mi.nga.56211" target="_blank" rel="noopener noreferrer" aria-label="Facebook">${iconSVG("facebook")}</a>
                  <a href="https://www.instagram.com/anhthu024" target="_blank" rel="noopener noreferrer" aria-label="Instagram">${iconSVG("instagram")}</a>
                  <a href="https://www.tiktok.com/@thuwthuw.0204?_r=1&_t=ZS-95AdkNzihSH" target="_blank" rel="noopener noreferrer" aria-label="TikTok">${iconSVG("tiktok")}</a>
                </div>
              </section>
              <section class="footer-column">
                <h2>Liên hệ</h2>
                <a href="tel:0933892090">${iconSVG("phone")}<span>0933892090</span></a>
                <p>${iconSVG("map-pin")}<span>716A Trần Hưng Đạo, Phường Chợ Quán, TP.HCM</span></p>
              </section>
              <section class="footer-column">
                <h2>Danh mục</h2>
                <a href="products.html">Sữa tươi</a>
                <a href="products.html">Sữa hộp</a>
                <a href="products.html">Sữa hạt</a>
              </section>
            </div>
            <div class="footer-bottom">
              <span>© 2026 MilkHouse. All rights reserved.</span>
              <button class="footer-top" type="button" data-scroll-top aria-label="Lên đầu trang">${iconSVG("arrow-up")}</button>
            </div>
          </footer>
        `,
      );
    }

    installIcons();
  }

  function setupNavigation() {
    const current = window.location.pathname.split("/").pop() || "index.html";
    $$("a[href]").forEach((link) => {
      const href = link.getAttribute("href");
      if (href === current) link.classList.add("is-active");
    });
  }

  function setupGlobalActions() {
    document.addEventListener("click", (event) => {
      if (event.target.closest("[data-logout]")) {
        logoutAccount();
        showToast("Đã đăng xuất.");
        if (document.body.dataset.page === "auth") {
          window.location.reload();
        }
      }
      if (event.target.closest("[data-admin-logout]")) {
        logoutAdmin();
      }
      const menuButton = event.target.closest("[data-menu-toggle]");
      if (menuButton) {
        const nav = $("[data-main-nav]");
        if (nav) nav.classList.toggle("is-open");
      }
      if (event.target.closest("[data-scroll-top]")) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }

  window.MilkShop = Object.freeze({
    $,
    $$,
    clone,
    readJSON,
    writeJSON,
    makeInitialState,
    getState,
    saveState,
    withState,
    escapeHTML,
    normalizeText,
    formatMoney,
    formatDate,
    formatInputDate,
    formatInputMonth,
    productById,
    currentCustomerSession,
    currentAdminSession,
    currentAccount,
    hasRole,
    redirectForRole,
    safeNextUrl,
    resolvePostLoginUrl,
    currentUser,
    currentCartKey,
    mergeGuestCart,
    loginAccount,
    registerCustomer,
    logoutAccount,
    logoutAdmin,
    getCartItems,
    cartSubtotal,
    cartCount,
    addToCart,
    updateCartItem,
    removeCartItem,
    clearCart,
    createOrder,
    productImage,
    showToast,
    showLoading,
    emptyState,
    errorState,
    statusClass,
    renderStatus,
    renderProductCard,
    updateShell,
    pulseCart,
    animateAdd,
    bindCartButtons,
    paginate,
    renderPagination,
    filterProducts,
    populateCategorySelect,
    installPullToRefresh,
    requireRoleAccess,
    paidOrders,
    orderRevenue,
    bestSellers,
    productReviews,
    reviewSummary,
    purchasedProductIds,
    canReviewProduct,
    submitProductReview,
    renderStars,
    renderMetric,
    renderBarList,
    iconSVG,
    installIcons,
  });

  document.addEventListener("DOMContentLoaded", () => {
    getState();
    installCustomerShell();
    setupNavigation();
    setupGlobalActions();
    updateShell();
    if (!requireRoleAccess()) return;
    document.dispatchEvent(new CustomEvent("milkshop:ready"));
  });
})();
