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
  } = window.MilkShop;

  function groupPerformanceByMonth(orders, year) {
    return Array.from({ length: 12 }, (_, index) => {
      const month = index + 1;
      const matches = orders.filter((order) => {
        const date = new Date(order.createdAt);
        return date.getFullYear() === year && date.getMonth() + 1 === month;
      });
      return {
        label: `T${month}`,
        revenue: orderRevenue(matches),
        orders: matches.length,
      };
    });
  }

  function groupPerformanceByDay(orders, monthValue) {
    const [year, month] = monthValue.split("-").map(Number);
    const days = new Date(year, month, 0).getDate();
    return Array.from({ length: days }, (_, index) => {
      const day = index + 1;
      const matches = orders.filter((order) => {
        const date = new Date(order.createdAt);
        return date.getFullYear() === year && date.getMonth() + 1 === month && date.getDate() === day;
      });
      return {
        label: String(day).padStart(2, "0"),
        revenue: orderRevenue(matches),
        orders: matches.length,
      };
    });
  }

  function renderCorrelationChart(host, series) {
    if (!host) return;
    const width = 900;
    const height = 340;
    const padding = { top: 24, right: 24, bottom: 42, left: 54 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;
    const maxRevenue = Math.max(1, ...series.map((item) => item.revenue));
    const maxOrders = Math.max(1, ...series.map((item) => item.orders));
    const slot = chartWidth / Math.max(1, series.length);
    const barWidth = Math.max(5, Math.min(24, slot * 0.58));
    const pointX = (index) => padding.left + slot * index + slot / 2;
    const revenueY = (value) => padding.top + chartHeight - (value / maxRevenue) * chartHeight;
    const ordersY = (value) => padding.top + chartHeight - (value / maxOrders) * chartHeight;
    const labelStep = Math.max(1, Math.ceil(series.length / 12));
    const linePoints = series.map((item, index) => `${pointX(index)},${ordersY(item.orders)}`).join(" ");

    const grid = Array.from({ length: 5 }, (_, index) => {
      const y = padding.top + (chartHeight / 4) * index;
      const value = maxRevenue * (1 - index / 4);
      return `<line class="grid-line" x1="${padding.left}" y1="${y}" x2="${width - padding.right}" y2="${y}"/>
        <text x="${padding.left - 8}" y="${y + 4}" text-anchor="end">${escapeHTML(formatMoney(value))}</text>`;
    }).join("");

    const bars = series
      .map((item, index) => {
        const x = pointX(index) - barWidth / 2;
        const y = revenueY(item.revenue);
        return `<rect class="revenue-bar" x="${x}" y="${y}" width="${barWidth}" height="${padding.top + chartHeight - y}" rx="4">
          <title>${escapeHTML(`${item.label}: ${formatMoney(item.revenue)}, ${item.orders} đơn`)}</title>
        </rect>`;
      })
      .join("");

    const points = series
      .map(
        (item, index) => `<circle class="order-point" cx="${pointX(index)}" cy="${ordersY(item.orders)}" r="4">
          <title>${escapeHTML(`${item.label}: ${item.orders} đơn`)}</title>
        </circle>`,
      )
      .join("");

    const labels = series
      .map((item, index) =>
        index % labelStep === 0
          ? `<text x="${pointX(index)}" y="${height - 14}" text-anchor="middle">${escapeHTML(item.label)}</text>`
          : "",
      )
      .join("");

    host.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Biểu đồ tương quan doanh thu và số đơn">
      ${grid}
      ${bars}
      <polyline class="order-line" points="${linePoints}"/>
      ${points}
      ${labels}
    </svg>`;
  }

  function initAdminDashboard() {
    const state = getState();
    const orders = paidOrders(state);
    const revenue = orderRevenue(orders);
    const lowStock = state.products.filter((product) => product.stock <= 30);

    renderMetric("[data-kpi-revenue]", formatMoney(revenue));
    renderMetric("[data-kpi-orders]", String(orders.length));
    renderMetric("[data-kpi-average]", formatMoney(orders.length ? revenue / orders.length : 0));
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

    const sellerHost = $("[data-best-sellers]");
    if (sellerHost) {
      sellerHost.innerHTML = bestSellers(state, 8)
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

    const modeInput = $("#reportMode");
    const monthInput = $("#reportMonth");
    if (monthInput) monthInput.value = formatInputMonth();

    function renderAnalytics() {
      const currentOrders = paidOrders(getState());
      const monthValue = monthInput?.value || formatInputMonth();
      const mode = modeInput?.value || "day";
      const series =
        mode === "month"
          ? groupPerformanceByMonth(currentOrders, Number(monthValue.slice(0, 4)))
          : groupPerformanceByDay(currentOrders, monthValue);
      renderCorrelationChart($("[data-correlation-chart]"), series);
    }

    [modeInput, monthInput].forEach((control) => {
      if (control) control.addEventListener("change", renderAnalytics);
    });
    renderAnalytics();
  }

  document.addEventListener("milkshop:ready", initAdminDashboard);
})();
