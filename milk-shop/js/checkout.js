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

  function initCheckoutPage() {
    const host = $("[data-checkout-host]");
    const form = $("#checkoutForm");
    const orderSummary = $("[data-checkout-summary]");
    const user = currentUser();
    const items = getCartItems();

    if (!user) {
      host.innerHTML = emptyState("Bạn cần đăng nhập", "Đăng nhập hoặc đăng ký tài khoản để lưu thông tin và lịch sử mua hàng.", "auth.html", "Đăng nhập");
      return;
    }
    if (!items.length) {
      host.innerHTML = emptyState("Chưa có sản phẩm để thanh toán", "Hãy thêm sản phẩm vào giỏ trước khi tạo đơn hàng.", "products.html", "Mua sắm ngay");
      return;
    }

    $("#checkoutName").value = user.name || "";
    $("#checkoutPhone").value = user.phone || "";
    $("#checkoutAddress").value = user.address || "";

    function renderSummary() {
      const subtotal = cartSubtotal();
      const shipping = subtotal >= 250000 ? 0 : 18000;
      orderSummary.innerHTML = `
        <div class="summary-panel">
          <h2 class="summary-title"><span data-icon="shopping-cart"></span>Kiểm tra đơn</h2>
          ${items
            .map(
              (item) => `
              <div class="summary-line">
                <span>${escapeHTML(item.product.name)} × ${Number(item.quantity)}</span>
                <strong>${formatMoney(item.lineTotal)}</strong>
              </div>
            `,
            )
            .join("")}
          <div><span>Tạm tính</span><strong>${formatMoney(subtotal)}</strong></div>
          <div><span>Phí giao hàng</span><strong>${shipping ? formatMoney(shipping) : "Miễn phí"}</strong></div>
          <div class="summary-total"><span>Tổng cộng</span><strong>${formatMoney(subtotal + shipping)}</strong></div>
        </div>
      `;
      installIcons(orderSummary);
    }

    function toggleCardFields() {
      const method = form.paymentMethod.value;
      $$("[data-card-field]").forEach((field) => {
        field.hidden = method !== "Visa/MasterCard";
      });
    }

    form.addEventListener("change", toggleCardFields);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const formData = new FormData(form);
      const method = formData.get("paymentMethod");
      const cardNumber = String(formData.get("cardNumber") || "").replace(/\D/g, "");
      const expiry = String(formData.get("cardExpiry") || "").trim();
      const cvv = String(formData.get("cardCvv") || "").trim();

      try {
        if (method === "Visa/MasterCard") {
          if (cardNumber.length < 13 || cardNumber.length > 19 || !expiry || cvv.length < 3) {
            throw new Error("Vui lòng nhập thông tin thẻ hợp lệ để mô phỏng thanh toán.");
          }
        }
        const order = createOrder({
          name: formData.get("name"),
          phone: formData.get("phone"),
          address: formData.get("address"),
          paymentMethod: method,
          cardLast4: cardNumber ? cardNumber.slice(-4) : "",
        });
        clearCart(user.id);
        updateShell();
        showToast(`Đã tạo đơn hàng ${order.id}.`);
        window.location.href = "orders.html";
      } catch (error) {
        showToast(error.message, "error");
      }
    });

    toggleCardFields();
    renderSummary();
  }

  document.addEventListener("milkshop:ready", initCheckoutPage);
})();
