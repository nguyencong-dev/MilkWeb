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

  function initAdminDashboard() {
    const state = getState();
    const revenue = orderRevenue(paidOrders(state));
    const lowStock = state.products.filter((product) => product.stock <= 30);

    renderMetric("[data-kpi-revenue]", formatMoney(revenue));
    renderMetric("[data-kpi-orders]", String(state.orders.length));
    renderMetric("[data-kpi-users]", String(state.users.length));
    renderMetric("[data-kpi-low-stock]", String(lowStock.length));

    const recent = $("[data-recent-orders]");
    if (recent) {
      recent.innerHTML = state.orders
        .slice(0, 6)
        .map(
          (order) => `
          <tr>
            <td>${escapeHTML(order.id)}</td>
            <td>${escapeHTML(order.customerName)}</td>
            <td>${formatMoney(order.total)}</td>
            <td>${renderStatus(order.status)}</td>
          </tr>
        `,
        )
        .join("");
    }

    const lowStockHost = $("[data-low-stock]");
    if (lowStockHost) {
      lowStockHost.innerHTML = lowStock.length
        ? lowStock
            .map((product) => `<li><span>${escapeHTML(product.name)}</span><strong>${Number(product.stock)}</strong></li>`)
            .join("")
        : "<li><span>Không có sản phẩm tồn kho thấp</span><strong>0</strong></li>";
    }

    renderBarList(
      $("[data-best-seller-bars]"),
      bestSellers(state).map((product) => ({
        label: product.name,
        value: product.sold,
        display: `${product.sold} sp`,
      })),
    );
  }

  document.addEventListener("milkshop:ready", initAdminDashboard);
})();
