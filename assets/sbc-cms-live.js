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

      // Hydrate universal per-element customText overrides
      if (cmsData.customText && typeof cmsData.customText === 'object') {
        Object.entries(cmsData.customText).forEach(([selector, val]) => {
          if (typeof val !== 'string' || !val.trim()) return;
          try {
            const target = document.querySelector(selector);
            if (target && !target.closest('#cmsVisualEditorDock')) {
              target.textContent = val;
            }
          } catch (_) {}
        });
      }

      // Hydrate all [data-cms-href] links
      document.querySelectorAll('[data-cms-href]').forEach((el) => {
        const key = el.getAttribute('data-cms-href');
        const val = getByPath(cmsData, key);
        if (typeof val === 'string' && val.trim().length > 0) {
          el.setAttribute('href', val.trim());
        }
      });

      // Hydrate custom videos, images, and arbitrary anchor links
      const media = cmsData.customMedia || {};
      if (media.videos && typeof media.videos === 'object') {
        Object.entries(media.videos).forEach(([selector, cfg]) => {
          try {
            const vEl = document.querySelector(selector);
            if (vEl && cfg?.src) applyVideoSource(vEl, cfg.src, cfg.poster);
          } catch (_) {}
        });
      }
      if (media.images && typeof media.images === 'object') {
        Object.entries(media.images).forEach(([selector, src]) => {
          try {
            const iEl = document.querySelector(selector);
            if (iEl && typeof src === 'string' && src.trim()) iEl.setAttribute('src', src);
          } catch (_) {}
        });
      }
      if (media.links && typeof media.links === 'object') {
        Object.entries(media.links).forEach(([selector, href]) => {
          try {
            const aEl = document.querySelector(selector);
            if (aEl && typeof href === 'string' && href.trim()) aEl.setAttribute('href', href);
          } catch (_) {}
        });
      }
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

  async function checkAndMountLiveEditor() {
    const urlParams = new URLSearchParams(window.location.search);
    const wantsEdit = urlParams.get('edit') === '1';
    const isVerified = sessionStorage.getItem('sbc_admin_auth') === 'verified';

    if (wantsEdit && !isVerified) {
      const ok = await verifyOperatorPassword();
      if (!ok) {
        window.history.replaceState({}, '', window.location.pathname);
        return;
      }
    }

    if (wantsEdit || (isVerified && urlParams.get('cms') === '1')) {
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

      if (kind === 'video') {
        const pUrl = posterInput ? posterInput.value.trim() : '';
        applyVideoSource(targetEl, nextUrl, pUrl);
        if (!cmsData.customMedia.videos) cmsData.customMedia.videos = {};
        cmsData.customMedia.videos[sel] = { src: nextUrl, poster: pUrl };
        dirtyFields[`video:${sel}`] = nextUrl;
      } else {
        targetEl.setAttribute('src', nextUrl);
        if (!cmsData.customMedia.images) cmsData.customMedia.images = {};
        cmsData.customMedia.images[sel] = nextUrl;
        dirtyFields[`image:${sel}`] = nextUrl;
      }
      updateToolbarDirtyBadge();
      closeModal();
    };
  }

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
            if (!cmsData.customText) cmsData.customText = {};
            cmsData.customText[sel] = val;
            dirtyFields[`custom:${sel}`] = val;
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

    // 3. Mount "🖼️ Swap Photo" buttons directly onto editable section <img> photos (including empty team portrait slots)
    const imgEls = Array.from(document.querySelectorAll('img')).filter(
      (img) =>
        !img.closest('#fullMenuModal, .sbc-menu-stage, .nav-actions, .site-header') &&
        (img.classList.contains('team-portrait-img') || img.clientWidth > 80 || img.clientHeight > 80)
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

    // 4. Floating Practical Live Visual Editor Dock
    const dock = document.createElement('div');
    dock.id = 'cmsVisualEditorDock';
    dock.className = 'cms-visual-dock';
    dock.innerHTML = `
      <div class="cms-dock-left">
        <span class="cms-dock-pulse"></span>
        <div>
          <strong>Live Website Builder (${editableEls.length} texts · ${videoEls.length} videos · ${imgEls.length} photos)</strong>
          <small id="cmsDirtyCount">Click any text, video, or photo on the page to edit directly</small>
        </div>
      </div>
      <div class="cms-dock-actions">
        <button type="button" id="cmsEditLinksBtn" class="cms-dock-btn">🔗 Links &amp; URLs</button>
        <button type="button" id="cmsToggleAnnBtn" class="cms-dock-btn">📢 Banner: ${cmsData?.announcement?.enabled ? 'ON' : 'OFF'}</button>
        <a href="/pos" class="cms-dock-btn">🧾 POS &amp; Blog Console</a>
        <button type="button" id="cmsSaveLiveBtn" class="cms-dock-btn cms-dock-save">💾 Save &amp; Publish Live</button>
        <button type="button" id="cmsExitLiveBtn" class="cms-dock-btn cms-dock-exit">✕ Exit</button>
      </div>
    `;
    document.body.appendChild(dock);

    document.getElementById('cmsEditLinksBtn').addEventListener('click', openLinkManagerModal);

    const toggleAnnBtn = document.getElementById('cmsToggleAnnBtn');
    const annBar = document.getElementById('cmsAnnouncementBar');
    toggleAnnBtn.addEventListener('click', () => {
      if (!cmsData.announcement) cmsData.announcement = {};
      const next = !cmsData.announcement.enabled;
      cmsData.announcement.enabled = next;
      dirtyFields['announcement.enabled'] = next;
      if (annBar) annBar.style.display = next ? 'flex' : 'none';
      toggleAnnBtn.textContent = `📢 Banner: ${next ? 'ON' : 'OFF'}`;
      updateToolbarDirtyBadge();
    });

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
      window.location.href = '/';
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
