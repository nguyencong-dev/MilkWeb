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
  } = window.MilkShop;

  function initOrdersPage() {
    const host = $("[data-order-list]");
    const user = currentUser();
    if (!host) return;
    if (!user) {
      host.innerHTML = emptyState("Bạn cần đăng nhập", "Lịch sử đơn hàng được lưu theo tài khoản khách hàng.", "auth.html", "Đăng nhập");
      return;
    }

    const orders = getState().orders.filter((order) => order.userId === user.id);
    if (!orders.length) {
      host.innerHTML = emptyState("Chưa có đơn hàng", "Sau khi thanh toán, đơn hàng sẽ xuất hiện tại đây.", "products.html", "Mua sản phẩm");
      return;
    }

    host.innerHTML = orders
      .map(
        (order) => `
        <article class="order-card">
          <div class="order-head">
            <div>
              <h3>${escapeHTML(order.id)}</h3>
              <p>${formatDate(order.createdAt)}</p>
            </div>
            ${renderStatus(order.status)}
          </div>
          <div class="order-items">
            ${order.items
              .map(
                (item) => `
                <div>
                  <span>${escapeHTML(item.name)} × ${Number(item.quantity)}</span>
                  <a class="review-link" href="product-detail.html?id=${encodeURIComponent(item.productId)}#reviews">Đánh giá</a>
                  <strong>${formatMoney(item.price * item.quantity)}</strong>
                </div>
              `,
              )
              .join("")}
          </div>
          <div class="order-foot">
            <span>${escapeHTML(order.paymentMethod)}</span>
            <strong>${formatMoney(order.total)}</strong>
          </div>
        </article>
      `,
      )
      .join("");
  }

  document.addEventListener("milkshop:ready", initOrdersPage);
})();
