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
  });

  /* ------------------------------------------------------------------ */
  /* Filter chips (size / colour) — visual toggle only, demo-scope       */
  /* ------------------------------------------------------------------ */

  $$('.size-chip').forEach((chip) => {
    chip.addEventListener('click', () => chip.classList.toggle('is-active'));
  });
  $$('.color-chip').forEach((chip) => {
    chip.addEventListener('click', () => chip.classList.toggle('is-active'));
  });

  /* ------------------------------------------------------------------ */
  /* Sort by                                                             */
  /* ------------------------------------------------------------------ */

  const sortSelect = $('#sortSelect');
  const productGrid = $('#productGrid');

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
  /* Wishlist                                                            */
  /* ------------------------------------------------------------------ */

  const wishlistCountEl = $('#wishlistCount');
  let wishlistCount = 0;

  $$('[data-wishlist]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const active = btn.classList.toggle('is-active');
      wishlistCount += active ? 1 : -1;
      wishlistCount = Math.max(0, wishlistCount);
      wishlistCountEl.textContent = String(wishlistCount);
      const productName = btn.closest('.product-card')?.dataset.name || 'Item';
      showToast(active ? `${productName} added to wishlist` : `${productName} removed from wishlist`);
    });
  });

  /* ------------------------------------------------------------------ */
  /* Cart (demo-scope in-memory cart)                                    */
  /* ------------------------------------------------------------------ */

  const cartCountEl = $('#cartCount');
  const cartItemsEl = $('#cartItems');
  let cart = [];

  function renderCart() {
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
        cartCountEl.textContent = String(cart.length);
        renderCart();
      });
    });
  }

  function addToCart(name, price, image) {
    cart.push({ name, price, image });
    cartCountEl.textContent = String(cart.length);
    renderCart();
    showToast(`${name} added to bag`);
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
