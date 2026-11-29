/**
 * SBC Desk 14 — Petpooja-Style Dual-Location POS, Billing & Full Live CMS Engine
 */
(function () {
  // ---------------------------------------------------------------------------
  // STATE
  // ---------------------------------------------------------------------------
  let activeLocation = localStorage.getItem('sbc_pos_loc') || 'indirapuram';
  let posData = { locations: [], tables: {}, menu: { categories: [], items: [] }, orders: [], inventory: [], expenses: [] };
  let cmsContent = {};
  let currentPosts = [];
  let currentGallery = [];
  let currentReviews = [];
  let currentFaqs = [];
  let availableMedia = [];

  // Active table billing state
  let activeTableId = null;
  let activePosCategory = 'All';
  let activePaymentMode = 'upi';

  const authModal = document.getElementById('authGateModal');
  const authForm = document.getElementById('adminLoginForm');
  const authErrorMsg = document.getElementById('authErrorMsg');

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function inr(num) {
    return '₹' + Number(num || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }

  async function openSupabaseModal() {
    const st = window._sbcSystemStatus || (await (await fetch('/api/system/status')).json());
    const schemaData = await (await fetch('/api/system/supabase-schema')).json();
    const supa = st.supabase || {};
    openGenericModal(`
      <h3 style="margin:0 0 0.5rem;">☁️ Supabase Cloud Database Status</h3>
      <p style="font-size:0.82rem; color:#6E5C54; margin-bottom:0.85rem;">
        Project: <code>${esc(supa.url || '')}</code><br>
        Status: <strong style="color:${supa.tableReady ? '#0A4D34' : '#B45309'};">
          ${supa.tableReady ? `Connected & Persistent (${supa.documentsCount} synced collections)` : `Waiting for schema table (Run SQL below once in Supabase SQL Editor)`}
        </strong>
      </p>
      ${
        supa.tableReady
          ? `<div style="background:#ECFDF5; border:1px solid #10B981; border-radius:10px; padding:0.75rem; font-size:0.8rem; color:#065F46; margin-bottom:1rem;">
              Every POS order, table change, stock update, CMS edit, and blog post now syncs automatically to PostgreSQL / Supabase across local & Vercel.
            </div>`
          : `<div style="margin-bottom:0.85rem;">
              ${supa.code === '42501' ? `<p style="font-size:0.78rem; color:#B91C1C; background:#FEF2F2; border:1px solid #FCA5A5; padding:0.55rem 0.7rem; border-radius:8px; margin:0 0 0.65rem;">
                <strong>Tables exist, but SQL GRANT permissions are missing (42501).</strong> Scroll to the bottom of the SQL below (or copy again) and run the <code>GRANT ... TO anon, authenticated, service_role;</code> lines in Supabase SQL Editor.
              </p>` : ''}
              <label class="form-label">Run once inside Supabase Dashboard → SQL Editor:</label>
              <textarea id="supaSchemaPreview" class="form-input" rows="8" readonly style="font-family:monospace; font-size:0.72rem; background:#FAF8F2;">${esc(schemaData.sql || '')}</textarea>
            </div>`
      }
      <div style="display:flex; gap:8px; justify-content:flex-end; flex-wrap:wrap;">
        <button type="button" class="btn-tbl" onclick="closePosModal()">Close</button>
        ${!supa.tableReady ? `<button type="button" class="btn-tbl" id="btnCopySupaSql">📋 Copy Schema SQL</button>` : ''}
        <button type="button" class="btn-primary-action" id="btnSyncAllSupa">🔄 Push Local Data → Supabase</button>
      </div>
    `);
    const copyBtn = document.getElementById('btnCopySupaSql');
    if (copyBtn) {
      copyBtn.onclick = async () => {
        await navigator.clipboard.writeText(schemaData.sql || '');
        copyBtn.textContent = '✓ SQL Copied!';
      };
    }
    document.getElementById('btnSyncAllSupa').onclick = async (ev) => {
      const btn = ev.currentTarget;
      btn.disabled = true;
      btn.textContent = 'Syncing...';
      const syncRes = await fetch('/api/system/supabase-sync', { method: 'POST' });
      const data = await syncRes.json();
      if (syncRes.ok && data.ok) {
        alert(`Synced all 10 SBC collections & ${data.syncedInvoices} POS invoices to Supabase!`);
        closePosModal();
        bootstrapAll();
      } else {
        alert(`Supabase not ready yet: ${data.health?.reason || 'Run schema.sql in Supabase SQL Editor first.'}`);
        btn.disabled = false;
        btn.textContent = '🔄 Push Local Data → Supabase';
      }
    };
  }

  // ---------------------------------------------------------------------------
  // 1. AUTHENTICATION & BOOTSTRAP
  // ---------------------------------------------------------------------------
  function checkAuth() {
    if (sessionStorage.getItem('sbc_admin_auth') === 'verified') {
      authModal.style.display = 'none';
      bootstrapAll();
    } else {
      authModal.style.display = 'flex';
    }
  }

  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('adminUser').value.trim();
    const password = document.getElementById('adminPass').value.trim();
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      if (res.ok) {
        sessionStorage.setItem('sbc_admin_auth', 'verified');
        sessionStorage.setItem('sbc_admin_user', username);
        authErrorMsg.style.display = 'none';
        authModal.style.display = 'none';
        bootstrapAll();
        return;
      }
    } catch (_) {}

    authErrorMsg.style.display = 'block';
  });

  document.getElementById('adminLogoutBtn').addEventListener('click', () => {
    sessionStorage.removeItem('sbc_admin_auth');
    window.location.href = '/';
  });

  let reviewsSyncConfig = null;

  async function bootstrapAll() {
    try {
      const [statusRes, posRes, cmsRes, postsRes, galRes, revRes, revCfgRes, faqsRes, mediaRes] = await Promise.all([
        fetch('/api/system/status'),
        fetch('/api/pos/bootstrap'),
        fetch('/api/cms/content'),
        fetch('/api/blog/posts'),
        fetch('/api/gallery'),
        fetch('/api/reviews?admin=1'),
        fetch('/api/reviews/sync-config'),
        fetch('/api/faqs'),
        fetch('/api/media/list'),
      ]);

      if (statusRes.ok) {
        const st = await statusRes.json();
        window._sbcSystemStatus = st;
        const badge = document.getElementById('persistenceStatusBadge');
        if (badge) {
          if (st.supabase?.tableReady) {
            badge.textContent = `☁️ Supabase Live (${st.supabase.documentsCount || 0} docs)`;
            badge.style.background = 'rgba(16, 185, 129, 0.25)';
            badge.style.borderColor = '#10B981';
          } else if (st.supabase?.configured) {
            badge.textContent = st.writableDisk ? '💾 Disk + Supabase Setup' : '☁️ Supabase Setup Needed';
          } else {
            badge.textContent = st.writableDisk ? '💾 Disk JSON Sync Active' : '☁️ Serverless Session';
          }
          if (!badge.dataset.bound) {
            badge.dataset.bound = '1';
            badge.addEventListener('click', openSupabaseModal);
          }
        }
      }

      if (posRes.ok) posData = await posRes.json();
      if (cmsRes.ok) cmsContent = await cmsRes.json();
      if (postsRes.ok) currentPosts = await postsRes.json();
      if (galRes.ok) currentGallery = await galRes.json();
      if (revRes.ok) currentReviews = await revRes.json();
      if (revCfgRes.ok) reviewsSyncConfig = await revCfgRes.json();
      if (faqsRes.ok) currentFaqs = await faqsRes.json();
      if (mediaRes.ok) availableMedia = await mediaRes.json();

      syncLocationButtons();
      updateTabCounts();
      renderPosFloor();
      renderLedgerPane();
      hydrateCmsForms();
      renderCmsMenuTable();
      renderUploadedMedia();
      renderBlogTable();
      renderGalleryGrid();
      renderReviewsSyncBanner();
      renderReviewsTable();
      renderFaqsTable();
    } catch (err) {
      console.error('Console bootstrap error:', err);
    }
  }

  function updateTabCounts() {
    const tables = posData.tables?.[activeLocation] || [];
    const running = tables.filter((t) => t.status === 'occupied' && t.activeOrder?.items?.length).length;
    document.getElementById('countRunningTables').textContent = running;
    document.getElementById('countOrders').textContent = (posData.orders || []).length;
    document.getElementById('countMenuItems').textContent = (posData.menu?.items || []).length;
    document.getElementById('countBlog').textContent = currentPosts.length;
    document.getElementById('countGallery').textContent = currentGallery.length;
    document.getElementById('countReviews').textContent = currentReviews.filter((r) => r.status === 'pending').length;
    document.getElementById('countFaqs').textContent = currentFaqs.length;
  }

  // Tab Switcher
  document.querySelectorAll('.admin-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.admin-tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.admin-pane').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.getAttribute('data-pane'))?.classList.add('active');
    });
  });

  // Location Switcher
  function syncLocationButtons() {
    document.querySelectorAll('#posLocationSwitcher .pos-loc-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-loc') === activeLocation);
    });
  }

  document.getElementById('posLocationSwitcher').addEventListener('click', (e) => {
    const btn = e.target.closest('.pos-loc-btn');
    if (!btn) return;
    activeLocation = btn.getAttribute('data-loc');
    localStorage.setItem('sbc_pos_loc', activeLocation);
    activeTableId = null;
    document.getElementById('posBillingWorkspace').style.display = 'none';
    document.getElementById('posFloorView').style.display = 'block';
    syncLocationButtons();
    updateTabCounts();
    renderPosFloor();
    renderInventoryAndExpenses();
  });

  // ---------------------------------------------------------------------------
  // 2. PETPOOJA-STYLE DUAL-LOCATION FLOOR PLAN & TABLE BILLING
  // ---------------------------------------------------------------------------
  function getActiveTable() {
    return (posData.tables?.[activeLocation] || []).find((t) => t.id === activeTableId) || null;
  }

  function calcOrderTotals(order) {
    const items = order?.items || [];
    const subtotal = items.reduce((sum, it) => {
      const addonSum = (it.addons || []).reduce((a, ad) => a + Number(ad.price || 0), 0);
      return sum + (Number(it.price || 0) + addonSum) * Number(it.qty || 1);
    }, 0);

    let discountAmount = 0;
    const dtype = order?.discountType || 'none';
    const dval = Number(order?.discountValue || 0);
    if (dtype === 'percent') discountAmount = subtotal * (Math.min(100, Math.max(0, dval)) / 100);
    else if (dtype === 'flat') discountAmount = Math.min(subtotal, Math.max(0, dval));
    else if (dtype === 'promo_desk14') discountAmount = subtotal * 0.15;
    else if (dtype === 'promo_golden') discountAmount = subtotal * 0.10;

    const taxable = Math.max(0, subtotal - discountAmount);
    const taxEnabled = order?.taxEnabled !== false;
    const cgst = taxEnabled ? +(taxable * 0.025).toFixed(2) : 0;
    const sgst = taxEnabled ? +(taxable * 0.025).toFixed(2) : 0;
    const taxTotal = +(cgst + sgst).toFixed(2);
    const grandTotal = Math.round(taxable + taxTotal);

    return { subtotal, discountAmount: +discountAmount.toFixed(2), cgst, sgst, taxTotal, grandTotal };
  }

  function renderPosFloor() {
    const tables = posData.tables?.[activeLocation] || [];
    const orders = (posData.orders || []).filter((o) => o.locationId === activeLocation && o.status === 'settled');
    const runningTables = tables.filter((t) => t.status === 'occupied' && t.activeOrder?.items?.length);
    const runningValue = runningTables.reduce((s, t) => s + calcOrderTotals(t.activeOrder).grandTotal, 0);
    const settledRev = orders.reduce((s, o) => s + Number(o.grandTotal || 0), 0);
    const locObj = (posData.locations || []).find((l) => l.id === activeLocation) || { name: activeLocation };

    document.getElementById('posKpiStrip').innerHTML = `
      <div class="pos-kpi-box">
        <div class="pos-kpi-label">Active Outlet</div>
        <div class="pos-kpi-val" style="font-size: 1.05rem;">${esc(locObj.name)}</div>
      </div>
      <div class="pos-kpi-box">
        <div class="pos-kpi-label">Running Tables</div>
        <div class="pos-kpi-val" style="color: #D97706;">${runningTables.length} / ${tables.length}</div>
      </div>
      <div class="pos-kpi-box">
        <div class="pos-kpi-label">Live Running Kot Value</div>
        <div class="pos-kpi-val">${inr(runningValue)}</div>
      </div>
      <div class="pos-kpi-box">
        <div class="pos-kpi-label">Settled Sales (${orders.length} Bills)</div>
        <div class="pos-kpi-val" style="color: #0A4D34;">${inr(settledRev)}</div>
      </div>
    `;

    // Group by zone
    const zones = {};
    tables.forEach((t) => {
      const z = t.zone || 'Main Hall';
      if (!zones[z]) zones[z] = [];
      zones[z].push(t);
    });

    const container = document.getElementById('posZonesContainer');
    container.innerHTML = Object.entries(zones)
      .map(
        ([zoneName, zTables]) => `
      <div class="pos-zone-block">
        <h4 class="pos-zone-title">${esc(zoneName)} (${zTables.length})</h4>
        <div class="pos-tables-grid">
          ${zTables
            .map((tbl) => {
              const hasOrder = tbl.status === 'occupied' && tbl.activeOrder?.items?.length;
              const totals = hasOrder ? calcOrderTotals(tbl.activeOrder) : null;
              const mins = hasOrder && tbl.activeOrder.createdAt
                ? Math.max(1, Math.floor((Date.now() - new Date(tbl.activeOrder.createdAt).getTime()) / 60000))
                : 0;
              const itemListHtml = hasOrder
                ? `<ul class="tbl-order-items-preview">
                    ${tbl.activeOrder.items
                      .slice(0, 4)
                      .map(
                        (it) =>
                          `<li><span>${it.qty}× ${esc(it.name)}</span><span>${inr((Number(it.price || 0) + (it.addons || []).reduce((a, b) => a + Number(b.price || 0), 0)) * it.qty)}</span></li>`
                      )
                      .join('')}
                    ${tbl.activeOrder.items.length > 4 ? `<li style="color:#B45309;font-weight:700;">+${tbl.activeOrder.items.length - 4} more item(s)</li>` : ''}
                  </ul>`
                : '';
              return `
              <div class="pos-table-tile status-${hasOrder ? 'occupied' : 'vacant'}" data-open-table="${esc(tbl.id)}">
                <div>
                  <div class="tbl-top-row">
                    <span class="tbl-num">${esc(tbl.number)}</span>
                    <span class="tbl-seats">${tbl.seats || 4} Seats</span>
                  </div>
                  <span class="tbl-status-pill">${hasOrder ? `Running · ${mins}m` : 'Vacant'}</span>
                  ${itemListHtml}
                </div>
                ${
                  hasOrder
                    ? `
                  <div>
                    <div class="tbl-running-total">${inr(totals.grandTotal)}</div>
                    <small style="color: #6E5C54; font-weight: 700; display:block; margin-bottom:6px;">${tbl.activeOrder.items.reduce((a, b) => a + b.qty, 0)} items · ${esc(tbl.activeOrder.customerName || 'Guest')}</small>
                    <div class="tbl-tile-cta-row">
                      <button type="button" class="tbl-cta-pill tbl-cta-pill--caramel" data-open-table="${esc(tbl.id)}">+ Add Items</button>
                      <button type="button" class="tbl-cta-pill" data-open-table="${esc(tbl.id)}">🧾 Bill</button>
                    </div>
                  </div>`
                    : `
                  <div class="tbl-tile-cta-row" style="justify-content:space-between;">
                    <button type="button" class="tbl-cta-pill" data-open-table="${esc(tbl.id)}">+ Add Order</button>
                    <div class="tbl-tile-actions">
                      <button type="button" class="tbl-mini-btn" data-rename-table="${esc(tbl.id)}" title="Rename/Renumber">✏️</button>
                      <button type="button" class="tbl-mini-btn" data-del-table="${esc(tbl.id)}" title="Remove table">🗑️</button>
                    </div>
                  </div>`
                }
              </div>`;
            })
            .join('')}
        </div>
      </div>
    `
      )
      .join('');
  }

  // Floor Grid Click Handlers
  document.getElementById('posZonesContainer').addEventListener('click', async (e) => {
    const renameBtn = e.target.closest('[data-rename-table]');
    if (renameBtn) {
      e.stopPropagation();
      const tid = renameBtn.getAttribute('data-rename-table');
      const tbl = (posData.tables[activeLocation] || []).find((t) => t.id === tid);
      if (!tbl) return;
      openGenericModal(`
        <h3 style="margin:0 0 1rem;">✏️ Renumber / Edit Table</h3>
        <form id="modalRenameTableForm">
          <div class="form-group">
            <label class="form-label">Table Number / Label</label>
            <input type="text" id="mTblNum" class="form-input" value="${esc(tbl.number)}" required>
          </div>
          <div class="form-group">
            <label class="form-label">Floor Zone</label>
            <input type="text" id="mTblZone" class="form-input" value="${esc(tbl.zone)}" required>
          </div>
          <div class="form-group">
            <label class="form-label">Seats</label>
            <input type="number" id="mTblSeats" class="form-input" value="${tbl.seats || 4}" min="1" max="20">
          </div>
          <div style="display:flex; gap:8px; justify-content:flex-end;">
            <button type="button" class="btn-tbl" onclick="closePosModal()">Cancel</button>
            <button type="submit" class="btn-primary-action">Save Table</button>
          </div>
        </form>
      `);
      document.getElementById('modalRenameTableForm').onsubmit = async (ev) => {
        ev.preventDefault();
        const res = await fetch(`/api/pos/tables/${activeLocation}/${tid}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            number: document.getElementById('mTblNum').value.trim(),
            zone: document.getElementById('mTblZone').value.trim(),
            seats: parseInt(document.getElementById('mTblSeats').value, 10) || 4,
          }),
        });
        if (res.ok) {
          const updated = await res.json();
          const idx = posData.tables[activeLocation].findIndex((t) => t.id === tid);
          if (idx !== -1) posData.tables[activeLocation][idx] = updated;
          closePosModal();
          renderPosFloor();
        }
      };
      return;
    }

    const delBtn = e.target.closest('[data-del-table]');
    if (delBtn) {
      e.stopPropagation();
      const tid = delBtn.getAttribute('data-del-table');
      if (!confirm('Remove this vacant table from floor plan?')) return;
      const res = await fetch(`/api/pos/tables/${activeLocation}/${tid}`, { method: 'DELETE' });
      if (res.ok) {
        posData.tables[activeLocation] = posData.tables[activeLocation].filter((t) => t.id !== tid);
        renderPosFloor();
        updateTabCounts();
      } else {
        const err = await res.json();
        alert(err.error || 'Could not remove table');
      }
      return;
    }

    const tile = e.target.closest('[data-open-table]');
    if (!tile) return;
    openTableBilling(tile.getAttribute('data-open-table'));
  });

  // Add / Number New Table Modal
  document.getElementById('btnAddTable').addEventListener('click', () => {
    const nextNum = (posData.tables[activeLocation]?.length || 0) + 1;
    openGenericModal(`
      <h3 style="margin:0 0 1rem;">➕ Number a New Table (${activeLocation === 'indirapuram' ? 'Indirapuram' : 'Rajendra Nagar'})</h3>
      <form id="modalAddTableForm">
        <div class="form-group">
          <label class="form-label">Table Number / Name</label>
          <input type="text" id="newTblNumber" class="form-input" value="T-${String(nextNum).padStart(2, '0')}" required>
        </div>
        <div class="form-group">
          <label class="form-label">Floor Zone</label>
          <input type="text" id="newTblZone" class="form-input" value="Indoor Sanctuary" list="zoneSuggestions" required>
          <datalist id="zoneSuggestions">
            <option value="Study Row">
            <option value="Indoor Sanctuary">
            <option value="Sunlit Garden">
            <option value="Oak Hall">
            <option value="Window Corner">
            <option value="Brew Counter">
          </datalist>
        </div>
        <div class="form-group">
          <label class="form-label">Seat Capacity</label>
          <input type="number" id="newTblSeats" class="form-input" value="4" min="1" max="20">
        </div>
        <div style="display:flex; gap:8px; justify-content:flex-end;">
          <button type="button" class="btn-tbl" onclick="closePosModal()">Cancel</button>
          <button type="submit" class="btn-primary-action">Create Table</button>
        </div>
      </form>
    `);
    document.getElementById('modalAddTableForm').onsubmit = async (ev) => {
      ev.preventDefault();
      const res = await fetch('/api/pos/tables', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locationId: activeLocation,
          number: document.getElementById('newTblNumber').value.trim(),
          zone: document.getElementById('newTblZone').value.trim(),
          seats: parseInt(document.getElementById('newTblSeats').value, 10) || 4,
        }),
      });
      if (res.ok) {
        const tbl = await res.json();
        posData.tables[activeLocation].push(tbl);
        closePosModal();
        renderPosFloor();
        updateTabCounts();
      }
    };
  });

  // Transfer / Merge Table Modal
  document.getElementById('btnTransferTable').addEventListener('click', () => {
    const tables = posData.tables[activeLocation] || [];
    const occupied = tables.filter((t) => t.status === 'occupied' && t.activeOrder?.items?.length);
    if (!occupied.length) return alert('No running table orders right now to transfer or merge.');

    openGenericModal(`
      <h3 style="margin:0 0 1rem;">⇄ Transfer or Merge Table Order</h3>
      <form id="modalTransferForm">
        <div class="form-group">
          <label class="form-label">From Running Table</label>
          <select id="fromTblSelect" class="form-select">
            ${occupied.map((t) => `<option value="${esc(t.id)}">${esc(t.number)} (${inr(calcOrderTotals(t.activeOrder).grandTotal)})</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">To Destination Table (Vacant = Move, Occupied = Merge)</label>
          <select id="toTblSelect" class="form-select">
            ${tables.map((t) => `<option value="${esc(t.id)}">${esc(t.number)} (${t.status})</option>`).join('')}
          </select>
        </div>
        <div style="display:flex; gap:8px; justify-content:flex-end;">
          <button type="button" class="btn-tbl" onclick="closePosModal()">Cancel</button>
          <button type="submit" class="btn-primary-action">Execute Transfer</button>
        </div>
      </form>
    `);
    document.getElementById('modalTransferForm').onsubmit = async (ev) => {
      ev.preventDefault();
      const fromTableId = document.getElementById('fromTblSelect').value;
      const toTableId = document.getElementById('toTblSelect').value;
      if (fromTableId === toTableId) return alert('Pick a different destination table.');
      const res = await fetch('/api/pos/tables/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locationId: activeLocation, fromTableId, toTableId }),
      });
      if (res.ok) {
        const data = await res.json();
        posData.tables[activeLocation] = data.tables;
        closePosModal();
        renderPosFloor();
      }
    };
  });

  // ---------------------------------------------------------------------------
  // 3. ACTIVE TABLE BILLING & KOT ORDER PAD
  // ---------------------------------------------------------------------------
  function openTableBilling(tableId) {
    activeTableId = tableId;
    const tbl = getActiveTable();
    if (!tbl) return;

    if (!tbl.activeOrder) {
      tbl.activeOrder = {
        orderType: tbl.number.toLowerCase().includes('takeaway') ? 'takeaway' : 'dine-in',
        customerName: '',
        customerPhone: '',
        items: [],
        discountType: 'none',
        discountValue: 0,
        taxEnabled: true,
        kots: [],
        createdAt: new Date().toISOString(),
      };
    }

    document.getElementById('posFloorView').style.display = 'none';
    document.getElementById('posBillingWorkspace').style.display = 'grid';

    renderPosCategories();
    renderPosMenuTiles();
    renderActiveBillDrawer();
  }

  document.getElementById('btnBackToFloor').addEventListener('click', async () => {
    await persistActiveTableState();
    document.getElementById('posBillingWorkspace').style.display = 'none';
    document.getElementById('posFloorView').style.display = 'block';
    activeTableId = null;
    updateTabCounts();
    renderPosFloor();
  });

  function renderPosCategories() {
    const sidebar = document.getElementById('posCatSidebar');
    const cats = [{ id: 'All', icon: '✦' }, ...(posData.menu?.categories || [])];
    sidebar.innerHTML = cats
      .map(
        (c) => `
      <button type="button" class="pos-cat-item ${activePosCategory === c.id ? 'active' : ''}" data-pos-cat="${esc(c.id)}">
        <span>${c.icon || '☕'}</span>
        <span>${esc(c.id)}</span>
      </button>
    `
      )
      .join('');
  }

  document.getElementById('posCatSidebar').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pos-cat]');
    if (!btn) return;
    activePosCategory = btn.getAttribute('data-pos-cat');
    renderPosCategories();
    renderPosMenuTiles();
  });

  document.getElementById('posMenuSearch').addEventListener('input', renderPosMenuTiles);

  function renderPosMenuTiles() {
    const q = (document.getElementById('posMenuSearch').value || '').trim().toLowerCase();
    const items = (posData.menu?.items || []).filter((it) => {
      if (it.active === false) return false;
      if (activePosCategory !== 'All' && it.category !== activePosCategory) return false;
      if (q && !`${it.name} ${it.category} ${it.description}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const container = document.getElementById('posMenuTiles');
    if (!items.length) {
      container.innerHTML = '<div style="grid-column:1/-1; padding:2rem; text-align:center; color:#6E5C54;">No menu items found. Try "+ Custom Order / Open Item"!</div>';
      return;
    }

    container.innerHTML = items
      .map((it) => {
        const isOut = it.inStock && it.inStock[activeLocation] === false;
        return `
        <div class="pos-item-tile ${isOut ? 'out-of-stock' : ''}">
          <div class="pos-item-head">
            <img src="${esc(it.image)}" alt="" class="pos-item-thumb" loading="lazy">
            <div>
              <div class="pos-item-name">${esc(it.name)}</div>
              <small style="color:#6E5C54; font-size:0.68rem;">${isOut ? '❌ Out of stock' : esc(it.category)}</small>
            </div>
          </div>
          <div class="pos-variant-pills">
            ${(it.variants || [])
              .map(
                (v, vIdx) => `
              <button type="button" class="pos-add-variant-btn" ${isOut ? 'disabled' : ''} data-add-item="${esc(it.id)}" data-vidx="${vIdx}">
                ${esc(v.name)} ₹${v.price}
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      `;
      })
      .join('');
  }

  document.getElementById('posMenuTiles').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-add-item]');
    if (!btn) return;
    const itemId = btn.getAttribute('data-add-item');
    const vIdx = parseInt(btn.getAttribute('data-vidx'), 10) || 0;
    const menuItem = (posData.menu?.items || []).find((i) => i.id === itemId);
    const tbl = getActiveTable();
    if (!menuItem || !tbl) return;

    const variant = menuItem.variants[vIdx] || menuItem.variants[0] || { name: 'Regular', price: 199 };
    const cart = tbl.activeOrder.items;
    const existing = cart.find((c) => c.itemId === menuItem.id && c.variant === variant.name && (!c.addons || !c.addons.length) && !c.note);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({
        itemId: menuItem.id,
        name: menuItem.name,
        variant: variant.name,
        price: Number(variant.price),
        qty: 1,
        addons: [],
        availableAddons: menuItem.addons || [],
        note: '',
        kotSentQty: 0,
      });
    }
    tbl.status = 'occupied';
    renderActiveBillDrawer();
    persistActiveTableState();
  });

  // Custom Order / Open Item Builder
  document.getElementById('btnOpenCustomItem').addEventListener('click', () => {
    openGenericModal(`
      <h3 style="margin:0 0 1rem;">⚡ Add Custom Order / Open Item</h3>
      <form id="modalCustomItemForm">
        <div class="form-group">
          <label class="form-label">Custom Item / Beverage Name *</label>
          <input type="text" id="custItemName" class="form-input" placeholder="e.g. Custom Oat Cortado / Workshop Kit" required>
        </div>
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px;">
          <div class="form-group">
            <label class="form-label">Unit Price ₹ *</label>
            <input type="number" id="custItemPrice" class="form-input" min="0" required placeholder="250">
          </div>
          <div class="form-group">
            <label class="form-label">Qty</label>
            <input type="number" id="custItemQty" class="form-input" value="1" min="1">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Kitchen / Barista Note</label>
          <input type="text" id="custItemNote" class="form-input" placeholder="e.g. Extra shot, warm foam, no sugar">
        </div>
        <div style="display:flex; gap:8px; justify-content:flex-end;">
          <button type="button" class="btn-tbl" onclick="closePosModal()">Cancel</button>
          <button type="submit" class="btn-primary-action">Add to Table Bill</button>
        </div>
      </form>
    `);
    document.getElementById('modalCustomItemForm').onsubmit = (ev) => {
      ev.preventDefault();
      const tbl = getActiveTable();
      if (!tbl) return;
      tbl.activeOrder.items.push({
        itemId: 'custom-' + Date.now(),
        name: document.getElementById('custItemName').value.trim(),
        variant: 'Custom',
        price: Number(document.getElementById('custItemPrice').value) || 0,
        qty: parseInt(document.getElementById('custItemQty').value, 10) || 1,
        addons: [],
        note: document.getElementById('custItemNote').value.trim(),
        kotSentQty: 0,
      });
      tbl.status = 'occupied';
      closePosModal();
      renderActiveBillDrawer();
      persistActiveTableState();
    };
  });

  function renderActiveBillDrawer() {
    const tbl = getActiveTable();
    if (!tbl || !tbl.activeOrder) return;
    const ord = tbl.activeOrder;

    document.getElementById('billTableTitle').textContent = `${tbl.number} · ${tbl.zone}`;
    document.getElementById('billKotStatus').textContent =
      ord.kots?.length ? `KOTs Sent: #${ord.kots.map((k) => k.kotNo).join(', #')}` : 'New Order Draft';

    document.querySelectorAll('#posOrderTypeTabs .pos-otype-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-otype') === ord.orderType);
    });

    document.getElementById('billCustomerName').value = ord.customerName || '';
    document.getElementById('billCustomerPhone').value = ord.customerPhone || '';
    document.getElementById('billDiscountType').value = ord.discountType || 'none';
    document.getElementById('billDiscountVal').value = ord.discountValue || 0;
    document.getElementById('billTaxToggle').checked = ord.taxEnabled !== false;

    const cartEl = document.getElementById('posCartItems');
    if (!ord.items.length) {
      cartEl.innerHTML = '<div style="text-align:center; padding:2rem 0.5rem; color:#96867F; font-size:0.82rem;">Tap items on the left or click "+ Custom Order" to build this table\'s bill.</div>';
    } else {
      cartEl.innerHTML = ord.items
        .map((it, idx) => {
          const addonSum = (it.addons || []).reduce((a, ad) => a + Number(ad.price || 0), 0);
          const lineTotal = (Number(it.price) + addonSum) * Number(it.qty);
          return `
          <div class="pos-cart-row">
            <div class="pos-cart-top">
              <div style="flex:1;">
                <strong style="font-size:0.82rem;">${esc(it.name)}</strong>
                <small style="color:#C87D32; font-weight:700;">(${esc(it.variant)})</small>
                ${it.addons?.length ? `<div style="font-size:0.68rem; color:#0A4D34;">+ ${it.addons.map((a) => `${esc(a.name)} ₹${a.price}`).join(', ')}</div>` : ''}
                ${it.note ? `<div style="font-size:0.68rem; color:#92400E;">📝 ${esc(it.note)}</div>` : ''}
              </div>
              <div class="pos-qty-box">
                <button type="button" class="pos-qty-btn" data-cart-dec="${idx}">−</button>
                <span class="pos-qty-num">${it.qty}</span>
                <button type="button" class="pos-qty-btn" data-cart-inc="${idx}">+</button>
              </div>
              <strong style="font-size:0.84rem; min-width:54px; text-align:right;">${inr(lineTotal)}</strong>
            </div>
            <div style="display:flex; gap:6px; margin-top:3px;">
              <button type="button" class="tbl-mini-btn" data-cart-note="${idx}">📝 Note / Mod</button>
              ${(it.availableAddons?.length) ? `<button type="button" class="tbl-mini-btn" data-cart-addon="${idx}">+ Add-on</button>` : ''}
            </div>
          </div>
        `;
        })
        .join('');
    }

    const tot = calcOrderTotals(ord);
    document.getElementById('posBillTotals').innerHTML = `
      <div class="pos-tot-line"><span>Subtotal</span><span>${inr(tot.subtotal)}</span></div>
      ${tot.discountAmount > 0 ? `<div class="pos-tot-line" style="color:#059669;"><span>Discount</span><span>−${inr(tot.discountAmount)}</span></div>` : ''}
      ${ord.taxEnabled !== false ? `<div class="pos-tot-line" style="color:#6E5C54;"><span>CGST (2.5%) + SGST (2.5%)</span><span>${inr(tot.taxTotal)}</span></div>` : ''}
      <div class="pos-tot-line pos-grand-total"><span>Grand Total</span><span>${inr(tot.grandTotal)}</span></div>
    `;
  }

  // Cart item qty / notes / add-on handlers
  document.getElementById('posCartItems').addEventListener('click', (e) => {
    const tbl = getActiveTable();
    if (!tbl) return;
    const ord = tbl.activeOrder;

    const inc = e.target.closest('[data-cart-inc]');
    if (inc) {
      const i = parseInt(inc.getAttribute('data-cart-inc'), 10);
      if (ord.items[i]) ord.items[i].qty += 1;
      renderActiveBillDrawer();
      persistActiveTableState();
      return;
    }

    const dec = e.target.closest('[data-cart-dec]');
    if (dec) {
      const i = parseInt(dec.getAttribute('data-cart-dec'), 10);
      if (ord.items[i]) {
        ord.items[i].qty -= 1;
        if (ord.items[i].qty <= 0) ord.items.splice(i, 1);
      }
      tbl.status = ord.items.length ? 'occupied' : 'vacant';
      renderActiveBillDrawer();
      persistActiveTableState();
      return;
    }

    const noteBtn = e.target.closest('[data-cart-note]');
    if (noteBtn) {
      const i = parseInt(noteBtn.getAttribute('data-cart-note'), 10);
      const val = window.prompt('Kitchen / Barista preparation note:', ord.items[i]?.note || '');
      if (val !== null && ord.items[i]) {
        ord.items[i].note = val.trim();
        renderActiveBillDrawer();
        persistActiveTableState();
      }
      return;
    }

    const addonBtn = e.target.closest('[data-cart-addon]');
    if (addonBtn) {
      const i = parseInt(addonBtn.getAttribute('data-cart-addon'), 10);
      const it = ord.items[i];
      if (!it || !it.availableAddons?.length) return;
      openGenericModal(`
        <h3 style="margin:0 0 0.75rem;">➕ Select Add-ons for ${esc(it.name)}</h3>
        <div id="addonCheckList" style="display:flex; flex-direction:column; gap:8px; margin-bottom:1rem;">
          ${it.availableAddons
            .map((ad, aIdx) => {
              const checked = (it.addons || []).some((x) => x.name === ad.name) ? 'checked' : '';
              return `<label style="display:flex; justify-content:space-between; padding:0.6rem; border:1px solid #DDD; border-radius:8px; cursor:pointer;">
                <span><input type="checkbox" data-ad-idx="${aIdx}" ${checked}> ${esc(ad.name)}</span>
                <strong>+₹${ad.price}</strong>
              </label>`;
            })
            .join('')}
        </div>
        <div style="display:flex; gap:8px; justify-content:flex-end;">
          <button type="button" class="btn-tbl" onclick="closePosModal()">Cancel</button>
          <button type="button" class="btn-primary-action" id="saveAddonsModalBtn">Apply Add-ons</button>
        </div>
      `);
      document.getElementById('saveAddonsModalBtn').onclick = () => {
        const chosen = [];
        document.querySelectorAll('#addonCheckList input:checked').forEach((chk) => {
          const ad = it.availableAddons[parseInt(chk.getAttribute('data-ad-idx'), 10)];
          if (ad) chosen.push(ad);
        });
        it.addons = chosen;
        closePosModal();
        renderActiveBillDrawer();
        persistActiveTableState();
      };
    }
  });

  // Bill meta inputs
  ['billCustomerName', 'billCustomerPhone', 'billDiscountType', 'billDiscountVal', 'billTaxToggle'].forEach((id) => {
    document.getElementById(id).addEventListener('change', () => {
      const tbl = getActiveTable();
      if (!tbl) return;
      tbl.activeOrder.customerName = document.getElementById('billCustomerName').value.trim();
      tbl.activeOrder.customerPhone = document.getElementById('billCustomerPhone').value.trim();
      tbl.activeOrder.discountType = document.getElementById('billDiscountType').value;
      tbl.activeOrder.discountValue = Number(document.getElementById('billDiscountVal').value) || 0;
      tbl.activeOrder.taxEnabled = document.getElementById('billTaxToggle').checked;
      renderActiveBillDrawer();
      persistActiveTableState();
    });
  });

  document.getElementById('posOrderTypeTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('.pos-otype-btn');
    const tbl = getActiveTable();
    if (!btn || !tbl) return;
    tbl.activeOrder.orderType = btn.getAttribute('data-otype');
    renderActiveBillDrawer();
    persistActiveTableState();
  });

  document.getElementById('posPayModes').addEventListener('click', (e) => {
    const btn = e.target.closest('.pos-pay-btn');
    if (!btn) return;
    activePaymentMode = btn.getAttribute('data-pay');
    document.querySelectorAll('#posPayModes .pos-pay-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-pay') === activePaymentMode);
    });
  });

  async function persistActiveTableState() {
    const tbl = getActiveTable();
    if (!tbl) return;
    await fetch(`/api/pos/tables/${activeLocation}/${tbl.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: tbl.activeOrder?.items?.length ? 'occupied' : 'vacant',
        activeOrder: tbl.activeOrder?.items?.length ? tbl.activeOrder : null,
      }),
    }).catch(() => {});
  }

  // Send KOT (Kitchen Order Ticket)
  document.getElementById('btnSendKot').addEventListener('click', async () => {
    const tbl = getActiveTable();
    if (!tbl || !tbl.activeOrder?.items?.length) return alert('Add items before sending a KOT.');
    const pendingItems = [];
    tbl.activeOrder.items.forEach((it) => {
      const diff = it.qty - (it.kotSentQty || 0);
      if (diff > 0) {
        pendingItems.push({ ...it, kotQty: diff });
        it.kotSentQty = it.qty;
      }
    });
    const kotNo = (tbl.activeOrder.kots?.length || 0) + 1;
    tbl.activeOrder.kots = tbl.activeOrder.kots || [];
    tbl.activeOrder.kots.push({
      kotNo,
      time: new Date().toISOString(),
      itemsCount: pendingItems.reduce((a, b) => a + b.kotQty, 0) || tbl.activeOrder.items.length,
    });
    tbl.status = 'occupied';
    await persistActiveTableState();
    renderActiveBillDrawer();
    openKotSlipPreview(tbl, kotNo, pendingItems.length ? pendingItems : tbl.activeOrder.items.map((x) => ({ ...x, kotQty: x.qty })));
  });

  document.getElementById('btnPrintKotSlip').addEventListener('click', () => {
    const tbl = getActiveTable();
    if (!tbl || !tbl.activeOrder?.items?.length) return alert('No items in order.');
    openKotSlipPreview(tbl, tbl.activeOrder.kots?.length || 1, tbl.activeOrder.items.map((x) => ({ ...x, kotQty: x.qty })));
  });

  // Settle & Print GST Bill
  document.getElementById('btnSettleBill').addEventListener('click', async () => {
    const tbl = getActiveTable();
    if (!tbl || !tbl.activeOrder?.items?.length) return alert('Cannot settle an empty order.');

    const ord = tbl.activeOrder;
    ord.customerName = document.getElementById('billCustomerName').value.trim();
    ord.customerPhone = document.getElementById('billCustomerPhone').value.trim();
    const tot = calcOrderTotals(ord);

    const promoMap = { promo_desk14: 'DESK14VIP', promo_golden: 'GOLDEN-ROAST-SBC' };
    const payload = {
      locationId: activeLocation,
      tableId: tbl.id,
      tableNumber: tbl.number,
      orderType: ord.orderType,
      customerName: ord.customerName || 'Walk-In Guest',
      customerPhone: ord.customerPhone || '',
      items: ord.items,
      subtotal: tot.subtotal,
      discountType: ord.discountType,
      discountValue: ord.discountValue,
      discountAmount: tot.discountAmount,
      promoCode: promoMap[ord.discountType] || '',
      taxEnabled: ord.taxEnabled,
      cgst: tot.cgst,
      sgst: tot.sgst,
      taxTotal: tot.taxTotal,
      grandTotal: tot.grandTotal,
      paymentMode: activePaymentMode,
      kots: ord.kots || [],
      createdAt: ord.createdAt,
    };

    const res = await fetch('/api/pos/orders/settle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const { invoice } = await res.json();
      posData.orders.unshift(invoice);
      tbl.status = 'vacant';
      tbl.activeOrder = null;
      activeTableId = null;

      document.getElementById('posBillingWorkspace').style.display = 'none';
      document.getElementById('posFloorView').style.display = 'block';
      updateTabCounts();
      renderPosFloor();
      renderLedgerPane();
      openThermalReceipt(invoice);
    }
  });

  document.getElementById('btnVoidActiveTable').addEventListener('click', async () => {
    const tbl = getActiveTable();
    if (!tbl) return;
    if (!confirm(`Clear & reset ${tbl.number} back to Vacant?`)) return;
    tbl.activeOrder = null;
    tbl.status = 'vacant';
    await persistActiveTableState();
    activeTableId = null;
    document.getElementById('posBillingWorkspace').style.display = 'none';
    document.getElementById('posFloorView').style.display = 'block';
    updateTabCounts();
    renderPosFloor();
  });

  function openKotSlipPreview(tbl, kotNo, items) {
    const locObj = (posData.locations || []).find((l) => l.id === activeLocation) || { name: activeLocation };
    document.getElementById('thermalReceiptPrintArea').innerHTML = `
      <div class="thermal-center">
        <strong>SECTION-B COFFEE — KITCHEN KOT #${kotNo}</strong><br>
        <small>${esc(locObj.name)}</small><br>
        <small>${new Date().toLocaleString('en-IN')}</small>
      </div>
      <hr class="thermal-hr">
      <div class="thermal-row"><span><strong>TABLE: ${esc(tbl.number)}</strong></span><span>${esc((tbl.activeOrder.orderType || 'DINE-IN').toUpperCase())}</span></div>
      <hr class="thermal-hr">
      ${items
        .map(
          (it) => `
        <div class="thermal-row">
          <span><strong>${it.kotQty || it.qty}x</strong> ${esc(it.name)} (${esc(it.variant)})</span>
        </div>
        ${it.addons?.length ? `<div>&nbsp;&nbsp;+ ${it.addons.map((a) => esc(a.name)).join(', ')}</div>` : ''}
        ${it.note ? `<div>&nbsp;&nbsp;NOTE: <strong>${esc(it.note)}</strong></div>` : ''}
      `
        )
        .join('')}
      <hr class="thermal-hr">
      <div class="thermal-center"><small>Crafted fresh at 204°C · Desk 14 Labs</small></div>
    `;
    document.getElementById('thermalReceiptModal').classList.add('is-active');
  }

  function openThermalReceipt(inv) {
    const locObj = (posData.locations || []).find((l) => l.id === inv.locationId) || {
      name: inv.locationName,
      address: 'Delhi-NCR',
      gstin: '09AABCS1421K1Z5',
    };
    document.getElementById('thermalReceiptPrintArea').innerHTML = `
      <div class="thermal-center">
        <strong style="font-size:15px;">SECTION-B COFFEE (SBC)</strong><br>
        <small>${esc(locObj.name)}</small><br>
        <small>${esc(locObj.address)}</small><br>
        <small>GSTIN: ${esc(locObj.gstin || '09AABCS1421K1Z5')}</small>
      </div>
      <hr class="thermal-hr">
      <div class="thermal-row"><span>Inv: <strong>${esc(inv.invoiceNo)}</strong></span><span>Tbl: <strong>${esc(inv.tableNumber)}</strong></span></div>
      <div class="thermal-row"><span>Date: ${new Date(inv.settledAt || inv.createdAt).toLocaleString('en-IN')}</span><span>${esc((inv.orderType || '').toUpperCase())}</span></div>
      <div>Guest: ${esc(inv.customerName || 'Walk-In')} ${inv.customerPhone ? `(${esc(inv.customerPhone)})` : ''}</div>
      <hr class="thermal-hr">
      <div class="thermal-row"><strong>ITEM</strong><strong>AMT</strong></div>
      <hr class="thermal-hr">
      ${(inv.items || [])
        .map((it) => {
          const addonSum = (it.addons || []).reduce((a, ad) => a + Number(ad.price || 0), 0);
          const lineAmt = (Number(it.price) + addonSum) * Number(it.qty);
          return `
          <div class="thermal-row">
            <span>${it.qty}x ${esc(it.name)} (${esc(it.variant)})</span>
            <span>₹${lineAmt.toFixed(0)}</span>
          </div>
          ${it.addons?.length ? `<div><small>&nbsp;&nbsp;+ ${it.addons.map((a) => esc(a.name)).join(', ')}</small></div>` : ''}
        `;
        })
        .join('')}
      <hr class="thermal-hr">
      <div class="thermal-row"><span>Subtotal</span><span>₹${Number(inv.subtotal).toFixed(2)}</span></div>
      ${inv.discountAmount > 0 ? `<div class="thermal-row"><span>Discount ${inv.promoCode ? `(${esc(inv.promoCode)})` : ''}</span><span>-₹${Number(inv.discountAmount).toFixed(2)}</span></div>` : ''}
      ${inv.taxTotal > 0 ? `<div class="thermal-row"><span>CGST 2.5%</span><span>₹${Number(inv.cgst).toFixed(2)}</span></div><div class="thermal-row"><span>SGST 2.5%</span><span>₹${Number(inv.sgst).toFixed(2)}</span></div>` : ''}
      <hr class="thermal-hr">
      <div class="thermal-row" style="font-size:15px;"><strong>GRAND TOTAL</strong><strong>₹${Number(inv.grandTotal).toFixed(0)}</strong></div>
      <div class="thermal-row"><small>Paid via:</small><small>${esc((inv.paymentMode || 'UPI').toUpperCase())} · ${esc(inv.status.toUpperCase())}</small></div>
      <hr class="thermal-hr">
      <div class="thermal-center">
        <strong>Coffee, But Better. ☕</strong><br>
        <small>Follow us @sectionbcoffee.india</small>
      </div>
    `;
    document.getElementById('thermalReceiptModal').classList.add('is-active');
  }

  // ---------------------------------------------------------------------------
  // 4. BILLS LEDGER, ANALYTICS, INVENTORY & PETTY CASH
  // ---------------------------------------------------------------------------
  document.getElementById('ledgerLocFilter').addEventListener('change', renderLedgerPane);

  function renderLedgerPane() {
    const locFilter = document.getElementById('ledgerLocFilter').value;
    const allOrders = posData.orders || [];
    const filtered = locFilter === 'all' ? allOrders : allOrders.filter((o) => o.locationId === locFilter);
    const settled = filtered.filter((o) => o.status === 'settled');

    const totalRev = settled.reduce((s, o) => s + Number(o.grandTotal || 0), 0);
    const aov = settled.length ? Math.round(totalRev / settled.length) : 0;
    const upiTotal = settled.filter((o) => o.paymentMode === 'upi').reduce((s, o) => s + Number(o.grandTotal || 0), 0);
    const cashTotal = settled.filter((o) => o.paymentMode === 'cash').reduce((s, o) => s + Number(o.grandTotal || 0), 0);
    const expenses = (posData.expenses || [])
      .filter((e) => locFilter === 'all' || e.locationId === locFilter)
      .reduce((s, e) => s + Number(e.amount || 0), 0);

    document.getElementById('ledgerKpiStrip').innerHTML = `
      <div class="pos-kpi-box">
        <div class="pos-kpi-label">Settled Revenue</div>
        <div class="pos-kpi-val" style="color:#0A4D34;">${inr(totalRev)}</div>
      </div>
      <div class="pos-kpi-box">
        <div class="pos-kpi-label">Invoices · Avg Bill</div>
        <div class="pos-kpi-val">${settled.length} · ${inr(aov)}</div>
      </div>
      <div class="pos-kpi-box">
        <div class="pos-kpi-label">UPI vs Cash</div>
        <div class="pos-kpi-val" style="font-size:1.05rem;">UPI ${inr(upiTotal)} · Cash ${inr(cashTotal)}</div>
      </div>
      <div class="pos-kpi-box">
        <div class="pos-kpi-label">Outlet Petty Expenses</div>
        <div class="pos-kpi-val" style="color:#B45309;">${inr(expenses)}</div>
      </div>
    `;

    document.getElementById('ledgerOrdersBody').innerHTML = filtered
      .map(
        (o) => `
      <tr>
        <td><strong>${esc(o.invoiceNo)}</strong><br><small style="color:#6E5C54;">${new Date(o.settledAt || o.createdAt).toLocaleString('en-IN')}</small></td>
        <td><strong>${esc(o.locationName || o.locationId)}</strong><br><small>${esc(o.tableNumber)} (${esc(o.orderType)})</small></td>
        <td><strong>${esc(o.customerName || 'Guest')}</strong><br><small style="color:#6E5C54;">${(o.items || []).map((i) => `${i.qty}× ${i.name}`).join(', ').slice(0, 65)}</small></td>
        <td><strong>${inr(o.grandTotal)}</strong></td>
        <td><span style="text-transform:uppercase; font-weight:800; font-size:0.75rem;">${esc(o.paymentMode)}</span></td>
        <td><span class="status-badge status-${esc(o.status)}">${esc(o.status)}</span></td>
        <td>
          <div class="table-actions">
            <button type="button" class="btn-tbl" data-reprint-inv="${esc(o.id)}">🧾 Receipt</button>
            ${o.status === 'settled' ? `<button type="button" class="btn-tbl btn-tbl-del" data-void-inv="${esc(o.id)}">Void</button>` : ''}
          </div>
        </td>
      </tr>
    `
      )
      .join('');

    renderInventoryAndExpenses();
  }

  document.getElementById('ledgerOrdersBody').addEventListener('click', async (e) => {
    const rep = e.target.closest('[data-reprint-inv]');
    if (rep) {
      const inv = posData.orders.find((o) => o.id === rep.getAttribute('data-reprint-inv'));
      if (inv) openThermalReceipt(inv);
      return;
    }
    const voidBtn = e.target.closest('[data-void-inv]');
    if (voidBtn) {
      const id = voidBtn.getAttribute('data-void-inv');
      const reason = window.prompt('Reason for voiding this invoice:', 'Customer cancelled / wrong entry');
      if (reason === null) return;
      const res = await fetch(`/api/pos/orders/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'voided', voidReason: reason }),
      });
      if (res.ok) {
        const updated = await res.json();
        const idx = posData.orders.findIndex((o) => o.id === id);
        if (idx !== -1) posData.orders[idx] = updated;
        renderLedgerPane();
        renderPosFloor();
      }
    }
  });

  document.getElementById('btnExportOrdersCsv').addEventListener('click', () => {
    const rows = [['InvoiceNo', 'Location', 'Table', 'Type', 'Guest', 'Subtotal', 'Discount', 'Tax', 'GrandTotal', 'Payment', 'Status', 'SettledAt']];
    (posData.orders || []).forEach((o) => {
      rows.push([
        o.invoiceNo, o.locationName || o.locationId, o.tableNumber, o.orderType,
        `"${(o.customerName || '').replace(/"/g, '""')}"`,
        o.subtotal, o.discountAmount, o.taxTotal, o.grandTotal, o.paymentMode, o.status, o.settledAt || o.createdAt,
      ]);
    });
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `SBC-POS-Sales-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  });

  function renderInventoryAndExpenses() {
    const invEl = document.getElementById('posInventoryList');
    if (invEl) {
      invEl.innerHTML = (posData.inventory || [])
        .map((item) => {
          const qty = item.stock?.[activeLocation] ?? 0;
          const isLow = qty <= (item.minThreshold || 3);
          return `
          <div style="display:flex; justify-content:space-between; align-items:center; padding:0.55rem 0; border-bottom:1px solid rgba(52,30,21,0.08);">
            <div>
              <strong style="font-size:0.84rem;">${esc(item.name)}</strong>
              ${isLow ? '<span class="status-badge status-rejected" style="margin-left:6px;">LOW STOCK</span>' : ''}
              <div style="font-size:0.72rem; color:#6E5C54;">${activeLocation === 'indirapuram' ? 'Indirapuram' : 'Rajendra Nagar'}: <strong>${qty} ${esc(item.unit)}</strong> (Min: ${item.minThreshold})</div>
            </div>
            <div style="display:flex; gap:4px;">
              <button type="button" class="btn-tbl" data-inv-adj="${esc(item.id)}" data-delta="-1">−1</button>
              <button type="button" class="btn-tbl" data-inv-adj="${esc(item.id)}" data-delta="1">+1</button>
            </div>
          </div>
        `;
        })
        .join('');
    }

    const expEl = document.getElementById('posExpensesList');
    if (expEl) {
      const exps = (posData.expenses || []).filter((e) => e.locationId === activeLocation);
      expEl.innerHTML = exps.length
        ? exps
            .map(
              (ex) => `
          <div style="display:flex; justify-content:space-between; align-items:center; padding:0.55rem 0; border-bottom:1px solid rgba(52,30,21,0.08);">
            <div>
              <strong style="font-size:0.84rem;">${esc(ex.title)}</strong>
              <div style="font-size:0.72rem; color:#6E5C54;">${esc(ex.category)} · ${esc(ex.paidBy)} · ${new Date(ex.createdAt).toLocaleDateString()}</div>
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
              <strong style="color:#B45309;">${inr(ex.amount)}</strong>
              <button type="button" class="tbl-mini-btn" data-del-exp="${esc(ex.id)}">🗑️</button>
            </div>
          </div>
        `
            )
            .join('')
        : '<p style="color:#6E5C54; font-size:0.84rem;">No petty cash expenses recorded for this outlet yet.</p>';
    }
  }

  document.getElementById('posInventoryList').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-inv-adj]');
    if (!btn) return;
    const id = btn.getAttribute('data-inv-adj');
    const delta = Number(btn.getAttribute('data-delta'));
    const item = posData.inventory.find((i) => i.id === id);
    if (!item) return;
    item.stock = item.stock || {};
    item.stock[activeLocation] = Math.max(0, +(Number(item.stock[activeLocation] || 0) + delta).toFixed(2));
    await fetch(`/api/pos/inventory/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stock: item.stock }),
    });
    renderInventoryAndExpenses();
  });

  document.getElementById('btnAddInventory').addEventListener('click', () => {
    openGenericModal(`
      <h3 style="margin:0 0 1rem;">📦 Add Raw Supply Item</h3>
      <form id="modalInvForm">
        <div class="form-group"><label class="form-label">Supply Name *</label><input type="text" id="mInvName" class="form-input" required placeholder="e.g. Belgian Speculoos Crumbs"></div>
        <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px;">
          <div class="form-group"><label class="form-label">Unit</label><input type="text" id="mInvUnit" class="form-input" value="kg"></div>
          <div class="form-group"><label class="form-label">Opening Qty</label><input type="number" id="mInvQty" class="form-input" value="10"></div>
          <div class="form-group"><label class="form-label">Min Alert</label><input type="number" id="mInvMin" class="form-input" value="3"></div>
        </div>
        <div style="display:flex; gap:8px; justify-content:flex-end;">
          <button type="button" class="btn-tbl" onclick="closePosModal()">Cancel</button>
          <button type="submit" class="btn-primary-action">Save Supply</button>
        </div>
      </form>
    `);
    document.getElementById('modalInvForm').onsubmit = async (ev) => {
      ev.preventDefault();
      const qty = Number(document.getElementById('mInvQty').value) || 0;
      const res = await fetch('/api/pos/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: document.getElementById('mInvName').value.trim(),
          unit: document.getElementById('mInvUnit').value.trim(),
          minThreshold: Number(document.getElementById('mInvMin').value) || 3,
          stock: { indirapuram: qty, rajendra_nagar: qty },
        }),
      });
      if (res.ok) {
        posData.inventory.unshift(await res.json());
        closePosModal();
        renderInventoryAndExpenses();
      }
    };
  });

  document.getElementById('btnAddExpense').addEventListener('click', () => {
    openGenericModal(`
      <h3 style="margin:0 0 1rem;">💸 Log Outlet Expense (${activeLocation === 'indirapuram' ? 'Indirapuram' : 'Rajendra Nagar'})</h3>
      <form id="modalExpForm">
        <div class="form-group"><label class="form-label">Expense Description *</label><input type="text" id="mExpTitle" class="form-input" required placeholder="e.g. Fresh Mint & Lemons"></div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
          <div class="form-group"><label class="form-label">Amount ₹ *</label><input type="number" id="mExpAmt" class="form-input" required></div>
          <div class="form-group"><label class="form-label">Category</label><input type="text" id="mExpCat" class="form-input" value="Kitchen Produce"></div>
        </div>
        <div style="display:flex; gap:8px; justify-content:flex-end;">
          <button type="button" class="btn-tbl" onclick="closePosModal()">Cancel</button>
          <button type="submit" class="btn-primary-action">Record Expense</button>
        </div>
      </form>
    `);
    document.getElementById('modalExpForm').onsubmit = async (ev) => {
      ev.preventDefault();
      const res = await fetch('/api/pos/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locationId: activeLocation,
          title: document.getElementById('mExpTitle').value.trim(),
          amount: Number(document.getElementById('mExpAmt').value) || 0,
          category: document.getElementById('mExpCat').value.trim(),
        }),
      });
      if (res.ok) {
        posData.expenses.unshift(await res.json());
        closePosModal();
        renderLedgerPane();
      }
    };
  });

  document.getElementById('posExpensesList').addEventListener('click', async (e) => {
    const del = e.target.closest('[data-del-exp]');
    if (!del) return;
    const id = del.getAttribute('data-del-exp');
    await fetch(`/api/pos/expenses/${id}`, { method: 'DELETE' });
    posData.expenses = posData.expenses.filter((x) => x.id !== id);
    renderLedgerPane();
  });

  // ---------------------------------------------------------------------------
  // 5. WEBSITE CMS, FULL MENU CATALOG CRUD & MEDIA UPLOADER
  // ---------------------------------------------------------------------------
  function hydrateCmsForms() {
    document.getElementById('cmsAnnEnabled').checked = !!cmsContent.announcement?.enabled;
    document.getElementById('cmsAnnBadge').value = cmsContent.announcement?.badge || '';
    document.getElementById('cmsAnnText').value = cmsContent.announcement?.text || '';
    document.getElementById('cmsAnnCta').value = cmsContent.announcement?.ctaText || '';
    document.getElementById('cmsHeroMotto').value = cmsContent.hero?.motto || '';
    document.getElementById('cmsMenuTitle').value = cmsContent.menu?.title || '';
    document.getElementById('cmsMenuSub').value = cmsContent.menu?.subtitle || '';
    document.getElementById('cmsClosingSub').value = cmsContent.closing?.subtitle || '';
    document.getElementById('cmsIndAddr').value = cmsContent.campuses?.indirapuram?.address || '';
    document.getElementById('cmsIndHours').value = cmsContent.campuses?.indirapuram?.hours || '';
    document.getElementById('cmsRjnAddr').value = cmsContent.campuses?.rajendraNagar?.address || '';
    document.getElementById('cmsRjnHours').value = cmsContent.campuses?.rajendraNagar?.hours || '';

    const catSel = document.getElementById('cmsMenuCatFilter');
    if (catSel) {
      catSel.innerHTML = ['All Categories', ...(posData.menu?.categories || []).map((c) => c.id)]
        .map((c) => `<option value="${esc(c)}">${esc(c)}</option>`)
        .join('');
    }
  }

  document.getElementById('btnSaveCmsContent').addEventListener('click', async () => {
    const payload = {
      announcement: {
        enabled: document.getElementById('cmsAnnEnabled').checked,
        badge: document.getElementById('cmsAnnBadge').value.trim(),
        text: document.getElementById('cmsAnnText').value.trim(),
        ctaText: document.getElementById('cmsAnnCta').value.trim(),
      },
      hero: { motto: document.getElementById('cmsHeroMotto').value.trim() },
      menu: {
        title: document.getElementById('cmsMenuTitle').value.trim(),
        subtitle: document.getElementById('cmsMenuSub').value.trim(),
      },
      closing: { subtitle: document.getElementById('cmsClosingSub').value.trim() },
      campuses: {
        indirapuram: {
          address: document.getElementById('cmsIndAddr').value.trim(),
          hours: document.getElementById('cmsIndHours').value.trim(),
        },
        rajendraNagar: {
          address: document.getElementById('cmsRjnAddr').value.trim(),
          hours: document.getElementById('cmsRjnHours').value.trim(),
        },
      },
    };
    const res = await fetch('/api/cms/content', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) alert('✦ Website content saved and published live!');
  });

  document.getElementById('cmsMenuSearch').addEventListener('input', renderCmsMenuTable);
  document.getElementById('cmsMenuCatFilter').addEventListener('change', renderCmsMenuTable);

  function renderCmsMenuTable() {
    const q = (document.getElementById('cmsMenuSearch').value || '').trim().toLowerCase();
    const cat = document.getElementById('cmsMenuCatFilter').value;
    const items = (posData.menu?.items || []).filter((it) => {
      if (cat && cat !== 'All Categories' && it.category !== cat) return false;
      if (q && !`${it.name} ${it.category}`.toLowerCase().includes(q)) return false;
      return true;
    });

    document.getElementById('cmsMenuTableBody').innerHTML = items
      .map(
        (it) => `
      <tr>
        <td>
          <div style="display:flex; align-items:center; gap:10px;">
            <img src="${esc(it.image)}" alt="" style="width:42px; height:42px; border-radius:8px; object-fit:cover;">
            <div><strong>${esc(it.name)}</strong><br><small style="color:#6E5C54;">${esc((it.description || '').slice(0, 48))}</small></div>
          </div>
        </td>
        <td><span style="font-weight:700; color:#0A4D34;">${esc(it.category)}</span></td>
        <td>${(it.variants || []).map((v) => `<span class="status-badge status-published" style="margin:2px;">${esc(v.name)}: ₹${v.price}</span>`).join('')}</td>
        <td>
          <button type="button" class="btn-tbl" data-toggle-stock="${esc(it.id)}" data-loc="indirapuram">
            ${it.inStock?.indirapuram !== false ? '✅ In Stock' : '❌ Out (86)'}
          </button>
        </td>
        <td>
          <button type="button" class="btn-tbl" data-toggle-stock="${esc(it.id)}" data-loc="rajendra_nagar">
            ${it.inStock?.rajendra_nagar !== false ? '✅ In Stock' : '❌ Out (86)'}
          </button>
        </td>
        <td>
          <div class="table-actions">
            <button type="button" class="btn-tbl" data-edit-menu="${esc(it.id)}">✏️</button>
            <button type="button" class="btn-tbl btn-tbl-del" data-del-menu="${esc(it.id)}">🗑️</button>
          </div>
        </td>
      </tr>
    `
      )
      .join('');
  }

  document.getElementById('cmsMenuTableBody').addEventListener('click', async (e) => {
    const stockBtn = e.target.closest('[data-toggle-stock]');
    if (stockBtn) {
      const id = stockBtn.getAttribute('data-toggle-stock');
      const loc = stockBtn.getAttribute('data-loc');
      const item = posData.menu.items.find((i) => i.id === id);
      if (!item) return;
      item.inStock = item.inStock || { indirapuram: true, rajendra_nagar: true };
      item.inStock[loc] = item.inStock[loc] === false ? true : false;
      await fetch(`/api/menu/items/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inStock: item.inStock }),
      });
      renderCmsMenuTable();
      return;
    }

    const delBtn = e.target.closest('[data-del-menu]');
    if (delBtn) {
      const id = delBtn.getAttribute('data-del-menu');
      if (!confirm('Delete this item from the website showcase and POS menu?')) return;
      await fetch(`/api/menu/items/${id}`, { method: 'DELETE' });
      posData.menu.items = posData.menu.items.filter((i) => i.id !== id);
      updateTabCounts();
      renderCmsMenuTable();
      return;
    }

    const editBtn = e.target.closest('[data-edit-menu]');
    if (editBtn) {
      const item = posData.menu.items.find((i) => i.id === editBtn.getAttribute('data-edit-menu'));
      if (item) openMenuItemModal(item);
    }
  });

  document.getElementById('btnAddMenuItem').addEventListener('click', () => openMenuItemModal(null));

  function openMenuItemModal(item) {
    const isEdit = !!item;
    const vText = (item?.variants || [{ name: 'Regular', price: 199 }]).map((v) => `${v.name}:${v.price}`).join(', ');
    openGenericModal(`
      <h3 style="margin:0 0 1rem;">${isEdit ? '✏️ Edit Menu Item' : '➕ Add New Menu Item'}</h3>
      <form id="modalMenuItemForm">
        <div class="form-group"><label class="form-label">Item Name *</label><input type="text" id="mmName" class="form-input" value="${esc(item?.name || '')}" required></div>
        <div class="form-group">
          <label class="form-label">Category *</label>
          <select id="mmCat" class="form-select">
            ${(posData.menu?.categories || []).map((c) => `<option value="${esc(c.id)}" ${item?.category === c.id ? 'selected' : ''}>${esc(c.id)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label class="form-label">Variants &amp; Prices ₹ (format: Junior:179, Senior:209 or Regular:249) *</label><input type="text" id="mmVariants" class="form-input" value="${esc(vText)}" required></div>
        <div class="form-group"><label class="form-label">Image URL</label><input type="text" id="mmImg" class="form-input" value="${esc(item?.image || '/hero-coffee.jpg')}"></div>
        <div class="form-group"><label class="form-label">Description</label><input type="text" id="mmDesc" class="form-input" value="${esc(item?.description || '')}"></div>
        <div style="display:flex; gap:8px; justify-content:flex-end;">
          <button type="button" class="btn-tbl" onclick="closePosModal()">Cancel</button>
          <button type="submit" class="btn-primary-action">${isEdit ? 'Update Item' : 'Create Item'}</button>
        </div>
      </form>
    `);
    document.getElementById('modalMenuItemForm').onsubmit = async (ev) => {
      ev.preventDefault();
      const variants = document.getElementById('mmVariants').value.split(',').map((pair) => {
        const [n, p] = pair.split(':').map((s) => s.trim());
        return { name: n || 'Regular', price: Number(p) || 199 };
      });
      const payload = {
        name: document.getElementById('mmName').value.trim(),
        category: document.getElementById('mmCat').value,
        variants,
        image: document.getElementById('mmImg').value.trim(),
        description: document.getElementById('mmDesc').value.trim(),
      };
      const url = isEdit ? `/api/menu/items/${item.id}` : '/api/menu/items';
      const method = isEdit ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (res.ok) {
        const saved = await res.json();
        if (isEdit) {
          const idx = posData.menu.items.findIndex((i) => i.id === item.id);
          if (idx !== -1) posData.menu.items[idx] = saved;
        } else {
          posData.menu.items.unshift(saved);
        }
        closePosModal();
        updateTabCounts();
        renderCmsMenuTable();
      }
    };
  }

  // Image Uploader
  document.getElementById('cmsMediaUploadInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const status = document.getElementById('cmsMediaUploadStatus');
    status.textContent = '⏳ Uploading image...';
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const res = await fetch('/api/media/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: file.name, dataUrl: ev.target.result }),
      });
      if (res.ok) {
        const uploaded = await res.json();
        status.textContent = `✓ Uploaded! URL: ${uploaded.url}`;
        availableMedia.unshift({ label: uploaded.filename, url: uploaded.url, group: 'Uploads' });
        renderUploadedMedia();
      } else {
        status.textContent = '⚠ Upload failed.';
      }
    };
    reader.readAsDataURL(file);
  });

  function renderUploadedMedia() {
    const grid = document.getElementById('cmsUploadedMediaGrid');
    const picks = availableMedia.filter((m) => m.group === 'Uploads' || m.group === 'Brand & Hero').slice(0, 16);
    grid.innerHTML = picks
      .map(
        (m) => `
      <div class="admin-media-item">
        <img src="${esc(m.url)}" alt="${esc(m.label)}" class="admin-media-thumb" loading="lazy">
        <div class="admin-media-body">
          <div style="font-size:0.76rem; font-weight:800; word-break:break-all;">${esc(m.label)}</div>
          <button type="button" class="btn-tbl" style="margin-top:6px;" onclick="navigator.clipboard?.writeText('${esc(m.url)}'); alert('Copied path: ${esc(m.url)}')">📋 Copy Path</button>
        </div>
      </div>
    `
      )
      .join('');
  }

  // ---------------------------------------------------------------------------
  // 6. BLOG, GALLERY, REVIEWS & FAQs CRUD (Preserved & Polished)
  // ---------------------------------------------------------------------------
  function renderBlogTable() {
    document.getElementById('blogTableBody').innerHTML = currentPosts
      .map(
        (p) => `
      <tr>
        <td><strong>${esc(p.title)}</strong><br><small style="color:#6E5C54;">/blog/${esc(p.slug)}</small></td>
        <td><span style="font-weight:700; color:#0A4D34;">${esc(p.category)}</span></td>
        <td><span class="status-badge ${p.published ? 'status-published' : 'status-draft'}">${p.published ? 'Published' : 'Draft'}</span></td>
        <td>${new Date(p.createdAt).toLocaleDateString()}</td>
        <td>
          <div class="table-actions">
            <button type="button" class="btn-tbl" onclick="editPost('${esc(p.id)}')">✏️ Edit</button>
            <button type="button" class="btn-tbl" onclick="window.open('/blog/${esc(p.slug)}?preview=1', '_blank')">👁️ View</button>
            <button type="button" class="btn-tbl btn-tbl-del" onclick="deletePost('${esc(p.id)}')">🗑️</button>
          </div>
        </td>
      </tr>
    `
      )
      .join('');
  }

  const titleInput = document.getElementById('postTitle');
  const slugInput = document.getElementById('postSlug');
  const metaDescInput = document.getElementById('metaDescription');
  const keywordInput = document.getElementById('primaryKeyword');
  const contentInput = document.getElementById('postContent');

  titleInput.addEventListener('input', () => {
    const len = titleInput.value.length;
    document.getElementById('titleCounter').textContent = `${len} / 60 chars`;
    document.getElementById('checkTitle').querySelector('.seo-check-icon').textContent = len >= 45 && len <= 65 ? '✅' : '⚠️';
    if (!document.getElementById('editPostId').value) {
      slugInput.value = titleInput.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      document.getElementById('slugPreview').textContent = slugInput.value;
    }
  });
  slugInput.addEventListener('input', () => {
    document.getElementById('slugPreview').textContent = slugInput.value;
    document.getElementById('checkSlug').querySelector('.seo-check-icon').textContent = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slugInput.value) ? '✅' : '❌';
  });
  metaDescInput.addEventListener('input', () => {
    const len = metaDescInput.value.length;
    document.getElementById('descCounter').textContent = `${len} / 160 chars`;
    document.getElementById('checkDesc').querySelector('.seo-check-icon').textContent = len >= 135 && len <= 165 ? '✅' : '⚠️';
  });
  function checkKw() {
    const kw = keywordInput.value.trim().toLowerCase();
    const ok = kw && titleInput.value.toLowerCase().includes(kw) && contentInput.value.toLowerCase().includes(kw);
    document.getElementById('checkKeyword').querySelector('.seo-check-icon').textContent = !kw ? '⚪' : ok ? '✅' : '⚠️';
  }
  keywordInput.addEventListener('input', checkKw);
  contentInput.addEventListener('input', checkKw);

  window.insertTag = (tag) => {
    const s = contentInput.selectionStart;
    const e = contentInput.selectionEnd;
    const sel = contentInput.value.substring(s, e) || 'Text here';
    contentInput.value = contentInput.value.substring(0, s) + `<${tag}>${sel}</${tag}>` + contentInput.value.substring(e);
    contentInput.focus();
  };

  document.getElementById('btnNewPost').addEventListener('click', () => {
    document.getElementById('blogListView').style.display = 'none';
    document.getElementById('blogEditorView').style.display = 'block';
    document.getElementById('postEditorForm').reset();
    document.getElementById('editPostId').value = '';
    document.getElementById('editorHeading').textContent = 'Draft New Dispatch';
  });
  document.getElementById('btnCancelEdit').addEventListener('click', () => {
    document.getElementById('blogEditorView').style.display = 'none';
    document.getElementById('blogListView').style.display = 'block';
  });

  window.editPost = (id) => {
    const p = currentPosts.find((x) => x.id === id);
    if (!p) return;
    document.getElementById('blogListView').style.display = 'none';
    document.getElementById('blogEditorView').style.display = 'block';
    document.getElementById('editPostId').value = p.id;
    titleInput.value = p.title;
    slugInput.value = p.slug;
    document.getElementById('slugPreview').textContent = p.slug;
    document.getElementById('postCategory').value = p.category;
    document.getElementById('postAuthor').value = p.author;
    document.getElementById('postExcerpt').value = p.excerpt;
    contentInput.value = p.content;
    keywordInput.value = p.primaryKeyword || '';
    document.getElementById('metaTitle').value = p.metaTitle || '';
    metaDescInput.value = p.metaDescription || '';
    document.getElementById('postCover').value = p.coverImage || 'hero-coffee.jpg';
    document.getElementById('postPublished').checked = !!p.published;
  };

  document.getElementById('btnSavePost').addEventListener('click', async () => {
    const id = document.getElementById('editPostId').value;
    const postData = {
      title: titleInput.value.trim(),
      slug: slugInput.value.trim(),
      category: document.getElementById('postCategory').value,
      author: document.getElementById('postAuthor').value.trim(),
      excerpt: document.getElementById('postExcerpt').value.trim(),
      content: contentInput.value.trim(),
      primaryKeyword: keywordInput.value.trim(),
      metaTitle: document.getElementById('metaTitle').value.trim() || titleInput.value.trim(),
      metaDescription: metaDescInput.value.trim() || document.getElementById('postExcerpt').value.trim(),
      coverImage: document.getElementById('postCover').value.trim() || 'hero-coffee.jpg',
      published: document.getElementById('postPublished').checked,
      readTime: Math.max(2, Math.ceil(contentInput.value.split(/\s+/).length / 180)) + ' min read',
    };
    if (!postData.title || !postData.slug || !postData.content) return alert('Fill headline, slug, and content.');
    const res = await fetch(id ? `/api/blog/posts/${id}` : '/api/blog/posts', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(postData),
    });
    if (res.ok) {
      document.getElementById('blogEditorView').style.display = 'none';
      document.getElementById('blogListView').style.display = 'block';
      bootstrapAll();
    }
  });

  document.getElementById('btnLivePreview').addEventListener('click', () => {
    window.open(`/blog/${slugInput.value.trim() || 'preview'}?preview=1`, '_blank');
  });

  window.deletePost = async (id) => {
    if (!confirm('Delete this blog dispatch?')) return;
    await fetch(`/api/blog/posts/${id}`, { method: 'DELETE' });
    bootstrapAll();
  };

  // Gallery
  function renderGalleryGrid() {
    document.getElementById('adminGalleryGrid').innerHTML = currentGallery
      .map(
        (g) => `
      <div class="admin-media-item">
        <img src="${g.image.startsWith('/') ? esc(g.image) : '/' + esc(g.image)}" alt="${esc(g.title)}" class="admin-media-thumb">
        <div class="admin-media-body">
          <div>
            <small style="color:#0A4D34; font-weight:800;">${esc(g.categoryLabel || g.category)}</small>
            <h4 style="margin:4px 0;">${esc(g.title)}</h4>
          </div>
          <button type="button" class="btn-tbl btn-tbl-del" style="width:100%;" onclick="deleteGalleryItem('${esc(g.id)}')">Delete</button>
        </div>
      </div>
    `
      )
      .join('');
  }
  document.getElementById('btnToggleAddMedia').addEventListener('click', () => {
    const b = document.getElementById('addMediaBox');
    b.style.display = b.style.display === 'none' ? 'block' : 'none';
  });
  document.getElementById('btnCancelAddMedia').addEventListener('click', () => {
    document.getElementById('addMediaBox').style.display = 'none';
  });
  document.getElementById('addMediaForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const cat = document.getElementById('mediaCategory').value;
    const labels = { workshops: 'Coffee School & Workshops', launches: 'Campus Launches', community: 'Run Club & Meetups', bakes: 'Kitchen & Bakes' };
    await fetch('/api/gallery', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: document.getElementById('mediaTitle').value.trim(),
        category: cat,
        categoryLabel: labels[cat] || cat,
        image: document.getElementById('mediaImage').value.trim(),
        caption: document.getElementById('mediaCaption').value.trim(),
      }),
    });
    document.getElementById('addMediaBox').style.display = 'none';
    bootstrapAll();
  });
  window.deleteGalleryItem = async (id) => {
    if (!confirm('Delete gallery item?')) return;
    await fetch(`/api/gallery/${id}`, { method: 'DELETE' });
    bootstrapAll();
  };

  // Reviews & Automated Google Maps 5-Star Sync
  function renderReviewsSyncBanner() {
    const el = document.getElementById('gmapsSyncStatusText');
    if (!el || !reviewsSyncConfig) return;
    const activeLocs = (reviewsSyncConfig.locations || []).filter((l) => l.enabled);
    const keyReady = reviewsSyncConfig.hasGoogleKey || reviewsSyncConfig.hasSerpApiKey;
    const lastStr = reviewsSyncConfig.lastRunAt ? `Last run: ${new Date(reviewsSyncConfig.lastRunAt).toLocaleString('en-IN')}` : 'Not synced yet';
    el.innerHTML = `
      <strong>${keyReady ? '🟢 Auto-Sync Active' : '🟠 Needs Google Places / SerpApi Key'}</strong> ·
      Checking <strong>${activeLocs.length} Google Maps locations</strong> every <strong>${reviewsSyncConfig.autoSyncIntervalHours}h</strong> (${lastStr})<br>
      <span style="opacity:0.85;">${esc(reviewsSyncConfig.lastRunSummary || '')}</span>
    `;
  }

  document.getElementById('btnSyncGmapsNow')?.addEventListener('click', async (ev) => {
    const btn = ev.currentTarget;
    btn.disabled = true;
    btn.textContent = 'Syncing 5★ Reviews...';
    try {
      const res = await fetch('/api/reviews/sync-now', { method: 'POST' });
      const data = await res.json();
      alert(data.summary || data.message || 'Sync complete.');
      await bootstrapAll();
    } finally {
      btn.disabled = false;
      btn.textContent = '🔄 Sync 5★ Google Reviews Now';
    }
  });

  document.getElementById('btnGmapsConfigModal')?.addEventListener('click', () => {
    const cfg = reviewsSyncConfig || { autoSyncIntervalHours: 6, locations: [], provider: 'google_places', autoApprove5Star: false };
    const locs = cfg.locations || [];
    openGenericModal(`
      <h3 style="margin:0 0 0.5rem;">📍 Google Maps 5★ Auto-Collector Settings</h3>
      <p style="font-size:0.8rem; color:#6E5C54; margin-bottom:1rem;">
        Configure your Google Maps outlets &amp; API key. Every 5-star review discovered is queued as <strong>Pending</strong> so you can Approve or Disapprove it cleanly.
      </p>
      <form id="gmapsSyncConfigForm">
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
          <div class="form-group">
            <label class="form-label">Provider</label>
            <select id="gmProvider" class="form-select">
              <option value="google_places" ${cfg.provider === 'google_places' ? 'selected' : ''}>Google Places API v1 (Official)</option>
              <option value="serpapi" ${cfg.provider === 'serpapi' ? 'selected' : ''}>SerpApi Google Maps Reviews</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Auto-Check Every (Hours)</label>
            <input type="number" id="gmInterval" class="form-input" value="${cfg.autoSyncIntervalHours || 6}" min="1" max="168">
          </div>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
          <div class="form-group">
            <label class="form-label">Google Places API Key ${cfg.hasGoogleKey ? '(✓ Set)' : ''}</label>
            <input type="password" id="gmGoogleKey" class="form-input" placeholder="${cfg.hasGoogleKey ? 'Leave blank to keep existing' : 'AIzaSy...'}">
          </div>
          <div class="form-group">
            <label class="form-label">SerpApi Key (Optional) ${cfg.hasSerpApiKey ? '(✓ Set)' : ''}</label>
            <input type="password" id="gmSerpKey" class="form-input" placeholder="${cfg.hasSerpApiKey ? 'Leave blank to keep existing' : 'serpapi key'}">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Configured Google Maps Store Locations</label>
          <div id="gmLocList" style="display:flex; flex-direction:column; gap:8px;">
            ${locs
              .map(
                (l, i) => `
              <div class="gm-loc-row" data-idx="${i}" style="background:#FAF8F2; border:1px solid #DDD; padding:0.65rem; border-radius:10px;">
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:6px;">
                  <input type="text" class="form-input gm-loc-name" value="${esc(l.name)}" placeholder="Store Name">
                  <input type="text" class="form-input gm-loc-pid" value="${esc(l.placeId || '')}" placeholder="Google Place ID (auto or ChIJ...)">
                </div>
                <div style="display:flex; gap:6px;">
                  <input type="url" class="form-input gm-loc-url" value="${esc(l.mapsUrl || '')}" placeholder="Google Maps URL" style="flex:1;">
                  <button type="button" class="btn-tbl btn-find-pid" data-loc-idx="${i}">🔍 Find ID</button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
          <button type="button" class="btn-tbl" id="btnAddGmLocation" style="margin-top:8px;">+ Add Another Store Location</button>
        </div>
        <div style="display:flex; gap:8px; justify-content:flex-end;">
          <button type="button" class="btn-tbl" onclick="closePosModal()">Cancel</button>
          <button type="submit" class="btn-primary-action">💾 Save Collector Settings</button>
        </div>
      </form>
    `);

    document.getElementById('btnAddGmLocation').onclick = () => {
      const list = document.getElementById('gmLocList');
      const idx = list.children.length;
      const div = document.createElement('div');
      div.className = 'gm-loc-row';
      div.style.cssText = 'background:#FAF8F2; border:1px solid #DDD; padding:0.65rem; border-radius:10px;';
      div.innerHTML = `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:6px;">
          <input type="text" class="form-input gm-loc-name" placeholder="New SBC Location Name">
          <input type="text" class="form-input gm-loc-pid" placeholder="Google Place ID (ChIJ...)">
        </div>
        <div style="display:flex; gap:6px;">
          <input type="url" class="form-input gm-loc-url" placeholder="https://maps.app.goo.gl/..." style="flex:1;">
          <button type="button" class="btn-tbl btn-find-pid" data-loc-idx="${idx}">🔍 Find ID</button>
        </div>
      `;
      list.appendChild(div);
    };

    document.getElementById('gmLocList').addEventListener('click', async (ev) => {
      const btn = ev.target.closest('.btn-find-pid');
      if (!btn) return;
      const row = btn.closest('.gm-loc-row');
      const name = row.querySelector('.gm-loc-name').value.trim();
      const mapsUrl = row.querySelector('.gm-loc-url').value.trim();
      const gkey = document.getElementById('gmGoogleKey').value.trim();
      btn.textContent = 'Finding...';
      const r = await fetch('/api/reviews/resolve-place', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, mapsUrl, searchQuery: name || mapsUrl, googlePlacesApiKey: gkey }),
      });
      const d = await r.json();
      if (r.ok && d.placeId) {
        row.querySelector('.gm-loc-pid').value = d.placeId;
        btn.textContent = '✓ Found';
      } else {
        alert(d.error || 'Could not resolve Place ID');
        btn.textContent = '🔍 Find ID';
      }
    });

    document.getElementById('gmapsSyncConfigForm').onsubmit = async (ev) => {
      ev.preventDefault();
      const newLocs = Array.from(document.querySelectorAll('#gmLocList .gm-loc-row'))
        .map((row, i) => ({
          id: locs[i]?.id || `loc-${Date.now()}-${i}`,
          name: row.querySelector('.gm-loc-name').value.trim(),
          mapsUrl: row.querySelector('.gm-loc-url').value.trim(),
          placeId: row.querySelector('.gm-loc-pid').value.trim(),
          searchQuery: locs[i]?.searchQuery || row.querySelector('.gm-loc-name').value.trim(),
          enabled: true,
        }))
        .filter((l) => l.name || l.mapsUrl || l.placeId);

      await fetch('/api/reviews/sync-config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: document.getElementById('gmProvider').value,
          autoSyncIntervalHours: parseInt(document.getElementById('gmInterval').value, 10) || 6,
          googlePlacesApiKey: document.getElementById('gmGoogleKey').value.trim(),
          serpApiKey: document.getElementById('gmSerpKey').value.trim(),
          locations: newLocs,
        }),
      });
      closePosModal();
      bootstrapAll();
    };
  });

  function renderReviewsTable(filter = 'all') {
    const filtered =
      filter === 'all'
        ? currentReviews
        : filter === 'google_maps'
        ? currentReviews.filter((r) => r.source === 'google_maps')
        : currentReviews.filter((r) => r.status === filter);

    document.getElementById('reviewsTableBody').innerHTML = filtered
      .map(
        (r) => `
      <tr>
        <td>
          <strong>${esc(r.name)}</strong>
          ${r.source === 'google_maps' ? `<span style="background:#DBEAFE; color:#1E40AF; font-size:0.65rem; padding:1px 6px; border-radius:999px; font-weight:800; margin-left:4px;">📍 Google 5★</span>` : ''}
          <br><small>${esc(r.role)}</small>
        </td>
        <td style="color:#E08A26;">${'★'.repeat(r.rating || 5)}</td>
        <td style="max-width:300px; font-style:italic;">“${esc(r.quote)}”</td>
        <td>${esc(r.locationName || r.favoriteOrder || '—')}</td>
        <td><span class="status-badge status-${esc(r.status)}">${esc(r.status)}</span></td>
        <td>
          <div class="table-actions">
            ${r.status !== 'approved' ? `<button class="btn-tbl" style="background:#DCFCE7; color:#166534; border-color:#86EFAC;" onclick="setReviewStatus('${esc(r.id)}','approved')">Approve ✓</button>` : ''}
            ${r.status !== 'disapproved' ? `<button class="btn-tbl" style="background:#FEE2E2; color:#991B1B; border-color:#FCA5A5;" onclick="setReviewStatus('${esc(r.id)}','disapproved')">Disapprove ✕</button>` : ''}
            <button class="btn-tbl btn-tbl-del" onclick="deleteReview('${esc(r.id)}')">Delete</button>
          </div>
        </td>
      </tr>
    `
      )
      .join('');
  }
  window.filterReviews = (s) => renderReviewsTable(s);
  window.setReviewStatus = async (id, status) => {
    await fetch(`/api/reviews/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
    bootstrapAll();
  };
  window.deleteReview = async (id) => {
    if (!confirm('Delete review?')) return;
    await fetch(`/api/reviews/${id}`, { method: 'DELETE' });
    bootstrapAll();
  };

  // FAQs
  function renderFaqsTable() {
    const sorted = [...currentFaqs].sort((a, b) => (a.order || 99) - (b.order || 99));
    document.getElementById('faqsTableBody').innerHTML = sorted
      .map(
        (f) => `
      <tr>
        <td><strong>${esc(f.question)}</strong></td>
        <td>${esc(f.category)}</td>
        <td style="color:#C87D32;">${esc(f.annotation || '—')}</td>
        <td>${f.relatedSlug ? `<a href="/journal/${esc(f.relatedSlug)}" target="_blank">/${esc(f.relatedSlug)} ↗</a>` : '—'}</td>
        <td>${f.order || '—'}</td>
        <td>
          <div class="table-actions">
            <button class="btn-tbl" onclick="editFaq('${esc(f.id)}')">✏️</button>
            <button class="btn-tbl btn-tbl-del" onclick="deleteFaq('${esc(f.id)}')">🗑️</button>
          </div>
        </td>
      </tr>
    `
      )
      .join('');
  }
  document.getElementById('btnNewFaq').addEventListener('click', () => {
    document.getElementById('editFaqId').value = '';
    document.getElementById('faqEditorForm').reset();
    document.getElementById('faqListView').style.display = 'none';
    document.getElementById('faqEditorView').style.display = 'block';
  });
  document.getElementById('btnCancelFaqEdit').addEventListener('click', () => {
    document.getElementById('faqEditorView').style.display = 'none';
    document.getElementById('faqListView').style.display = 'block';
  });
  window.editFaq = (id) => {
    const f = currentFaqs.find((x) => x.id === id);
    if (!f) return;
    document.getElementById('editFaqId').value = f.id;
    document.getElementById('faqQuestion').value = f.question || '';
    document.getElementById('faqCategory').value = f.category || 'Bean Sourcing & Terroir';
    document.getElementById('faqTargetQuery').value = f.targetQuery || '';
    document.getElementById('faqRelatedSlug').value = f.relatedSlug || '';
    document.getElementById('faqOrder').value = f.order || 1;
    document.getElementById('faqAnnotation').value = f.annotation || '';
    document.getElementById('faqAnswer').value = f.answer || '';
    document.getElementById('faqListView').style.display = 'none';
    document.getElementById('faqEditorView').style.display = 'block';
  };
  document.getElementById('btnSaveFaq').addEventListener('click', async () => {
    const id = document.getElementById('editFaqId').value;
    const payload = {
      question: document.getElementById('faqQuestion').value.trim(),
      category: document.getElementById('faqCategory').value,
      targetQuery: document.getElementById('faqTargetQuery').value.trim(),
      relatedSlug: document.getElementById('faqRelatedSlug').value.trim() || null,
      order: parseInt(document.getElementById('faqOrder').value, 10) || 1,
      annotation: document.getElementById('faqAnnotation').value.trim(),
      answer: document.getElementById('faqAnswer').value.trim(),
    };
    if (!payload.question || !payload.answer) return alert('Fill question and answer.');
    await fetch(id ? `/api/faqs/${id}` : '/api/faqs', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    document.getElementById('faqEditorView').style.display = 'none';
    document.getElementById('faqListView').style.display = 'block';
    bootstrapAll();
  });
  window.deleteFaq = async (id) => {
    if (!confirm('Delete FAQ?')) return;
    await fetch(`/api/faqs/${id}`, { method: 'DELETE' });
    bootstrapAll();
  };

  // Modal helpers
  function openGenericModal(html) {
    document.getElementById('posGenericModalBody').innerHTML = html;
    document.getElementById('posGenericModal').classList.add('is-active');
  }
  window.closePosModal = () => {
    document.getElementById('posGenericModal').classList.remove('is-active');
  };

  checkAuth();
})();
