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
    productReviews,
    reviewSummary,
    renderStars,
    renderMetric,
    renderBarList,
  } = window.MilkShop;

  function initAdminProducts() {
    const form = $("#adminProductForm");
    const table = $("[data-admin-products]");
    const paginationHost = $("[data-admin-product-pagination]");
    const searchInput = $("#adminProductSearch");
    const categoryInput = $("#adminProductCategory");
    const resetButton = $("[data-product-reset]");
    const formTitle = $("[data-form-title]");
    const imageInput = $("#adminProductImage");
    const imagePreview = $("#adminProductImagePreview");
    const imagePlaceholder = $("[data-image-placeholder]");
    const imageClearButton = $("[data-image-clear]");
    const reviewPanel = $("[data-admin-review-panel]");
    let pendingImage = "";
    let selectedReviewProductId = "";
    let page = 1;

    populateCategorySelect(categoryInput, false);

    function setImagePreview(image) {
      pendingImage = image || "";
      if (imagePreview) {
        imagePreview.src = pendingImage;
        imagePreview.hidden = !pendingImage;
      }
      if (imagePlaceholder) imagePlaceholder.hidden = Boolean(pendingImage);
    }

    function resetForm() {
      form.reset();
      $("#productId").value = "";
      setImagePreview("");
      if (formTitle) formTitle.textContent = "Thêm sản phẩm";
    }

    function renderReviewPanel(productId = selectedReviewProductId) {
      if (!reviewPanel) return;
      const state = getState();
      const product = productId ? productById(productId, state) : null;
      if (!product) {
        reviewPanel.innerHTML = `
          <div class="panel-head">
            <h2>Đánh giá sản phẩm</h2>
            <span>Chọn “Xem đánh giá” ở bảng sản phẩm để xem chi tiết.</span>
          </div>
        `;
        return;
      }

      const reviews = productReviews(product.id, state);
      const summary = reviewSummary(product.id, state);
      reviewPanel.innerHTML = `
        <div class="panel-head">
          <div>
            <h2>Đánh giá: ${escapeHTML(product.name)}</h2>
            <p>${summary.count ? `${summary.average.toFixed(1)}/5 từ ${summary.count} đánh giá` : "Sản phẩm chưa có đánh giá"}</p>
          </div>
          ${renderStars(summary.average)}
        </div>
        <div class="admin-review-list">
          ${
            reviews.length
              ? reviews
                  .map(
                    (review) => `
                    <article>
                      <div>
                        <strong>${escapeHTML(review.customerName)}</strong>
                        <span>${formatDate(review.createdAt)} · Đơn ${escapeHTML(review.orderId || "--")}</span>
                      </div>
                      ${renderStars(review.rating)}
                      ${review.title ? `<h3>${escapeHTML(review.title)}</h3>` : ""}
                      <p>${escapeHTML(review.content)}</p>
                      ${review.experience ? `<blockquote>${escapeHTML(review.experience)}</blockquote>` : ""}
                    </article>
                  `,
                  )
                  .join("")
              : '<p class="admin-review-empty">Chưa có khách hàng đánh giá sản phẩm này.</p>'
          }
        </div>
      `;
    }

    function render() {
      const query = searchInput?.value || "";
      const products = filterProducts(getState().products, {
        query,
        category: "",
        price: "",
        sort: "name",
      });
      const data = paginate(products, page);
      page = data.page;
      table.innerHTML = data.items
        .map(
          (product) => `
          <tr>
            <td>
              <div class="table-product">
                <img src="${productImage(product)}" alt="${escapeHTML(product.name)}">
                <span>${escapeHTML(product.name)}</span>
              </div>
            </td>
            <td>${escapeHTML(product.category)}</td>
            <td>${formatMoney(product.price)}</td>
            <td>${Number(product.stock)}</td>
            <td>${Number(product.sold)}</td>
            <td>
              <button class="review-score-button" type="button" data-view-reviews="${escapeHTML(product.id)}">
                ${reviewSummary(product.id).count ? `${renderStars(reviewSummary(product.id).average)} ${reviewSummary(product.id).average.toFixed(1)}` : "Chưa có"}
              </button>
            </td>
            <td>
              <button class="table-action" type="button" data-edit-product="${escapeHTML(product.id)}">Sửa</button>
              <button class="table-action" type="button" data-view-reviews="${escapeHTML(product.id)}">Đánh giá</button>
              <button class="table-action danger" type="button" data-delete-product="${escapeHTML(product.id)}">Xóa</button>
            </td>
          </tr>
        `,
        )
        .join("");
      renderPagination(paginationHost, data, (nextPage) => {
        page = nextPage;
        render();
      });
    }

    if (form) {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const formData = new FormData(form);
        try {
          withState((state) => {
            const id = formData.get("id");
            const payload = {
              name: String(formData.get("name") || "").trim(),
              brand: String(formData.get("brand") || "").trim(),
              category: String(formData.get("category") || ""),
              price: Number(formData.get("price") || 0),
              oldPrice: Number(formData.get("oldPrice") || 0),
              stock: Number(formData.get("stock") || 0),
              description: String(formData.get("description") || "").trim(),
              nutrition: String(formData.get("nutrition") || "Canxi, protein, vitamin."),
              badge: String(formData.get("badge") || "Mới"),
              image: pendingImage,
            };
            if (!payload.name || !payload.category || payload.price <= 0) {
              throw new Error("Tên, danh mục và giá sản phẩm là bắt buộc.");
            }
            if (id) {
              const product = productById(id, state);
              Object.assign(product, payload);
            } else {
              state.products.unshift({
                id: `p${Date.now()}`,
                sold: 0,
                ...payload,
                oldPrice: payload.oldPrice || Math.round(payload.price * 1.12),
              });
            }
          });
          showToast("Đã lưu sản phẩm.");
          resetForm();
          render();
        } catch (error) {
          showToast(error.message, "error");
        }
      });
    }

    if (table) {
      table.addEventListener("click", (event) => {
        const editButton = event.target.closest("[data-edit-product]");
        const reviewButton = event.target.closest("[data-view-reviews]");
        const deleteButton = event.target.closest("[data-delete-product]");
        const state = getState();
        if (editButton) {
          const product = productById(editButton.dataset.editProduct, state);
          if (!product) return;
          $("#productId").value = product.id;
          $("#adminProductName").value = product.name;
          $("#adminProductBrand").value = product.brand;
          $("#adminProductCategory").value = product.category;
          $("#adminProductPrice").value = product.price;
          $("#adminProductOldPrice").value = product.oldPrice || "";
          $("#adminProductStock").value = product.stock;
          $("#adminProductBadge").value = product.badge || "";
          $("#adminProductNutrition").value = product.nutrition || "";
          $("#adminProductDescription").value = product.description || "";
          setImagePreview(product.image || "");
          if (formTitle) formTitle.textContent = "Sửa sản phẩm";
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        if (reviewButton) {
          selectedReviewProductId = reviewButton.dataset.viewReviews;
          renderReviewPanel(selectedReviewProductId);
          reviewPanel?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        if (deleteButton) {
          const product = productById(deleteButton.dataset.deleteProduct, state);
          if (!product) return;
          if (!window.confirm(`Xóa sản phẩm "${product.name}"?`)) return;
          withState((store) => {
            store.products = store.products.filter((item) => item.id !== product.id);
            store.reviews = (store.reviews || []).filter((review) => review.productId !== product.id);
            Object.keys(store.carts).forEach((key) => {
              store.carts[key] = (store.carts[key] || []).filter((item) => item.productId !== product.id);
            });
          });
          showToast("Đã xóa sản phẩm.");
          render();
        }
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        page = 1;
        render();
      });
    }
    if (imageInput) {
      imageInput.addEventListener("change", () => {
        const file = imageInput.files?.[0];
        if (!file) return;
        if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
          imageInput.value = "";
          showToast("Chỉ hỗ trợ ảnh PNG, JPG hoặc WebP.", "error");
          return;
        }
        if (file.size > 800 * 1024) {
          imageInput.value = "";
          showToast("Ảnh phải nhỏ hơn 800 KB để lưu trong trình duyệt.", "error");
          return;
        }
        const reader = new FileReader();
        reader.addEventListener("load", () => setImagePreview(String(reader.result || "")));
        reader.addEventListener("error", () => showToast("Không đọc được tệp ảnh.", "error"));
        reader.readAsDataURL(file);
      });
    }
    if (imageClearButton) {
      imageClearButton.addEventListener("click", () => {
        if (imageInput) imageInput.value = "";
        setImagePreview("");
      });
    }
    if (resetButton) resetButton.addEventListener("click", resetForm);
    resetForm();
    render();
    renderReviewPanel();
  }

  document.addEventListener("milkshop:ready", initAdminProducts);
})();
