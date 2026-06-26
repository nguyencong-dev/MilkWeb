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
    canReviewProduct,
    submitProductReview,
    renderStars,
    renderMetric,
    renderBarList,
  } = window.MilkShop;

  function renderReviewSummary(productId) {
    const summary = reviewSummary(productId);
    const node = $("[data-review-summary]");
    if (!node) return;
    node.innerHTML = summary.count
      ? `${renderStars(summary.average, `${summary.average.toFixed(1)} trên 5 sao`)} <strong>${summary.average.toFixed(1)}/5</strong> (${summary.count} đánh giá)`
      : "Chưa có đánh giá";
  }

  function renderReviewList(productId) {
    const host = $("[data-review-list]");
    if (!host) return;
    const reviews = productReviews(productId);
    host.innerHTML = reviews.length
      ? reviews
          .map(
            (review) => `
            <article class="review-card">
              <div class="review-card-head">
                <div>
                  <strong>${escapeHTML(review.customerName)}</strong>
                  <span>Đơn ${escapeHTML(review.orderId || "đã mua")}</span>
                </div>
                ${renderStars(review.rating)}
              </div>
              ${review.title ? `<h4>${escapeHTML(review.title)}</h4>` : ""}
              <p>${escapeHTML(review.content)}</p>
              ${review.experience ? `<blockquote>${escapeHTML(review.experience)}</blockquote>` : ""}
              <time>${formatDate(review.createdAt)}</time>
            </article>
          `,
          )
          .join("")
      : emptyState("Chưa có đánh giá", "Hãy là khách hàng đầu tiên chia sẻ cảm nhận sau khi mua sản phẩm.", "", "", false);
  }

  function renderReviewForm(product) {
    const host = $("[data-review-form]");
    if (!host) return;
    const user = currentUser();
    const state = getState();
    if (!user) {
      host.innerHTML = emptyState("Đăng nhập để đánh giá", "Bạn cần đăng nhập tài khoản đã mua sản phẩm.", `auth.html?next=${encodeURIComponent(`product-detail.html?id=${product.id}#reviews`)}`, "Đăng nhập", false);
      return;
    }
    if (!canReviewProduct(product.id, user, state)) {
      host.innerHTML = emptyState("Chỉ khách đã mua mới được đánh giá", "Sau khi đơn hàng có sản phẩm này, form đánh giá sẽ mở tại đây.", "orders.html", "Xem đơn hàng", false);
      return;
    }

    const existing = productReviews(product.id, state).find((review) => review.userId === user.id);
    host.innerHTML = `
      <form class="review-form" data-product-review-form>
        <label class="field">
          <span>Số sao</span>
          <select name="rating" required>
            ${[5, 4, 3, 2, 1]
              .map((rating) => `<option value="${rating}" ${Number(existing?.rating || 5) === rating ? "selected" : ""}>${rating} sao</option>`)
              .join("")}
          </select>
        </label>
        <label class="field">
          <span>Tiêu đề</span>
          <input name="title" type="text" maxlength="80" value="${escapeHTML(existing?.title || "")}" placeholder="Ví dụ: Giao nhanh, sữa dễ uống">
        </label>
        <label class="field">
          <span>Nội dung đánh giá</span>
          <textarea name="content" required placeholder="Chia sẻ cảm nhận về chất lượng sản phẩm">${escapeHTML(existing?.content || "")}</textarea>
        </label>
        <label class="field">
          <span>Trải nghiệm mua hàng</span>
          <textarea name="experience" placeholder="Giao hàng, đóng gói, hỗ trợ khách hàng...">${escapeHTML(existing?.experience || "")}</textarea>
        </label>
        <button class="btn btn-primary" type="submit">${existing ? "Cập nhật đánh giá" : "Gửi đánh giá"}</button>
      </form>
    `;
  }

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
    const summary = reviewSummary(product.id, state);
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
        <div class="detail-rating">
          ${renderStars(summary.average)}
          <a href="#reviews">${summary.count ? `${summary.average.toFixed(1)}/5 từ ${summary.count} đánh giá` : "Chưa có đánh giá"}</a>
        </div>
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
          ${
            product.sourceUrl
              ? `<div><dt>Nguồn thông tin</dt><dd><a href="${escapeHTML(product.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHTML(product.sourceName || "Nguồn sản phẩm")}</a></dd></div>`
              : ""
          }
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
    renderReviewSummary(product.id);
    renderReviewList(product.id);
    renderReviewForm(product);

    const reviewFormHost = $("[data-review-form]");
    if (reviewFormHost) {
      reviewFormHost.addEventListener("submit", (event) => {
        const form = event.target.closest("[data-product-review-form]");
        if (!form) return;
        event.preventDefault();
        const formData = new FormData(form);
        try {
          submitProductReview(product.id, {
            rating: formData.get("rating"),
            title: formData.get("title"),
            content: formData.get("content"),
            experience: formData.get("experience"),
          });
          showToast("Đã lưu đánh giá của bạn.");
          renderReviewSummary(product.id);
          renderReviewList(product.id);
          renderReviewForm(product);
        } catch (error) {
          showToast(error.message, "error");
        }
      });
    }
  }

  document.addEventListener("milkshop:ready", initProductDetailPage);
})();
