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

  function initAdminOrders() {
    const table = $("[data-admin-orders]");
    const paginationHost = $("[data-admin-order-pagination]");
    const statusFilter = $("#adminOrderStatus");
    const searchInput = $("#adminOrderSearch");
    let page = 1;

    function getFilteredOrders() {
      const query = normalizeText(searchInput?.value || "");
      const status = statusFilter?.value || "";
      return getState().orders.filter((order) => {
        const matchesStatus = !status || order.status === status;
        const matchesQuery =
          !query || normalizeText(`${order.id} ${order.customerName} ${order.phone} ${order.address}`).includes(query);
        return matchesStatus && matchesQuery;
      });
    }

    function render() {
      const orders = getFilteredOrders();
      const data = paginate(orders, page);
      page = data.page;
      table.innerHTML = data.items.length
        ? data.items
            .map(
              (order) => `
              <tr>
                <td>${escapeHTML(order.id)}</td>
                <td>${escapeHTML(order.customerName)}<br><small>${escapeHTML(order.phone)}</small></td>
                <td>${formatDate(order.createdAt)}</td>
                <td>${order.items.reduce((sum, item) => sum + item.quantity, 0)} sp</td>
                <td>${formatMoney(order.total)}</td>
                <td>
                  <select data-order-status="${escapeHTML(order.id)}">
                    ${["Đang xử lý", "Đã thanh toán", "Đã giao", "Đã hủy"]
                      .map((status) => `<option value="${status}" ${status === order.status ? "selected" : ""}>${status}</option>`)
                      .join("")}
                  </select>
                </td>
              </tr>
            `,
            )
            .join("")
        : `<tr><td colspan="6">${emptyState("Không có đơn phù hợp", "Thử đổi trạng thái hoặc từ khóa tìm kiếm.", "", "")}</td></tr>`;
      renderPagination(paginationHost, data, (nextPage) => {
        page = nextPage;
        render();
      });
    }

    table.addEventListener("change", (event) => {
      const select = event.target.closest("[data-order-status]");
      if (!select) return;
      withState((state) => {
        const order = state.orders.find((item) => item.id === select.dataset.orderStatus);
        if (order) order.status = select.value;
      });
      showToast("Đã cập nhật trạng thái đơn hàng.");
      render();
    });

    [statusFilter, searchInput].forEach((control) => {
      if (!control) return;
      control.addEventListener("input", () => {
        page = 1;
        render();
      });
      control.addEventListener("change", () => {
        page = 1;
        render();
      });
    });

    render();
  }

  document.addEventListener("milkshop:ready", initAdminOrders);
})();
