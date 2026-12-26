/**
 * Section-B Coffee (SBC) — Full Sanctuary Menu Explorer & Practical Live Visual Website Editor
 * Supports inline editing for ALL readable text, replacing any <video> / <source>, swapping any <img>,
 * editing button/anchor URLs live, uploading MP4/WebM/images, and syncing live to disk + Supabase!
 */
(function () {
  let cmsData = {};
  let dirtyFields = {};
  let editModeActive = false;

  function getByPath(obj, pathStr) {
    return pathStr.split('.').reduce((acc, k) => (acc && acc[k] !== undefined ? acc[k] : undefined), obj);
  }

  function setByPath(obj, pathStr, val) {
    const keys = pathStr.split('.');
    let cur = obj;
    for (let i = 0; i < keys.length - 1; i++) {
      if (!cur[keys[i]] || typeof cur[keys[i]] !== 'object') cur[keys[i]] = {};
      cur = cur[keys[i]];
    }
    cur[keys[keys.length - 1]] = val;
  }

  function applyVideoSource(vidEl, url, posterUrl) {
    if (!vidEl || !url) return;
    const srcEl = vidEl.querySelector('source');
    if (srcEl) {
      srcEl.setAttribute('src', url);
    }
    vidEl.setAttribute('src', url);
    if (posterUrl) vidEl.setAttribute('poster', posterUrl);
    try {
      vidEl.load();
      vidEl.play().catch(() => {});
    } catch (_) {}
  }

  // ---------------------------------------------------------------------------
  // 1. HYDRATE LIVE CMS WEBSITE CONTENT (Text, Videos, Images, Links)
  // ---------------------------------------------------------------------------
  async function loadAndHydrateCms() {
    try {
      const res = await fetch('/api/cms/content');
      if (!res.ok) return;
      cmsData = await res.json();

      // Announcement Ribbon
      const annBar = document.getElementById('cmsAnnouncementBar');
      if (annBar && cmsData.announcement) {
        annBar.style.display = cmsData.announcement.enabled ? 'flex' : 'none';
        const ctaEl = annBar.querySelector('.cms-ann-cta');
        if (ctaEl && cmsData.announcement.ctaHref) {
          ctaEl.setAttribute('href', cmsData.announcement.ctaHref);
        }
      }

      // Hydrate all [data-cms] nodes
      document.querySelectorAll('[data-cms]').forEach((el) => {
        const key = el.getAttribute('data-cms');
        const val = getByPath(cmsData, key);
        if (typeof val === 'string' && val.trim().length > 0) {
          el.textContent = val;
        }
      });

      // Helper for page-scoped overrides so edits on /story don't collide with / or /franchise
      const pageKey = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
      const pageOverrides = (cmsData.pages && cmsData.pages[pageKey]) || {};

      // Hydrate universal per-element customText overrides (legacy global + page-scoped)
      const mergedText = Object.assign(
        {},
        cmsData.customText && typeof cmsData.customText === 'object' ? cmsData.customText : {},
        pageOverrides.customText && typeof pageOverrides.customText === 'object' ? pageOverrides.customText : {}
      );
      Object.entries(mergedText).forEach(([selector, val]) => {
        if (typeof val !== 'string' || !val.trim()) return;
        try {
          const target = document.querySelector(selector);
          if (target && !target.closest('#cmsVisualEditorDock')) {
            target.textContent = val;
          }
        } catch (_) {}
      });

      // Hydrate all [data-cms-href] links
      document.querySelectorAll('[data-cms-href]').forEach((el) => {
        const key = el.getAttribute('data-cms-href');
        const val = getByPath(cmsData, key);
        if (typeof val === 'string' && val.trim().length > 0) {
          el.setAttribute('href', val.trim());
        }
      });

      // Hydrate custom videos, images, and arbitrary anchor links (global + page-scoped)
      const media = cmsData.customMedia || {};
      const pMedia = pageOverrides.customMedia || {};
      const allVideos = Object.assign({}, media.videos || {}, pMedia.videos || {});
      const allImages = Object.assign({}, media.images || {}, pMedia.images || {});
      const allLinks = Object.assign({}, media.links || {}, pMedia.links || {});

      Object.entries(allVideos).forEach(([selector, cfg]) => {
        try {
          const vEl = document.querySelector(selector);
          if (vEl && cfg?.src) applyVideoSource(vEl, cfg.src, cfg.poster);
        } catch (_) {}
      });
      Object.entries(allImages).forEach(([selector, src]) => {
        try {
          const iEl = document.querySelector(selector);
          if (iEl && typeof src === 'string' && src.trim()) {
            iEl.setAttribute('src', src);
            const frame = iEl.closest('.team-portrait-frame');
            if (frame) {
              frame.classList.add('has-photo');
              iEl.classList.add('has-studio-photo');
            }
          }
        } catch (_) {}
      });
      Object.entries(allLinks).forEach(([selector, href]) => {
        try {
          const aEl = document.querySelector(selector);
          if (aEl && typeof href === 'string' && href.trim()) aEl.setAttribute('href', href);
        } catch (_) {}
      });
    } catch (err) {
      console.warn('CMS hydration skipped:', err);
    }
  }

  // ---------------------------------------------------------------------------
  // 2. ON-DEMAND FULL 25-CATEGORY SANCTUARY MENU MODAL (Zero Public Prices)
  // ---------------------------------------------------------------------------
  let allCatalogItems = [];
  let allCategories = [];
  let activeMenuCat = 'All';
  let showAllMenuItems = false;
  let menuHydrated = false;

  async function initFullMenuExplorer() {
    const modal = document.getElementById('fullMenuModal');
    const tabsEl = document.getElementById('fullMenuCategoryTabs');
    const gridEl = document.getElementById('fullMenuCatalogGrid');
    const searchEl = document.getElementById('fullMenuSearchInput');
    const moreWrap = document.getElementById('fullMenuShowMoreWrap');
    const moreBtn = document.getElementById('fullMenuShowMoreBtn');
    const openBtns = [document.getElementById('openFullMenuBtn'), document.getElementById('openFullMenuCardBtn')].filter(Boolean);
    const closeBtn = document.getElementById('closeFullMenuModalBtn');
    const backdrop = document.getElementById('fullMenuModalBackdrop');
    if (!tabsEl || !gridEl) return;

    function openFullMenu() {
      if (!modal) return;
      modal.style.display = 'flex';
      document.body.style.overflow = 'hidden';
      if (!menuHydrated) {
        menuHydrated = true;
        renderCategoryTabs();
        renderCatalogGrid();
      }
    }

    function closeFullMenu() {
      if (!modal) return;
      modal.style.display = 'none';
      document.body.style.overflow = '';
    }

    openBtns.forEach((b) => b.addEventListener('click', openFullMenu));
    closeBtn?.addEventListener('click', closeFullMenu);
    backdrop?.addEventListener('click', closeFullMenu);
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal && modal.style.display === 'flex') closeFullMenu();
    });

    gridEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-inspect-3d]')) {
        closeFullMenu();
      }
    });

    try {
      const res = await fetch('/api/menu');
      if (!res.ok) return;
      const catalog = await res.json();
      allCatalogItems = (catalog.items || []).filter((i) => i.active !== false);
      allCategories = catalog.categories || [];
    } catch (err) {
      console.warn('Menu catalog fetch skipped:', err);
      return;
    }

    function renderCategoryTabs() {
      const topperCount = allCatalogItems.filter((i) => i.topperGrade).length;
      const pills = [
        { id: 'All', label: `All (${allCatalogItems.length})`, icon: '✦' },
        { id: 'Toppers', label: `Cafe's Toppers (${topperCount})`, icon: '🏆' },
        ...allCategories.map((c) => {
          const cnt = allCatalogItems.filter((i) => i.category === c.id).length;
          return { id: c.id, label: `${c.id} (${cnt})`, icon: c.icon || '☕' };
        }),
      ];

      tabsEl.innerHTML = pills
        .map(
          (p) => `
        <button type="button" class="full-menu-cat-pill ${activeMenuCat === p.id ? 'active' : ''}" data-full-cat="${escapeAttr(p.id)}">
          <span>${p.icon}</span>
          <span>${escapeHtml(p.label)}</span>
        </button>
      `
        )
        .join('');
    }

    function renderCatalogGrid() {
      const q = (searchEl?.value || '').trim().toLowerCase();
      let filtered = allCatalogItems.filter((item) => {
        if (activeMenuCat === 'Toppers' && !item.topperGrade) return false;
        if (activeMenuCat !== 'All' && activeMenuCat !== 'Toppers' && item.category !== activeMenuCat) return false;
        if (q) {
          const hay = `${item.name} ${item.category} ${item.description} ${(item.flavorTags || []).join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const limit = showAllMenuItems || activeMenuCat !== 'All' || q.length > 0 ? filtered.length : 12;
      const visible = filtered.slice(0, limit);

      if (!visible.length) {
        gridEl.innerHTML = `<div class="full-menu-empty">No creations match "<strong>${escapeHtml(q)}</strong>". Try clearing the filter!</div>`;
        if (moreWrap) moreWrap.style.display = 'none';
        return;
      }

      gridEl.innerHTML = visible
        .map((item) => {
          const variantText =
            item.variants && item.variants.length > 1
              ? item.variants.map((v) => v.name).join(' · ')
              : item.variants?.[0]?.name || 'Craft Serve';
          return `
          <article class="full-menu-card">
            <div class="full-menu-thumb">
              <img src="${escapeAttr(item.image)}" alt="${escapeAttr(item.name)}" loading="lazy" decoding="async">
              <span class="full-menu-cat-tag">${escapeHtml(item.category)}</span>
              ${item.topperGrade ? `<span class="full-menu-grade-badge">Grade ${escapeHtml(item.topperGrade)}</span>` : ''}
            </div>
            <div class="full-menu-card-body">
              <div class="full-menu-meta-top">
                <span class="veg-dot" title="100% Vegetarian"></span>
                <span class="full-menu-variant">${escapeHtml(variantText)}</span>
              </div>
              <h4 class="full-menu-item-name">${escapeHtml(item.name)}</h4>
              <p class="full-menu-item-desc">${escapeHtml(item.description)}</p>
              <div class="full-menu-chips">
                ${(item.flavorTags || []).slice(0, 3).map((t) => `<span class="flavor-chip">${escapeHtml(t)}</span>`).join('')}
              </div>
              ${item.cupPreset ? `<button type="button" class="btn-inspect-3d btn-inspect-sm" data-inspect-3d="${escapeAttr(item.cupPreset)}">🔮 View Lineup ↑</button>` : ''}
            </div>
          </article>
        `;
        })
        .join('');

      if (moreWrap && moreBtn) {
        if (!showAllMenuItems && filtered.length > limit) {
          moreWrap.style.display = 'flex';
          moreBtn.querySelector('span').textContent = `Explore All ${filtered.length} Menu Creations ↓`;
        } else {
          moreWrap.style.display = 'none';
        }
      }
    }

    tabsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-full-cat]');
      if (!btn) return;
      activeMenuCat = btn.getAttribute('data-full-cat');
      renderCategoryTabs();
      renderCatalogGrid();
    });

    if (searchEl) searchEl.addEventListener('input', () => renderCatalogGrid());
    if (moreBtn) {
      moreBtn.addEventListener('click', () => {
        showAllMenuItems = true;
        renderCatalogGrid();
      });
    }
    window.sbcOpenFullMenuModal = openFullMenu;
  }

  // ---------------------------------------------------------------------------
  // 3. PRACTICAL ON-PAGE LIVE VISUAL CMS EDITOR (Text + Video + Image + Links)
  // ---------------------------------------------------------------------------
  async function verifyOperatorPassword() {
    const pass = window.prompt('🔐 Enter Operator Password to edit website live:');
    if (!pass) return false;
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'us@sectionbcoffee.com', password: pass }),
      });
      if (res.ok) {
        sessionStorage.setItem('sbc_admin_auth', 'verified');
        return true;
      }
    } catch (_) {}
    alert('Invalid operator credentials.');
    return false;
  }

  function getPageBucket() {
    const pageKey = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
    if (!cmsData.pages) cmsData.pages = {};
    if (!cmsData.pages[pageKey]) cmsData.pages[pageKey] = { customText: {}, customMedia: { videos: {}, images: {}, links: {} } };
    if (!cmsData.pages[pageKey].customText) cmsData.pages[pageKey].customText = {};
    if (!cmsData.pages[pageKey].customMedia) cmsData.pages[pageKey].customMedia = { videos: {}, images: {}, links: {} };
    return { pageKey, bucket: cmsData.pages[pageKey] };
  }

  async function checkAndMountLiveEditor() {
    const urlParams = new URLSearchParams(window.location.search);
    const wantsEdit = urlParams.get('edit') === '1';
    const wantsExit = urlParams.get('edit') === '0';
    if (wantsExit) {
      sessionStorage.removeItem('sbc_live_edit_mode');
      return;
    }
    const isVerified = sessionStorage.getItem('sbc_admin_auth') === 'verified';
    const stickyEdit = sessionStorage.getItem('sbc_live_edit_mode') === '1';

    if (wantsEdit && !isVerified) {
      const ok = await verifyOperatorPassword();
      if (!ok) {
        window.history.replaceState({}, '', window.location.pathname);
        return;
      }
    }

    if (wantsEdit || (isVerified && (stickyEdit || urlParams.get('cms') === '1'))) {
      sessionStorage.setItem('sbc_live_edit_mode', '1');
      activateVisualEditorMode();
    }

    window.addEventListener('keydown', async (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'E' || e.key === 'e')) {
        e.preventDefault();
        if (sessionStorage.getItem('sbc_admin_auth') !== 'verified') {
          const ok = await verifyOperatorPassword();
          if (!ok) return;
        }
        if (!editModeActive) activateVisualEditorMode();
      }
    });
  }

  function getDomTextSelector(el) {
    if (!el || el === document.body) return null;
    const parts = [];
    let cur = el;
    while (cur && cur !== document.body && cur.nodeType === 1) {
      if (cur.id) {
        parts.unshift(`#${CSS.escape(cur.id)}`);
        break;
      }
      const tag = cur.tagName.toLowerCase();
      let nth = 1;
      let sib = cur.previousElementSibling;
      while (sib) {
        if (sib.tagName === cur.tagName) nth++;
        sib = sib.previousElementSibling;
      }
      parts.unshift(`${tag}:nth-of-type(${nth})`);
      cur = cur.parentElement;
    }
    return parts.join(' > ');
  }

  function collectAllEditableElements() {
    const blockedClosest = '#cmsVisualEditorDock, #fullMenuModal, #easterEggModal, .sbc-menu-stage, .cms-live-modal-backdrop, script, style, svg, canvas';
    const blockTags = new Set(['DIV', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER', 'NAV', 'MAIN', 'UL', 'OL', 'FORM']);
    const candidates = document.querySelectorAll('h1, h2, h3, h4, h5, h6, p, span, a, button, strong, blockquote, li, small, label, [data-cms]');
    const chosen = [];

    candidates.forEach((el) => {
      if (el.closest(blockedClosest)) return;
      if (el.offsetParent === null && !el.closest('#cmsAnnouncementBar')) return;
      if (el.hasAttribute('data-cms')) {
        chosen.push(el);
        return;
      }
      const txt = (el.textContent || '').trim();
      if (!txt || txt.length > 600) return;
      const hasNestedCandidate = Array.from(el.children).some((c) => {
        if (blockTags.has(c.tagName)) return true;
        return (c.textContent || '').trim().length > 0 && c.tagName !== 'BR';
      });
      if (!hasNestedCandidate) chosen.push(el);
    });
    return chosen;
  }

  async function openLiveMediaReplacer(kind, targetEl) {
    const sel = getDomTextSelector(targetEl);
    if (!sel) return;

    let library = [];
    try {
      const mRes = await fetch('/api/media/list');
      if (mRes.ok) {
        const all = await mRes.json();
        library = all.filter((m) => (kind === 'video' ? m.kind === 'video' : m.kind !== 'video'));
      }
    } catch (_) {}

    const currentSrc =
      kind === 'video'
        ? targetEl.querySelector('source')?.getAttribute('src') || targetEl.getAttribute('src') || ''
        : targetEl.getAttribute('src') || '';
    const currentPoster = kind === 'video' ? targetEl.getAttribute('poster') || '' : '';

    const modalBg = document.createElement('div');
    modalBg.className = 'cms-live-modal-backdrop';
    modalBg.innerHTML = `
      <div class="cms-live-modal-card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.85rem;">
          <h3 style="margin:0; font-size:1.15rem;">${kind === 'video' ? '🎬 Replace Video Live' : '🖼️ Replace Photo Live'}</h3>
          <button type="button" id="cmsMediaClose" class="cms-dock-btn" style="background:#341E15;">✕</button>
        </div>
        <label style="display:block; font-size:0.74rem; font-weight:800; margin-bottom:4px;">Direct File URL or Path</label>
        <input type="text" id="cmsMediaUrlInput" class="cms-live-input" value="${escapeAttr(currentSrc)}" placeholder="/assets/uploads/...">

        ${kind === 'video' ? `
          <label style="display:block; font-size:0.74rem; font-weight:800; margin-bottom:4px;">Optional Thumbnail Poster Image URL</label>
          <input type="text" id="cmsMediaPosterInput" class="cms-live-input" value="${escapeAttr(currentPoster)}" placeholder="videos/posters/...">
        ` : ''}

        <label style="display:block; font-size:0.74rem; font-weight:800; margin-bottom:4px;">Or Upload from Computer (${kind === 'video' ? 'MP4 / WebM up to 50MB' : 'JPG / PNG / WebP'})</label>
        <input type="file" id="cmsMediaFileInput" class="cms-live-input" accept="${kind === 'video' ? 'video/mp4,video/webm,video/quicktime' : 'image/*'}">
        <div id="cmsMediaStatus" style="font-size:0.75rem; color:#0A4D34; font-weight:700; margin-bottom:0.65rem;"></div>

        ${library.length ? `
          <label style="display:block; font-size:0.74rem; font-weight:800; margin-bottom:6px;">Pick from SBC Library (${library.length})</label>
          <div class="cms-live-library-grid">
            ${library.slice(0, 24).map((m) => `<button type="button" class="cms-live-lib-item" data-pick-url="${escapeAttr(m.url)}" title="${escapeAttr(m.url)}">${escapeHtml(m.label)}</button>`).join('')}
          </div>
        ` : ''}

        <div style="display:flex; justify-content:flex-end; gap:8px;">
          <button type="button" id="cmsMediaCancel" class="cms-dock-btn" style="background:#6E5C54;">Cancel</button>
          <button type="button" id="cmsMediaApply" class="cms-dock-btn cms-dock-save">✓ Apply to Page</button>
        </div>
      </div>
    `;
    document.body.appendChild(modalBg);

    const urlInput = modalBg.querySelector('#cmsMediaUrlInput');
    const posterInput = modalBg.querySelector('#cmsMediaPosterInput');
    const fileInput = modalBg.querySelector('#cmsMediaFileInput');
    const statusEl = modalBg.querySelector('#cmsMediaStatus');

    modalBg.querySelectorAll('[data-pick-url]').forEach((btn) => {
      btn.addEventListener('click', () => {
        urlInput.value = btn.getAttribute('data-pick-url');
        statusEl.textContent = 'Selected library asset — click Apply to preview live.';
      });
    });

    fileInput.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      statusEl.textContent = `Uploading ${file.name}...`;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const upRes = await fetch('/api/media/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename: file.name, dataUrl: reader.result }),
          });
          const data = await upRes.json();
          if (upRes.ok && data.url) {
            urlInput.value = data.url;
            statusEl.textContent = `✓ Uploaded to ${data.url}`;
          } else {
            statusEl.textContent = `⚠ ${data.error || 'Upload failed'}`;
          }
        } catch (err) {
          statusEl.textContent = '⚠ Upload error: ' + err.message;
        }
      };
      reader.readAsDataURL(file);
    });

    const closeModal = () => modalBg.remove();
    modalBg.querySelector('#cmsMediaClose').onclick = closeModal;
    modalBg.querySelector('#cmsMediaCancel').onclick = closeModal;

    modalBg.querySelector('#cmsMediaApply').onclick = () => {
      const nextUrl = urlInput.value.trim();
      if (!nextUrl) return;
      if (!cmsData.customMedia) cmsData.customMedia = { videos: {}, images: {}, links: {} };

      const { pageKey, bucket } = getPageBucket();
      if (kind === 'video') {
        const pUrl = posterInput ? posterInput.value.trim() : '';
        applyVideoSource(targetEl, nextUrl, pUrl);
        if (!bucket.customMedia.videos) bucket.customMedia.videos = {};
        bucket.customMedia.videos[sel] = { src: nextUrl, poster: pUrl };
        dirtyFields[`video:${pageKey}:${sel}`] = nextUrl;
      } else {
        targetEl.setAttribute('src', nextUrl);
        const frame = targetEl.closest('.team-portrait-frame');
        if (frame) {
          frame.classList.add('has-photo');
          targetEl.classList.add('has-studio-photo');
        }
        if (!bucket.customMedia.images) bucket.customMedia.images = {};
        bucket.customMedia.images[sel] = nextUrl;
        dirtyFields[`image:${pageKey}:${sel}`] = nextUrl;
      }
      updateToolbarDirtyBadge();
      closeModal();
    };
  }

  function openAllImagesManager() {
    const imgs = Array.from(document.querySelectorAll('img')).filter(
      (img) =>
        !img.closest('#cmsVisualEditorDock, .cms-live-modal-backdrop') &&
        (img.classList.contains('team-portrait-img') || img.naturalWidth >= 40 || img.clientWidth >= 40 || img.getAttribute('src'))
    );
    const modalBg = document.createElement('div');
    modalBg.className = 'cms-live-modal-backdrop';
    modalBg.innerHTML = `
      <div class="cms-live-modal-card" style="max-width:860px; width:94vw;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.85rem;">
          <h3 style="margin:0; font-size:1.15rem;">🖼️ Replace Any Image (${imgs.length} found on page)</h3>
          <button type="button" id="cmsAllImgClose" class="cms-dock-btn" style="background:#341E15;">✕</button>
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(180px, 1fr)); gap:10px; max-height:60vh; overflow-y:auto; padding-right:4px;">
          ${imgs
            .map((img, i) => {
              const label = img.alt || img.id || `Image ${i + 1}`;
              const src = img.getAttribute('src') || '';
              return `
              <div style="border:1px solid rgba(52,30,21,0.16); border-radius:8px; padding:8px; background:#fff; display:flex; flex-direction:column; gap:6px;">
                <div style="height:105px; border-radius:6px; background:#f2ece2; overflow:hidden; display:grid; place-items:center;">
                  ${src ? `<img src="${escapeAttr(src)}" style="width:100%; height:100%; object-fit:cover;" alt="">` : `<span style="font-size:0.7rem; color:#6b5c52;">Empty slot</span>`}
                </div>
                <div style="font-size:0.72rem; font-weight:700; color:#1b1512; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeAttr(label)}">${escapeHtml(label)}</div>
                <button type="button" class="cms-dock-btn" style="width:100%; font-size:0.72rem; padding:5px 8px;" data-swap-img-idx="${i}">Swap Photo</button>
              </div>`;
            })
            .join('')}
        </div>
      </div>
    `;
    document.body.appendChild(modalBg);
    modalBg.querySelector('#cmsAllImgClose').onclick = () => modalBg.remove();
    modalBg.querySelectorAll('[data-swap-img-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = imgs[Number(btn.getAttribute('data-swap-img-idx'))];
        modalBg.remove();
        if (target) openLiveMediaReplacer('image', target);
      });
    });
  }

  function openAddItemModal() {
    const modalBg = document.createElement('div');
    modalBg.className = 'cms-live-modal-backdrop';
    modalBg.innerHTML = `
      <div class="cms-live-modal-card" style="max-width:560px; width:94vw;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.85rem;">
          <h3 style="margin:0; font-size:1.15rem;">➕ Add Drink or Dish (Website + Menu + TV)</h3>
          <button type="button" id="cmsAddClose" class="cms-dock-btn" style="background:#341E15;">✕</button>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
          <div>
            <label style="display:block; font-size:0.72rem; font-weight:800; margin-bottom:3px;">Item Name *</label>
            <input type="text" id="newItemName" class="cms-live-input" placeholder="e.g. Gingerbread Latte">
          </div>
          <div>
            <label style="display:block; font-size:0.72rem; font-weight:800; margin-bottom:3px;">Category *</label>
            <select id="newItemCat" class="cms-live-input">
              <option>Signatures</option>
              <option>Cold Coffee</option>
              <option>Iced Espresso</option>
              <option>Hot Slow Bar</option>
              <option>Matcha Bar</option>
              <option>Ice Tea</option>
              <option>Artisan Shakes</option>
              <option>Sparkling Coolers</option>
              <option>Bakery &amp; Food</option>
              <option>Desserts</option>
            </select>
          </div>
        </div>
        <label style="display:block; font-size:0.72rem; font-weight:800; margin-bottom:3px;">Short Description *</label>
        <input type="text" id="newItemDesc" class="cms-live-input" placeholder="Tasting profile shown on Website, Menu & TV">
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
          <div>
            <label style="display:block; font-size:0.72rem; font-weight:800; margin-bottom:3px;">Tasting Notes (comma-separated)</label>
            <input type="text" id="newItemNotes" class="cms-live-input" placeholder="Spiced Cinnamon, Creamy, Warm">
          </div>
          <div>
            <label style="display:block; font-size:0.72rem; font-weight:800; margin-bottom:3px;">TV Badge (Optional)</label>
            <select id="newItemBadge" class="cms-live-input">
              <option value="">None</option>
              <option value="★ MUST TRY">★ MUST TRY</option>
              <option value="❄ WINTER WARMER">❄ WINTER WARMER</option>
              <option value="★ NEW LAUNCH">★ NEW LAUNCH</option>
              <option value="★ CROWD FAVORITE">★ CROWD FAVORITE</option>
            </select>
          </div>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
          <div>
            <label style="display:block; font-size:0.72rem; font-weight:800; margin-bottom:3px;">Origin / Source</label>
            <input type="text" id="newItemOrigin" class="cms-live-input" placeholder="Chikmagalur Reserve">
          </div>
          <div>
            <label style="display:block; font-size:0.72rem; font-weight:800; margin-bottom:3px;">Method / Style</label>
            <input type="text" id="newItemProcess" class="cms-live-input" placeholder="Freshly Crafted To Order">
          </div>
        </div>
        <label style="display:block; font-size:0.72rem; font-weight:800; margin-bottom:3px;">Image URL or Upload Photo *</label>
        <input type="text" id="newItemImgUrl" class="cms-live-input" placeholder="assets/menu-cutouts/...">
        <input type="file" id="newItemImgFile" class="cms-live-input" accept="image/*">
        <div style="display:flex; align-items:center; gap:8px; margin-bottom:10px;">
          <input type="checkbox" id="newItemShowTv" checked>
          <label for="newItemShowTv" style="font-size:0.78rem; font-weight:700;">Also feature inside Playable Lineup &amp; TV Displays (/tv &amp; /tv-festive)</label>
        </div>
        <div id="newItemStatus" style="font-size:0.75rem; color:#0A4D34; font-weight:700; margin-bottom:8px;"></div>
        <div style="display:flex; justify-content:flex-end; gap:8px;">
          <button type="button" id="cmsAddCancel" class="cms-dock-btn" style="background:#6E5C54;">Cancel</button>
          <button type="button" id="cmsAddSave" class="cms-dock-btn cms-dock-save">✓ Add Live Everywhere</button>
        </div>
      </div>
    `;
    document.body.appendChild(modalBg);

    const statusEl = modalBg.querySelector('#newItemStatus');
    const urlInput = modalBg.querySelector('#newItemImgUrl');
    const fileInput = modalBg.querySelector('#newItemImgFile');

    fileInput.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      statusEl.textContent = `Uploading ${file.name}...`;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const upRes = await fetch('/api/media/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename: file.name, dataUrl: reader.result }),
          });
          const data = await upRes.json();
          if (upRes.ok && data.url) {
            urlInput.value = data.url;
            statusEl.textContent = `✓ Uploaded ${data.url}`;
          } else {
            statusEl.textContent = `⚠ ${data.error || 'Upload failed'}`;
          }
        } catch (err) {
          statusEl.textContent = `⚠ ${err.message}`;
        }
      };
      reader.readAsDataURL(file);
    });

    const close = () => modalBg.remove();
    modalBg.querySelector('#cmsAddClose').onclick = close;
    modalBg.querySelector('#cmsAddCancel').onclick = close;

    modalBg.querySelector('#cmsAddSave').onclick = async () => {
      const name = modalBg.querySelector('#newItemName').value.trim();
      const category = modalBg.querySelector('#newItemCat').value;
      const subtitle = modalBg.querySelector('#newItemDesc').value.trim();
      const notesRaw = modalBg.querySelector('#newItemNotes').value.trim();
      const badge = modalBg.querySelector('#newItemBadge').value;
      const origin = modalBg.querySelector('#newItemOrigin').value.trim() || 'Section-B House Craft';
      const process = modalBg.querySelector('#newItemProcess').value.trim() || 'Freshly Prepared To Order';
      const image = urlInput.value.trim() || 'assets/sbc-cup-cutout.png';
      const showTv = modalBg.querySelector('#newItemShowTv').checked;

      if (!name || !subtitle) {
        statusEl.textContent = '⚠ Please enter at least Name and Description.';
        return;
      }

      const notes = notesRaw ? notesRaw.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 3) : ['Fresh Craft', category];
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36);
      statusEl.textContent = 'Saving to Menu & TV...';

      // 1. Save to backend Menu catalog (for Full Menu Modal + POS)
      try {
        await fetch('/api/menu/items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: slug,
            name,
            category,
            description: subtitle,
            flavorTags: notes,
            image,
            cupPreset: showTv ? slug : '',
            active: true,
          }),
        });
      } catch (_) {}

      // 2. Save to customLineupItems for Playable Website Lineup & BOTH TV Displays
      if (showTv) {
        const lineupObj = {
          id: slug,
          category,
          chapter: `CUSTOM · ${category.toUpperCase()}`,
          name,
          subtitle,
          origin,
          process,
          notes,
          badge,
          backRows: [
            { title: `01 · ${category.toUpperCase()}`, detail: subtitle },
            { title: '02 · ORIGIN / SOURCE', detail: origin },
            { title: '03 · METHOD', detail: process },
          ],
          cutout: image,
          accentColor: '#C87D32',
          glowTint: 'rgba(200, 125, 50, 0.32)',
        };
        if (!Array.isArray(cmsData.customLineupItems)) cmsData.customLineupItems = [];
        cmsData.customLineupItems.push(lineupObj);
        dirtyFields[`lineup:${slug}`] = name;
        try {
          await fetch('/api/cms/content', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(cmsData),
          });
        } catch (_) {}
        if (typeof window.sbcReloadLineup === 'function') window.sbcReloadLineup(lineupObj);
      }

      statusEl.textContent = `✓ Added "${name}" live across Menu & TV!`;
      updateToolbarDirtyBadge();
      setTimeout(close, 900);
    };
  }
  window.sbcOpenAddItemModal = openAddItemModal;
  window.sbcOpenAllImagesManager = openAllImagesManager;

  function openLinkManagerModal() {
    const anchors = Array.from(document.querySelectorAll('a[href]')).filter(
      (a) => !a.closest('#cmsVisualEditorDock, #fullMenuModal, .sbc-menu-stage') && (a.textContent || '').trim().length > 0
    );

    const modalBg = document.createElement('div');
    modalBg.className = 'cms-live-modal-backdrop';
    modalBg.innerHTML = `
      <div class="cms-live-modal-card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.85rem;">
          <h3 style="margin:0; font-size:1.15rem;">🔗 Quick Links, Buttons &amp; Announcement URLs</h3>
          <button type="button" id="cmsLinksClose" class="cms-dock-btn" style="background:#341E15;">✕</button>
        </div>
        <div style="max-height:55vh; overflow-y:auto; padding-right:4px;">
          ${anchors
            .slice(0, 28)
            .map((a, idx) => {
              const sel = getDomTextSelector(a);
              return `
              <div style="margin-bottom:0.65rem; padding-bottom:0.6rem; border-bottom:1px solid rgba(52,30,21,0.12);">
                <div style="font-size:0.74rem; font-weight:800; color:#0A4D34; margin-bottom:3px;">${escapeHtml(a.textContent.trim().slice(0, 48))}</div>
                <input type="text" class="cms-live-input" style="margin:0;" data-link-sel="${escapeAttr(sel)}" data-link-idx="${idx}" value="${escapeAttr(a.getAttribute('href') || '')}">
              </div>`;
            })
            .join('')}
        </div>
        <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:0.8rem;">
          <button type="button" id="cmsLinksApply" class="cms-dock-btn cms-dock-save">✓ Apply Link Edits</button>
        </div>
      </div>
    `;
    document.body.appendChild(modalBg);

    modalBg.querySelector('#cmsLinksClose').onclick = () => modalBg.remove();
    modalBg.querySelector('#cmsLinksApply').onclick = () => {
      if (!cmsData.customMedia) cmsData.customMedia = { videos: {}, images: {}, links: {} };
      if (!cmsData.customMedia.links) cmsData.customMedia.links = {};
      modalBg.querySelectorAll('[data-link-sel]').forEach((inp) => {
        const sel = inp.getAttribute('data-link-sel');
        const nextHref = inp.value.trim();
        try {
          const a = document.querySelector(sel);
          if (a && a.getAttribute('href') !== nextHref) {
            a.setAttribute('href', nextHref);
            cmsData.customMedia.links[sel] = nextHref;
            const explicitHrefKey = a.getAttribute('data-cms-href');
            if (explicitHrefKey) setByPath(cmsData, explicitHrefKey, nextHref);
            dirtyFields[`link:${sel}`] = nextHref;
          }
        } catch (_) {}
      });
      updateToolbarDirtyBadge();
      modalBg.remove();
    };
  }

  function activateVisualEditorMode() {
    if (editModeActive) return;
    editModeActive = true;
    document.body.classList.add('cms-live-edit-mode');

    // 1. Make ALL readable text elements editable inline
    const editableEls = collectAllEditableElements();
    editableEls.forEach((el) => {
      el.setAttribute('contenteditable', 'true');
      el.setAttribute('data-cms-editable', '1');
      el.setAttribute('title', 'Click to edit text inline');

      el.addEventListener('click', (ev) => {
        if (editModeActive && !el.closest('#cmsVisualEditorDock') && (el.tagName === 'A' || el.tagName === 'BUTTON' || el.closest('a'))) {
          ev.preventDefault();
          ev.stopPropagation();
        }
      });

      el.addEventListener('input', () => {
        const val = el.textContent.trim();
        const explicitKey = el.getAttribute('data-cms');
        if (explicitKey) {
          dirtyFields[explicitKey] = val;
          setByPath(cmsData, explicitKey, val);
        } else {
          const sel = getDomTextSelector(el);
          if (sel) {
            const { pageKey, bucket } = getPageBucket();
            bucket.customText[sel] = val;
            dirtyFields[`custom:${pageKey}:${sel}`] = val;
          }
        }
        updateToolbarDirtyBadge();
      });
    });

    // 2. Mount "🎬 Replace Video" buttons directly onto every visible <video> container
    const videoEls = Array.from(document.querySelectorAll('video')).filter((v) => !v.closest('#fullMenuModal'));
    videoEls.forEach((vid) => {
      const host = vid.parentElement;
      if (!host) return;
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'cms-media-overlay-chip';
      chip.textContent = '🎬 Replace Video';
      chip.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        openLiveMediaReplacer('video', vid);
      });
      host.appendChild(chip);
    });

    // 3. Mount "Swap Photo" buttons directly onto ALL editable <img> photos (people, food, drinks, outlets, gallery, lineup)
    const imgEls = Array.from(document.querySelectorAll('img')).filter(
      (img) =>
        !img.closest('#cmsVisualEditorDock, .cms-live-modal-backdrop, .nav-actions, .site-header') &&
        (img.classList.contains('team-portrait-img') || img.clientWidth > 32 || img.clientHeight > 32 || img.naturalWidth > 32)
    );
    imgEls.forEach((img) => {
      const host = img.parentElement;
      if (!host || host.querySelector('.cms-media-overlay-chip')) return;
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'cms-media-overlay-chip';
      if (img.classList.contains('team-portrait-img')) {
        chip.style.top = '10px';
        chip.style.right = '10px';
        chip.style.bottom = 'auto';
        chip.style.left = 'auto';
        chip.textContent = img.getAttribute('src') ? '🖼️ Change Photo' : '📷 Add Photo';
      } else {
        chip.style.top = 'auto';
        chip.style.bottom = '10px';
        chip.textContent = '🖼️ Replace Photo';
      }
      chip.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        openLiveMediaReplacer('image', img);
      });
      host.appendChild(chip);
    });

    // 4. Floating Practical Live Visual Editor Dock (persists across ALL pages!)
    const curPath = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
    const pageNavBtn = (href, label) => {
      const active = curPath === href ? 'background:#E8C98F; color:#083321;' : '';
      return `<a href="${href}?edit=1" class="cms-dock-btn" data-cms-nav="1" style="${active}">${label}</a>`;
    };
    const dock = document.createElement('div');
    dock.id = 'cmsVisualEditorDock';
    dock.className = 'cms-visual-dock';
    dock.innerHTML = `
      <div class="cms-dock-left">
        <span class="cms-dock-pulse"></span>
        <div>
          <strong>Live Editor · ${escapeHtml(curPath)} (${editableEls.length} texts · ${imgEls.length} photos)</strong>
          <small id="cmsDirtyCount">Edit any text, photo, or video — switches stay active across pages</small>
        </div>
      </div>
      <div class="cms-dock-actions">
        ${pageNavBtn('/', 'Home')}
        ${pageNavBtn('/story', 'About')}
        ${pageNavBtn('/franchise', 'Franchise')}
        ${pageNavBtn('/journal', 'Journal')}
        <button type="button" id="cmsAllImgsBtn" class="cms-dock-btn">🖼️ Images</button>
        <button type="button" id="cmsAddItemBtn" class="cms-dock-btn" style="background:#0A4D34; color:#FFFDF8;">➕ Item</button>
        <button type="button" id="cmsEditLinksBtn" class="cms-dock-btn">🔗 Links</button>
        <button type="button" id="cmsSaveLiveBtn" class="cms-dock-btn cms-dock-save">💾 Save Live</button>
        <button type="button" id="cmsExitLiveBtn" class="cms-dock-btn cms-dock-exit">✕</button>
      </div>
    `;
    document.body.appendChild(dock);

    // Explicitly handle page switches inside the dock so edit mode persists
    dock.querySelectorAll('[data-cms-nav="1"]').forEach((a) => {
      a.addEventListener('click', () => {
        sessionStorage.setItem('sbc_live_edit_mode', '1');
      });
    });

    document.getElementById('cmsAllImgsBtn').addEventListener('click', openAllImagesManager);
    document.getElementById('cmsAddItemBtn').addEventListener('click', openAddItemModal);
    document.getElementById('cmsEditLinksBtn').addEventListener('click', openLinkManagerModal);

    document.getElementById('cmsSaveLiveBtn').addEventListener('click', async () => {
      const btn = document.getElementById('cmsSaveLiveBtn');
      btn.textContent = '⏳ Publishing...';
      try {
        const res = await fetch('/api/cms/content', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(cmsData),
        });
        if (res.ok) {
          dirtyFields = {};
          updateToolbarDirtyBadge();
          btn.textContent = '✓ Saved Live & Cloud!';
          setTimeout(() => (btn.textContent = '💾 Save & Publish Live'), 2400);
        } else {
          btn.textContent = '⚠ Save Failed';
        }
      } catch (_) {
        btn.textContent = '⚠ Network Error';
      }
    });

    document.getElementById('cmsExitLiveBtn').addEventListener('click', () => {
      sessionStorage.removeItem('sbc_live_edit_mode');
      window.location.href = window.location.pathname;
    });
  }

  function updateToolbarDirtyBadge() {
    const el = document.getElementById('cmsDirtyCount');
    if (!el) return;
    const count = Object.keys(dirtyFields).length;
    el.textContent = count > 0 ? `${count} unsaved change${count > 1 ? 's' : ''} — click Save & Publish Live` : 'All edits live & saved!';
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeAttr(str) {
    return escapeHtml(str);
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await loadAndHydrateCms();
    initFullMenuExplorer();
    checkAndMountLiveEditor();
  });
})();
