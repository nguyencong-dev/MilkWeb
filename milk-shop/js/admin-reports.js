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

  function groupRevenueByMonth(orders, year) {
    return Array.from({ length: 12 }, (_, index) => {
      const month = index + 1;
      const total = orders
        .filter((order) => {
          const date = new Date(order.createdAt);
          return date.getFullYear() === year && date.getMonth() + 1 === month;
        })
        .reduce((sum, order) => sum + order.total, 0);
      return {
        label: `T${month}`,
        value: total,
        display: formatMoney(total),
      };
    });
  }

  function groupRevenueByDay(orders, monthValue) {
    const [year, month] = monthValue.split("-").map(Number);
    const days = new Date(year, month, 0).getDate();
    return Array.from({ length: days }, (_, index) => {
      const day = index + 1;
      const total = orders
        .filter((order) => {
          const date = new Date(order.createdAt);
          return date.getFullYear() === year && date.getMonth() + 1 === month && date.getDate() === day;
        })
        .reduce((sum, order) => sum + order.total, 0);
      return {
        label: String(day).padStart(2, "0"),
        value: total,
        display: formatMoney(total),
      };
    });
  }

  function initAdminReports() {
    const modeInput = $("#reportMode");
    const monthInput = $("#reportMonth");
    const chart = $("[data-report-chart]");
    const sellerHost = $("[data-report-sellers]");
    const state = getState();

    if (monthInput) monthInput.value = formatInputMonth();

    function render() {
      const orders = paidOrders(getState());
      const mode = modeInput?.value || "day";
      const monthValue = monthInput?.value || formatInputMonth();
      const year = Number(monthValue.slice(0, 4));
      const series = mode === "month" ? groupRevenueByMonth(orders, year) : groupRevenueByDay(orders, monthValue);
      renderBarList(chart, series.filter((item) => item.value > 0).length ? series : series.slice(0, mode === "month" ? 12 : 10));

      renderMetric("[data-report-revenue]", formatMoney(orderRevenue(orders)));
      renderMetric("[data-report-order-count]", String(orders.length));
      renderMetric("[data-report-average]", formatMoney(orders.length ? orderRevenue(orders) / orders.length : 0));
      renderMetric("[data-report-date]", new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit" }).format(new Date()));

      if (sellerHost) {
        sellerHost.innerHTML = bestSellers(getState(), 8)
          .map(
            (product, index) => `
            <li>
              <span>${index + 1}. ${escapeHTML(product.name)}</span>
              <strong>${Number(product.sold)} sp</strong>
            </li>
          `,
          )
          .join("");
      }
    }

    [modeInput, monthInput].forEach((control) => {
      if (control) control.addEventListener("change", render);
    });
    render();
  }

  document.addEventListener("milkshop:ready", initAdminReports);
})();
