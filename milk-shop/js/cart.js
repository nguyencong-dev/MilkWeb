(function () {
  "use strict";

  const {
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
    renderMetric,
    renderBarList,
    installIcons,
  } = window.MilkShop;

  function renderCartPage() {
    const host = $("[data-cart-items]");
    const summary = $("[data-cart-summary]");
    if (!host || !summary) return;
    const layout = host.closest(".cart-layout");

    const state = getState();
    const items = getCartItems(state);
    if (!items.length) {
      layout?.classList.add("is-empty");
      host.innerHTML = emptyState("Giỏ hàng đang trống", "Bạn có thể thêm sữa hộp, sữa tươi hoặc sữa hạt.", "products.html", "Mua sắm ngay", false);
      summary.innerHTML = "";
      updateShell();
      return;
    }

    layout?.classList.remove("is-empty");
    host.innerHTML = items
      .map(
        (item) => `
        <article class="cart-item">
          <img src="${productImage(item.product)}" alt="${escapeHTML(item.product.name)}">
          <div class="cart-info">
            <h3>${escapeHTML(item.product.name)}</h3>
            <p>${escapeHTML(item.product.category)} · Còn ${Number(item.product.stock)}</p>
            <strong>${formatMoney(item.product.price)}</strong>
          </div>
          <label class="qty-control compact">
            <span>Số lượng</span>
            <input type="number" min="1" max="${Number(item.product.stock)}" value="${Number(item.quantity)}" data-cart-qty="${escapeHTML(item.productId)}">
          </label>
          <div class="line-total">${formatMoney(item.lineTotal)}</div>
          <button class="icon-btn danger" type="button" data-remove-cart="${escapeHTML(item.productId)}" aria-label="Xóa ${escapeHTML(item.product.name)}">×</button>
        </article>
      `,
      )
      .join("");

    const subtotal = cartSubtotal(state);
    const shipping = subtotal >= 250000 ? 0 : 18000;
    summary.innerHTML = `
      <div class="summary-panel">
        <h2>Tổng đơn hàng</h2>
        <div><span>Tạm tính</span><strong>${formatMoney(subtotal)}</strong></div>
        <div><span>Phí giao hàng</span><strong>${shipping ? formatMoney(shipping) : "Miễn phí"}</strong></div>
        <div class="summary-total"><span>Thanh toán</span><strong>${formatMoney(subtotal + shipping)}</strong></div>
        <a class="btn btn-primary btn-block" href="checkout.html"><span data-icon="credit-card"></span>Thanh toán</a>
        <a class="btn btn-ghost btn-block" href="products.html"><span data-icon="shopping-cart"></span>Tiếp tục mua</a>
      </div>
    `;
    installIcons(summary);
    updateShell();
  }

  function initCartPage() {
    const host = $("[data-cart-items]");
    if (!host) return;
    host.addEventListener("input", (event) => {
      const input = event.target.closest("[data-cart-qty]");
      if (!input) return;
      updateCartItem(input.dataset.cartQty, input.value);
      renderCartPage();
    });
    host.addEventListener("click", (event) => {
      const button = event.target.closest("[data-remove-cart]");
      if (!button) return;
      removeCartItem(button.dataset.removeCart);
      showToast("Đã xóa sản phẩm khỏi giỏ hàng.");
      renderCartPage();
    });
    renderCartPage();
  }

  document.addEventListener("milkshop:ready", initCartPage);
})();
