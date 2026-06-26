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

  function initHomePage() {
    const grid = $("[data-featured-products]");
    const categoryWrap = $("[data-category-tiles]");
    const state = getState();
    const totalProducts = $("[data-total-products]");
    if (totalProducts) totalProducts.textContent = String(state.products.length);

    if (grid) {
      const featured = state.products
        .slice()
        .sort((a, b) => b.sold - a.sold)
        .slice(0, 4);
      grid.innerHTML = featured.map(renderProductCard).join("");
      bindCartButtons(grid);
    }
    if (categoryWrap) {
      categoryWrap.innerHTML = state.categories
        .map((category) => {
          const count = state.products.filter((product) => product.category === category).length;
          return `
            <a class="category-tile" href="products.html?category=${encodeURIComponent(category)}">
              <span>${escapeHTML(category)}</span>
              <strong>${count} sản phẩm</strong>
            </a>
          `;
        })
        .join("");
    }
  }

  document.addEventListener("milkshop:ready", initHomePage);
})();
