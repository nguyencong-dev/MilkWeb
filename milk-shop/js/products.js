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
    requireRoleAccess,
    paidOrders,
    orderRevenue,
    bestSellers,
    renderMetric,
    renderBarList,
  } = window.MilkShop;

  function initProductsPage() {
    const list = $("[data-product-list]");
    const paginationHost = $("[data-product-pagination]");
    const resultText = $("[data-product-results]");
    const searchInput = $("#productSearch");
    const categorySelect = $("#categoryFilter");
    const priceSelect = $("#priceFilter");
    const sortSelect = $("#sortFilter");
    const toolbar = searchInput?.closest("form");
    const refreshButton = $("[data-refresh]");
    let page = 1;

    populateCategorySelect(categorySelect);
    const params = new URLSearchParams(window.location.search);
    if (params.get("category")) categorySelect.value = params.get("category");

    function readFilters() {
      return {
        query: searchInput?.value || "",
        category: categorySelect?.value || "",
        price: priceSelect?.value || "",
        sort: sortSelect?.value || "popular",
      };
    }

    let appliedFilters = readFilters();

    function render() {
      try {
        showLoading(list, 8);
        setTimeout(() => {
          const filtered = filterProducts(getState().products, appliedFilters);
          const data = paginate(filtered, page);
          page = data.page;

          if (resultText) {
            resultText.textContent = `${filtered.length} sản phẩm phù hợp`;
          }
          if (!filtered.length) {
            list.innerHTML = emptyState("Không có sản phẩm phù hợp", "Thử đổi từ khóa, danh mục hoặc khoảng giá.", "", "");
            paginationHost.innerHTML = "";
            return;
          }
          list.innerHTML = data.items.map(renderProductCard).join("");
          renderPagination(paginationHost, data, (nextPage) => {
            page = nextPage;
            render();
            window.scrollTo({ top: 0, behavior: "smooth" });
          });
        }, 220);
      } catch (error) {
        list.innerHTML = errorState("Không tải được danh sách", error.message);
      }
    }

    function applyFilters() {
      appliedFilters = readFilters();
      page = 1;
      render();
    }

    if (toolbar) {
      toolbar.addEventListener("submit", (event) => {
        event.preventDefault();
      });
    }

    if (refreshButton) {
      refreshButton.addEventListener("click", () => {
        refreshButton.classList.add("is-loading");
        setTimeout(() => {
          applyFilters();
          refreshButton.classList.remove("is-loading");
          showToast("Đã áp dụng bộ lọc.");
        }, 350);
      });
    }

    bindCartButtons(list);
    render();
  }

  document.addEventListener("milkshop:ready", initProductsPage);
})();
