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

  function initAuthPage() {
    const account = currentAccount();
    const accountPanel = $("[data-account-panel]");
    const formsPanel = $("[data-auth-forms]");
    const loginForm = $("#loginForm");
    const registerForm = $("#registerForm");

    function renderAccount() {
      if (!accountPanel) return;
      const current = currentUser();
      if (!current) {
        accountPanel.hidden = true;
        if (formsPanel) formsPanel.hidden = false;
        return;
      }

      const orderCount = getState().orders.filter((order) => order.userId === current.id).length;
      const isAdmin = current.role === "admin";
      accountPanel.hidden = false;
      if (formsPanel) formsPanel.hidden = true;
      accountPanel.innerHTML = `
        <div class="account-card">
          <h2>Xin chào, ${escapeHTML(current.name)}</h2>
          <p>${escapeHTML(current.email)} · ${escapeHTML(current.phone || "Chưa có số điện thoại")}</p>
          <dl class="info-list">
            <div><dt>Địa chỉ</dt><dd>${escapeHTML(current.address || "Chưa cập nhật")}</dd></div>
            <div><dt>Vai trò</dt><dd>${isAdmin ? "Admin" : "Khách hàng"}</dd></div>
            <div><dt>${isAdmin ? "Quyền quản trị" : "Lịch sử mua hàng"}</dt><dd>${isAdmin ? "Toàn bộ chức năng admin" : `${orderCount} đơn hàng`}</dd></div>
          </dl>
          <div class="inline-actions">
            ${isAdmin ? '<a class="btn btn-primary" href="admin-dashboard.html">Vào admin</a>' : '<a class="btn btn-primary" href="orders.html">Xem đơn hàng</a>'}
            <button class="btn btn-ghost" type="button" data-logout>Đăng xuất</button>
          </div>
        </div>
      `;
    }

    $$("[data-auth-tab]").forEach((tab) => {
      tab.addEventListener("click", () => {
        $$("[data-auth-tab]").forEach((item) => item.classList.toggle("is-active", item === tab));
        $$("[data-auth-pane]").forEach((pane) => {
          pane.hidden = pane.dataset.authPane !== tab.dataset.authTab;
        });
      });
    });

    if (loginForm) {
      loginForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const formData = new FormData(loginForm);
        try {
          const loggedIn = loginAccount(formData.get("email"), formData.get("password"));
          showToast("Đăng nhập thành công.");
          window.location.href = resolvePostLoginUrl(loggedIn);
        } catch (error) {
          showToast(error.message, "error");
        }
      });
    }

    if (registerForm) {
      registerForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const formData = new FormData(registerForm);
        try {
          registerCustomer({
            name: formData.get("name"),
            email: formData.get("email"),
            password: formData.get("password"),
            phone: formData.get("phone"),
            address: formData.get("address"),
          });
          mergeGuestCart(currentUser().id);
          showToast("Đăng ký thành công.");
          window.location.href = resolvePostLoginUrl(currentUser());
        } catch (error) {
          showToast(error.message, "error");
        }
      });
    }

    renderAccount();
    if (account) updateShell();
  }

  document.addEventListener("milkshop:ready", initAuthPage);
})();
