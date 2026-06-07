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

  function initProductDetailPage() {
    const host = $("[data-product-detail]");
    const related = $("[data-related-products]");
    if (!host) return;

    const id = new URLSearchParams(window.location.search).get("id");
    const state = getState();
    const product = productById(id, state);
    if (!product) {
      host.innerHTML = errorState("Không tìm thấy sản phẩm", "Sản phẩm có thể đã bị xóa hoặc đường dẫn không đúng.");
      return;
    }

    document.title = `${product.name} | MilkHouse`;
    host.innerHTML = `
      <div class="detail-media">
        <img src="${productImage(product)}" alt="${escapeHTML(product.name)}">
      </div>
      <div class="detail-content">
        <div class="product-meta">
          <span>${escapeHTML(product.category)}</span>
          <span>${escapeHTML(product.brand)}</span>
        </div>
        <h1>${escapeHTML(product.name)}</h1>
        <p class="detail-description">${escapeHTML(product.description)}</p>
        <div class="price-row detail-price">
          <strong>${formatMoney(product.price)}</strong>
          <span>${formatMoney(product.oldPrice)}</span>
        </div>
        <div class="inventory-box">
          <span>Tồn kho</span>
          <strong>${Number(product.stock)} sản phẩm</strong>
        </div>
        <dl class="info-list">
          <div><dt>Dinh dưỡng</dt><dd>${escapeHTML(product.nutrition)}</dd></div>
          <div><dt>Đã bán</dt><dd>${Number(product.sold)} sản phẩm</dd></div>
          <div><dt>Giao hàng</dt><dd>Miễn phí từ ${formatMoney(250000)}</dd></div>
        </dl>
        <div class="detail-actions">
          <label class="qty-control">
            <span>Số lượng</span>
            <input id="detailQty" type="number" min="1" max="${Number(product.stock)}" value="1">
          </label>
          <button class="btn btn-primary btn-large" type="button" data-add-cart="${escapeHTML(product.id)}" data-qty-source="#detailQty" ${product.stock <= 0 ? "disabled" : ""}>
            Thêm vào giỏ hàng
          </button>
          <a class="btn btn-ghost btn-large" href="cart.html">Xem giỏ</a>
        </div>
      </div>
    `;

    if (related) {
      const relatedProducts = state.products
        .filter((item) => item.id !== product.id)
        .slice(0, 4);
      related.innerHTML = relatedProducts.length
        ? relatedProducts.map(renderProductCard).join("")
        : emptyState("Chưa có sản phẩm liên quan", "Vui lòng xem thêm trong danh mục sản phẩm.", "products.html", "Xem sản phẩm");
      bindCartButtons(related);
    }
    bindCartButtons(host);
  }

  document.addEventListener("milkshop:ready", initProductDetailPage);
})();
