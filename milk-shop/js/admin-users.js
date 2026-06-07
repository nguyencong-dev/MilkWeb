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

  function initAdminUsers() {
    const table = $("[data-admin-users]");
    const paginationHost = $("[data-admin-user-pagination]");
    const searchInput = $("#adminUserSearch");
    let page = 1;

    function render() {
      const query = normalizeText(searchInput?.value || "");
      const users = getState().users.filter(
        (user) => !query || normalizeText(`${user.name} ${user.email} ${user.phone} ${user.address}`).includes(query),
      );
      const data = paginate(users, page);
      page = data.page;
      table.innerHTML = data.items
        .map((user) => {
          const orderCount = getState().orders.filter((order) => order.userId === user.id).length;
          return `
            <tr>
              <td>${escapeHTML(user.name)}<br><small>${escapeHTML(user.email)}</small></td>
              <td>${escapeHTML(user.phone || "Chưa cập nhật")}</td>
              <td>${escapeHTML(user.address || "Chưa cập nhật")}</td>
              <td><span class="status-pill status-paid">${escapeHTML(user.role || "customer")}</span></td>
              <td>${orderCount}</td>
              <td>${user.locked ? '<span class="status-pill status-cancelled">Đã khóa</span>' : '<span class="status-pill status-delivered">Hoạt động</span>'}</td>
              <td>
                ${
                  user.role === "admin"
                    ? '<span class="status-pill status-paid">Bảo vệ</span>'
                    : `<button class="table-action" type="button" data-toggle-user="${escapeHTML(user.id)}">
                        ${user.locked ? "Mở khóa" : "Khóa"}
                      </button>`
                }
              </td>
            </tr>
          `;
        })
        .join("");
      renderPagination(paginationHost, data, (nextPage) => {
        page = nextPage;
        render();
      });
    }

    table.addEventListener("click", (event) => {
      const button = event.target.closest("[data-toggle-user]");
      if (!button) return;
      withState((state) => {
        const user = state.users.find((item) => item.id === button.dataset.toggleUser);
        if (user && user.role !== "admin") user.locked = !user.locked;
      });
      showToast("Đã cập nhật tài khoản người dùng.");
      render();
    });

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        page = 1;
        render();
      });
    }
    render();
  }

  document.addEventListener("milkshop:ready", initAdminUsers);
})();
