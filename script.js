/* ==========================================================================
   ARAYA — Luxury Abaya Collection
   Vanilla JS interactions. No external dependencies.
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* Utilities                                                          */
  /* ------------------------------------------------------------------ */

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Trap focus within a container while it is open (basic a11y helper). */
  function trapFocus(container) {
    const focusable = $$('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])', container);
    if (!focusable.length) return () => {};
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    function handleKeydown(e) {
      if (e.key !== 'Tab') return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    container.addEventListener('keydown', handleKeydown);
    return () => container.removeEventListener('keydown', handleKeydown);
  }

  /* ------------------------------------------------------------------ */
  /* Toast feedback                                                     */
  /* ------------------------------------------------------------------ */

  const toastEl = $('#toastMessage');
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2400);
  }

  /* ------------------------------------------------------------------ */
  /* Header: transparent-over-hero, solid-on-scroll                     */
  /* ------------------------------------------------------------------ */

  const header = $('#siteHeader');
  const hero = $('.hero');

  function updateHeaderState() {
    if (!header) return;

    // Pages with no hero section (e.g. Accessories) have nothing to be
    // transparent over, so the header stays permanently solid.
    if (!hero) {
      header.classList.add('is-scrolled');
      header.classList.remove('is-transparent');
      return;
    }

    const scrollY = window.scrollY;
    const heroHeight = hero.offsetHeight;

    header.classList.toggle('is-scrolled', scrollY > 40);

    // Transparent only while the hero is visible behind the header AND we
    // haven't scrolled past it yet.
    const overHero = scrollY < heroHeight - 80;
    header.classList.toggle('is-transparent', overHero && scrollY <= 40);
  }

  window.addEventListener('scroll', updateHeaderState, { passive: true });
  updateHeaderState();

  /* ------------------------------------------------------------------ */
  /* Generic open/close panel helper (mobile menu, filters, cart, search)*/
  /* ------------------------------------------------------------------ */

  const overlay = $('#overlay');
  let releaseFocusTrap = null;
  let lastFocusedEl = null;

  function openPanel(panelEl, toggleBtn) {
    lastFocusedEl = document.activeElement;
    panelEl.classList.add('is-open');
    panelEl.setAttribute('aria-hidden', 'false');
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'true');
    if (overlay) overlay.classList.add('is-visible');
    document.body.style.overflow = 'hidden';
    releaseFocusTrap = trapFocus(panelEl);
    const focusTarget = $('a, button, input, select', panelEl);
    if (focusTarget) focusTarget.focus();
  }

  function closePanel(panelEl, toggleBtn) {
    panelEl.classList.remove('is-open');
    panelEl.setAttribute('aria-hidden', 'true');
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
    if (overlay) overlay.classList.remove('is-visible');
    document.body.style.overflow = '';
    if (releaseFocusTrap) releaseFocusTrap();
    if (lastFocusedEl) lastFocusedEl.focus();
  }

  /* Mobile menu */
  const mobileMenu = $('#mobileMenu');
  const mobileMenuToggle = $('#mobileMenuToggle');
  const mobileMenuClose = $('#mobileMenuClose');

  mobileMenuToggle && mobileMenuToggle.addEventListener('click', () => openPanel(mobileMenu, mobileMenuToggle));
  mobileMenuClose && mobileMenuClose.addEventListener('click', () => closePanel(mobileMenu, mobileMenuToggle));

  /* Search panel (inline expand, not overlay-based) */
  const searchPanel = $('#searchPanel');
  const searchToggle = $('#searchToggle');
  const searchClose = $('#searchClose');

  function toggleSearch(forceOpen) {
    const open = forceOpen !== undefined ? forceOpen : !searchPanel.classList.contains('is-open');
    searchPanel.classList.toggle('is-open', open);
    searchToggle.setAttribute('aria-expanded', String(open));
    if (open) {
      const input = $('input', searchPanel);
      if (input) setTimeout(() => input.focus(), 200);
    }
  }
  searchToggle && searchToggle.addEventListener('click', () => toggleSearch());
  searchClose && searchClose.addEventListener('click', () => toggleSearch(false));

  /* Filter drawer (mobile only — desktop sidebar is always visible) */
  const filterPanel = $('#filterPanel');
  const filterToggle = $('#filterToggle');
  const filterClose = $('#filterClose');
  const applyFilters = $('#applyFilters');

  filterToggle && filterToggle.addEventListener('click', () => openPanel(filterPanel, filterToggle));
  filterClose && filterClose.addEventListener('click', () => closePanel(filterPanel, filterToggle));
  applyFilters && applyFilters.addEventListener('click', () => closePanel(filterPanel, filterToggle));

  /* Cart drawer */
  const cartPanel = $('#cartPanel');
  const cartToggle = $('#cartToggle');
  const cartClose = $('#cartClose');
  const cartOverlay = $('#cartOverlay');

  function openCart() {
    if (wishlistPanel && wishlistPanel.classList.contains('is-open')) closeWishlist();
    resetCartFooterVisibility();
    renderCart();
    cartPanel.classList.add('is-open');
    cartPanel.setAttribute('aria-hidden', 'false');
    cartToggle.setAttribute('aria-expanded', 'true');
    cartOverlay.classList.add('is-visible');
    document.body.style.overflow = 'hidden';
  }
  function closeCart() {
    cartPanel.classList.remove('is-open');
    cartPanel.setAttribute('aria-hidden', 'true');
    cartToggle.setAttribute('aria-expanded', 'false');
    cartOverlay.classList.remove('is-visible');
    document.body.style.overflow = '';
  }
  cartToggle && cartToggle.addEventListener('click', openCart);
  cartClose && cartClose.addEventListener('click', closeCart);
  cartOverlay && cartOverlay.addEventListener('click', closeCart);

  /* Shared overlay closes whichever mobile/filter drawer is open */
  overlay && overlay.addEventListener('click', () => {
    if (mobileMenu.classList.contains('is-open')) closePanel(mobileMenu, mobileMenuToggle);
    if (filterPanel && filterPanel.classList.contains('is-open')) closePanel(filterPanel, filterToggle);
  });

  /* Escape key closes any open panel */
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (mobileMenu.classList.contains('is-open')) closePanel(mobileMenu, mobileMenuToggle);
    if (filterPanel && filterPanel.classList.contains('is-open')) closePanel(filterPanel, filterToggle);
    if (cartPanel.classList.contains('is-open')) closeCart();
    if (searchPanel.classList.contains('is-open')) toggleSearch(false);
    if (quickviewModal.classList.contains('is-open')) closeQuickview();
    if (wishlistPanel && wishlistPanel.classList.contains('is-open')) closeWishlist();
    if (contactModal && contactModal.classList.contains('is-open')) closeContactModal();
  });

  /* ------------------------------------------------------------------ */
  /* Product filters — category, size, colour, fabric, price, availability */
  /* ------------------------------------------------------------------ */

  const productGrid = $('#productGrid');
  const resultCountEl = $('#resultCount');
  const priceSlider = $('input[type="range"][id^="priceMin"]');

  function updatePriceLabel() {
    if (!priceSlider) return;
    const wrap = priceSlider.closest('.price-range');
    const label = wrap ? wrap.querySelector('.price-values span:last-child') : null;
    if (label) label.textContent = `Up to MVR ${Number(priceSlider.value).toLocaleString()}`;
  }

  function getCheckedValues(filterType) {
    return $$(`.filter-group[data-filter-type="${filterType}"] input[type="checkbox"]:checked`).map((b) => b.value);
  }

  function getActiveChipValues(selector) {
    return $$(selector).filter((chip) => chip.classList.contains('is-active')).map((chip) => chip.dataset.value);
  }

  function applyProductFilters() {
    if (!productGrid) return;
    const cards = $$('.product-card', productGrid);
    if (!cards.length) return;

    const activeCategories = getCheckedValues('category');
    const activeFabrics = getCheckedValues('fabric');
    const activeAvailability = getCheckedValues('availability');
    const activeSizes = getActiveChipValues('.size-chip');
    const activeColors = getActiveChipValues('.color-chip');
    const maxPrice = priceSlider ? Number(priceSlider.value) : Infinity;

    let visibleCount = 0;

    cards.forEach((card) => {
      const price = Number(card.dataset.price || 0);
      const category = card.dataset.category || '';
      const fabric = card.dataset.fabric || '';
      const availability = card.dataset.availability || 'in-stock';
      const sizes = (card.dataset.sizes || '').split(' ').filter(Boolean);
      const colors = (card.dataset.colors || '').split(' ').filter(Boolean);

      const matchesCategory = !activeCategories.length || activeCategories.includes(category);
      const matchesFabric = !activeFabrics.length || activeFabrics.includes(fabric);
      const matchesAvailability = !activeAvailability.length || activeAvailability.includes(availability);
      const matchesSize = !activeSizes.length || activeSizes.some((s) => sizes.includes(s));
      const matchesColor = !activeColors.length || activeColors.some((c) => colors.includes(c));
      const matchesPrice = price <= maxPrice;

      const isMatch = matchesCategory && matchesFabric && matchesAvailability && matchesSize && matchesColor && matchesPrice;
      card.classList.toggle('is-filtered-out', !isMatch);
      if (isMatch) visibleCount += 1;
    });

    if (resultCountEl) resultCountEl.textContent = String(visibleCount);

    const noResultsEl = $('#noResultsMessage');
    if (noResultsEl) noResultsEl.classList.toggle('is-visible', visibleCount === 0);
  }

  function resetAllFilters() {
    $$('.filter-group[data-filter-type] input[type="checkbox"]').forEach((box) => { box.checked = false; });
    $$('.size-chip.is-active, .color-chip.is-active').forEach((chip) => chip.classList.remove('is-active'));
    if (priceSlider) {
      priceSlider.value = priceSlider.max;
      updatePriceLabel();
    }
    applyProductFilters();
  }

  $$('.filter-group[data-filter-type] input[type="checkbox"]').forEach((box) => {
    box.addEventListener('change', applyProductFilters);
  });

  $$('.size-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      chip.classList.toggle('is-active');
      applyProductFilters();
    });
  });

  $$('.color-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      chip.classList.toggle('is-active');
      applyProductFilters();
    });
  });

  priceSlider && priceSlider.addEventListener('input', () => {
    updatePriceLabel();
    applyProductFilters();
  });

  $$('#clearFilters, #clearFiltersInline').forEach((btn) => btn.addEventListener('click', resetAllFilters));

  updatePriceLabel();
  applyProductFilters();

  /* ------------------------------------------------------------------ */
  /* Sort by                                                             */
  /* ------------------------------------------------------------------ */

  const sortSelect = $('#sortSelect');

  function sortProducts(criteria) {
    const cards = $$('.product-card', productGrid);
    const sorted = cards.slice().sort((a, b) => {
      const priceA = parseFloat(a.dataset.price);
      const priceB = parseFloat(b.dataset.price);
      const nameA = a.dataset.name;
      const nameB = b.dataset.name;

      switch (criteria) {
        case 'Price: Low to High':
          return priceA - priceB;
        case 'Price: High to Low':
          return priceB - priceA;
        case 'New Arrivals':
          // Cards flagged "New" (badge-new present) float to the top
          return Number(!!b.querySelector('.badge-new')) - Number(!!a.querySelector('.badge-new'));
        case 'Best Selling':
        case 'Popularity':
          // Demo-scope: alphabetical stand-in for a real popularity metric
          return nameA.localeCompare(nameB);
        default:
          return 0; // Featured = original DOM order
      }
    });

    sorted.forEach((card) => productGrid.appendChild(card));
  }

  sortSelect && sortSelect.addEventListener('change', (e) => sortProducts(e.target.value));

  /* ------------------------------------------------------------------ */
  /* Wishlist (drawer-based, mirrors the cart)                          */
  /* ------------------------------------------------------------------ */

  const wishlistCountEl = $('#wishlistCount');
  const wishlistPanel = $('#wishlistPanel');
  const wishlistToggle = $('#wishlistToggle');
  const wishlistClose = $('#wishlistClose');
  const wishlistOverlay = $('#wishlistOverlay');
  const wishlistItemsEl = $('#wishlistItems');
  const wishlistMoveAllBtn = $('#wishlistMoveAll');
  let wishlist = [];

  function openWishlist() {
    if (!wishlistPanel) return;
    if (cartPanel && cartPanel.classList.contains('is-open')) closeCart();
    wishlistPanel.classList.add('is-open');
    wishlistPanel.setAttribute('aria-hidden', 'false');
    if (wishlistToggle) wishlistToggle.setAttribute('aria-expanded', 'true');
    if (wishlistOverlay) wishlistOverlay.classList.add('is-visible');
    document.body.style.overflow = 'hidden';
  }
  function closeWishlist() {
    if (!wishlistPanel) return;
    wishlistPanel.classList.remove('is-open');
    wishlistPanel.setAttribute('aria-hidden', 'true');
    if (wishlistToggle) wishlistToggle.setAttribute('aria-expanded', 'false');
    if (wishlistOverlay) wishlistOverlay.classList.remove('is-visible');
    document.body.style.overflow = '';
  }
  wishlistToggle && wishlistToggle.addEventListener('click', openWishlist);
  wishlistClose && wishlistClose.addEventListener('click', closeWishlist);
  wishlistOverlay && wishlistOverlay.addEventListener('click', closeWishlist);

  function renderWishlist() {
    if (wishlistCountEl) wishlistCountEl.textContent = String(wishlist.length);
    if (!wishlistItemsEl) return;

    if (!wishlist.length) {
      wishlistItemsEl.innerHTML = '<p class="cart-empty">Your wishlist is empty.</p>';
      if (wishlistMoveAllBtn) wishlistMoveAllBtn.disabled = true;
      return;
    }
    if (wishlistMoveAllBtn) wishlistMoveAllBtn.disabled = false;

    wishlistItemsEl.innerHTML = wishlist.map((item, index) => `
      <div class="cart-line-item">
        <img src="${item.image}" alt="" loading="lazy">
        <div class="cart-line-info">
          <h4>${item.name}</h4>
          <p class="product-price">${item.price}</p>
          <button class="cart-line-remove" data-wishlist-remove-index="${index}" type="button">Remove</button>
        </div>
      </div>
    `).join('');

    $$('[data-wishlist-remove-index]', wishlistItemsEl).forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.wishlistRemoveIndex);
        const removed = wishlist[idx];
        wishlist.splice(idx, 1);
        syncWishlistHeartButtons();
        renderWishlist();
        if (removed) showToast(`${removed.name} removed from wishlist`);
      });
    });
  }

  /** Keep every heart button on the page in sync with the wishlist array (a product may appear in more than one grid). */
  function syncWishlistHeartButtons() {
    $$('[data-wishlist]').forEach((btn) => {
      const card = btn.closest('.product-card');
      const name = card ? card.dataset.name : null;
      const inWishlist = name && wishlist.some((item) => item.name === name);
      btn.classList.toggle('is-active', Boolean(inWishlist));
      btn.setAttribute('aria-pressed', String(Boolean(inWishlist)));
    });
  }

  $$('[data-wishlist]').forEach((btn) => {
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', () => {
      const card = btn.closest('.product-card');
      if (!card) return;
      const name = card.dataset.name;
      const priceNum = Number(card.dataset.price || 0);
      const price = `MVR ${priceNum.toLocaleString()}`;
      const image = $('.img-primary', card)?.src || '';

      const existingIndex = wishlist.findIndex((item) => item.name === name);
      if (existingIndex > -1) {
        wishlist.splice(existingIndex, 1);
        showToast(`${name} removed from wishlist`);
      } else {
        wishlist.push({ name, price, image });
        showToast(`${name} added to wishlist`);
      }
      syncWishlistHeartButtons();
      renderWishlist();
    });
  });

  wishlistMoveAllBtn && wishlistMoveAllBtn.addEventListener('click', () => {
    if (!wishlist.length) return;
    wishlist.forEach((item) => addToCart(item.name, item.price, item.image, { silent: true }));
    const movedCount = wishlist.length;
    wishlist = [];
    syncWishlistHeartButtons();
    renderWishlist();
    showToast(`${movedCount} item${movedCount > 1 ? 's' : ''} moved to your bag`);
    closeWishlist();
    openCart();
  });

  renderWishlist();

  /* ------------------------------------------------------------------ */
  /* Cart (demo-scope in-memory cart)                                    */
  /* ------------------------------------------------------------------ */

  const cartCountEl = $('#cartCount');
  const cartItemsEl = $('#cartItems');
  const cartFooter = $('.cart-drawer-footer');
  const checkoutBtn = $('#checkoutBtn');
  let cart = [];

  function renderCart() {
    if (cartCountEl) cartCountEl.textContent = String(cart.length);
    if (!cartItemsEl) return;

    if (!cart.length) {
      cartItemsEl.innerHTML = '<p class="cart-empty">Your bag is currently empty.</p>';
      return;
    }
    cartItemsEl.innerHTML = cart.map((item, index) => `
      <div class="cart-line-item">
        <img src="${item.image}" alt="" loading="lazy">
        <div class="cart-line-info">
          <h4>${item.name}</h4>
          <p class="product-price">${item.price}</p>
          <button class="cart-line-remove" data-remove-index="${index}" type="button">Remove</button>
        </div>
      </div>
    `).join('');

    $$('[data-remove-index]', cartItemsEl).forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.removeIndex);
        cart.splice(idx, 1);
        renderCart();
      });
    });
  }

  function addToCart(name, price, image, opts) {
    cart.push({ name, price, image });
    renderCart();
    if (!opts || !opts.silent) showToast(`${name} added to bag`);
  }

  $$('[data-quickadd]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.product-card');
      if (!card) return;
      const name = card.dataset.name;
      const priceNum = Number(card.dataset.price || 0);
      const price = `MVR ${priceNum.toLocaleString()}`;
      const image = $('.img-primary', card)?.src || '';
      addToCart(name, price, image);
    });
  });

  checkoutBtn && checkoutBtn.addEventListener('click', () => {
    if (!cart.length || !cartItemsEl) return;
    const orderTotal = cart.reduce((sum, item) => sum + (parseFloat(item.price.replace(/[^0-9.]/g, '')) || 0), 0);
    cartItemsEl.innerHTML = `
      <div class="checkout-confirmation">
        <i class="bi bi-check-circle"></i>
        <h3>Request Received</h3>
        <p>Thank you — your order request for <strong>MVR ${orderTotal.toLocaleString()}</strong> has been
          received. We'll reach out shortly to confirm payment and delivery details.</p>
      </div>`;
    if (cartFooter) cartFooter.style.display = 'none';
    cart = [];
    if (cartCountEl) cartCountEl.textContent = '0';
  });

  /* Reset the checkout confirmation view whenever the cart drawer is re-opened empty-to-fresh */
  function resetCartFooterVisibility() {
    if (cartFooter) cartFooter.style.display = '';
  }

  /* ------------------------------------------------------------------ */
  /* Quick View modal                                                    */
  /* ------------------------------------------------------------------ */

  const quickviewModal = $('#quickviewModal');
  const quickviewOverlay = $('#quickviewOverlay');
  const quickviewClose = $('#quickviewClose');
  const qvImage = $('#qvImage');
  const qvTitle = $('#qvTitle');
  const qvPrice = $('#qvPrice');
  const qvAddToBag = $('#qvAddToBag');
  let releaseQvFocusTrap = null;
  let qvLastFocused = null;

  function openQuickview(name, price, image) {
    qvLastFocused = document.activeElement;
    qvImage.src = image;
    qvImage.alt = name;
    qvTitle.textContent = name;
    qvPrice.textContent = price;
    quickviewModal.classList.add('is-open');
    quickviewModal.setAttribute('aria-hidden', 'false');
    quickviewOverlay.classList.add('is-visible');
    document.body.style.overflow = 'hidden';
    releaseQvFocusTrap = trapFocus(quickviewModal);
    quickviewClose.focus();
    qvAddToBag.onclick = () => {
      addToCart(name, price, image);
      closeQuickview();
    };
  }

  function closeQuickview() {
    quickviewModal.classList.remove('is-open');
    quickviewModal.setAttribute('aria-hidden', 'true');
    quickviewOverlay.classList.remove('is-visible');
    document.body.style.overflow = '';
    if (releaseQvFocusTrap) releaseQvFocusTrap();
    if (qvLastFocused) qvLastFocused.focus();
  }

  $$('[data-quickview]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.product-card');
      const image = $('.img-primary', card)?.src || '';
      openQuickview(btn.dataset.product, btn.dataset.price, image);
    });
  });

  quickviewClose && quickviewClose.addEventListener('click', closeQuickview);
  quickviewOverlay && quickviewOverlay.addEventListener('click', closeQuickview);

  /* ------------------------------------------------------------------ */
  /* Contact Us modal                                                    */
  /* ------------------------------------------------------------------ */

  const contactModal = $('#contactModal');
  const contactOverlay = $('#contactOverlay');
  const contactClose = $('#contactModalClose');
  const contactForm = $('#contactForm');
  const contactNote = $('#contactFormNote');
  let releaseContactFocusTrap = null;
  let contactLastFocused = null;

  function openContactModal(e) {
    if (e) e.preventDefault();
    if (!contactModal) return;
    contactLastFocused = document.activeElement;
    contactModal.classList.add('is-open');
    contactModal.setAttribute('aria-hidden', 'false');
    if (contactOverlay) contactOverlay.classList.add('is-visible');
    document.body.style.overflow = 'hidden';
    releaseContactFocusTrap = trapFocus(contactModal);
    const firstInput = $('input, textarea', contactModal);
    if (firstInput) firstInput.focus();
  }

  function closeContactModal() {
    if (!contactModal) return;
    contactModal.classList.remove('is-open');
    contactModal.setAttribute('aria-hidden', 'true');
    if (contactOverlay) contactOverlay.classList.remove('is-visible');
    document.body.style.overflow = '';
    if (releaseContactFocusTrap) releaseContactFocusTrap();
    if (contactLastFocused) contactLastFocused.focus();
  }

  $$('[data-contact-trigger]').forEach((el) => el.addEventListener('click', openContactModal));
  contactClose && contactClose.addEventListener('click', closeContactModal);
  contactOverlay && contactOverlay.addEventListener('click', closeContactModal);

  contactForm && contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (contactNote) contactNote.textContent = "Thank you — we've received your message and will reply within 1–2 business days.";
    contactForm.reset();
  });

  /* ------------------------------------------------------------------ */
  /* Load more (demo-scope: reveals a "no more products" state)          */
  /* ------------------------------------------------------------------ */

  const loadMoreBtn = $('#loadMoreBtn');
  loadMoreBtn && loadMoreBtn.addEventListener('click', () => {
    loadMoreBtn.textContent = 'All Pieces Shown';
    loadMoreBtn.disabled = true;
    loadMoreBtn.style.opacity = '0.5';
    loadMoreBtn.style.cursor = 'default';
  });

  /* ------------------------------------------------------------------ */
  /* Newsletter form (demo-scope: no backend, confirms client-side)      */
  /* ------------------------------------------------------------------ */

  const newsletterForm = $('#newsletterForm');
  const newsletterNote = $('#newsletterNote');

  newsletterForm && newsletterForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = $('#newsletterEmail').value.trim();
    if (!email) return;
    newsletterNote.textContent = `Thank you — a confirmation has been sent to ${email}.`;
    newsletterForm.reset();
  });

  /* ------------------------------------------------------------------ */
  /* Scroll-triggered reveals + signature thread dividers                */
  /* ------------------------------------------------------------------ */

  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });

    $$('.reveal, .thread-divider').forEach((el) => revealObserver.observe(el));

    // Stagger product cards slightly as they enter view for a premium feel
    const cardObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
          setTimeout(() => entry.target.classList.add('is-visible'), (i % 4) * 90);
          cardObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    $$('.product-card').forEach((card) => cardObserver.observe(card));
  } else {
    // No IntersectionObserver support or reduced-motion preference:
    // show everything immediately, no animation.
    $$('.reveal, .thread-divider, .product-card').forEach((el) => el.classList.add('is-visible'));
  }

})();
