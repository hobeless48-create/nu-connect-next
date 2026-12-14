(() => {
  'use strict';

  const ASSET_BASE = 'assets/avatar/';
  const CATALOG_URL = `${ASSET_BASE}avatar-catalog.json`;
  const DEFAULT_CANVAS_SIZE = { width: 512, height: 512 };
  const DEFAULT_ANCHOR = { x: 256, y: 448, normalizedX: 0.5, normalizedY: 0.875 };

  const dom = {
    canvas: document.getElementById('avatar-canvas'),
    stageShell: document.getElementById('stage-shell'),
    campusMockLayer: document.getElementById('campus-mock-layer'),
    campusMockUi: document.getElementById('campus-mock-ui'),
    loadingVeil: document.getElementById('loading-veil'),
    loadingText: document.getElementById('loading-text'),
    statusBadge: document.getElementById('status-badge'),
    telemetryPill: document.getElementById('telemetry-pill'),
    alertBanner: document.getElementById('alert-banner'),
    alertTitle: document.getElementById('alert-title'),
    alertMessage: document.getElementById('alert-message'),
    btnRetry: document.getElementById('btn-retry'),
    bgSwitcher: document.getElementById('bg-switcher'),
    btnFlip: document.getElementById('btn-flip'),
    btnWalk: document.getElementById('btn-walk'),
    btnOverlay: document.getElementById('btn-overlay'),
    btnReset: document.getElementById('btn-reset'),
    btnShowAll: document.getElementById('btn-show-all'),
    btnHideAll: document.getElementById('btn-hide-all'),
    presetList: document.getElementById('preset-list'),
    layerList: document.getElementById('layer-list'),
    outfitOverlapNote: document.getElementById('outfit-overlap-note'),
    compareSwitcher: document.getElementById('compare-switcher'),
    opacityRow: document.getElementById('opacity-row'),
    compareOpacity: document.getElementById('compare-opacity'),
    opacityValue: document.getElementById('opacity-value'),
    compareNote: document.getElementById('compare-note'),
    viewportRef: document.getElementById('viewport-ref'),
    refSideImg: document.getElementById('ref-side-img'),
    refOverlayImg: document.getElementById('ref-overlay-img'),
    refOverlaySvg: document.getElementById('ref-overlay-svg'),
    refFilename: document.getElementById('ref-filename'),
    diffReadout: document.getElementById('diff-readout'),
    liveMeta: document.getElementById('live-meta'),
    tAnchor: document.getElementById('t-anchor'),
    tFlip: document.getElementById('t-flip'),
    tBounce: document.getElementById('t-bounce'),
    tParity: document.getElementById('t-parity'),
    catalogFooter: document.getElementById('catalog-footer'),
  };

  const ctx = dom.canvas.getContext('2d', { willReadFrequently: true });

  const state = {
    loaded: false,
    loading: false,
    error: null,
    catalog: null,
    canvasSize: { ...DEFAULT_CANVAS_SIZE },
    anchor: { ...DEFAULT_ANCHOR },
    layers: [],
    layerMap: new Map(),
    images: new Map(),
    layerStatuses: new Map(),
    previewImages: new Map(),
    activePresetId: null,
    activeLayerIds: new Set(),
    flipped: false,
    walkBounce: false,
    showOverlay: true,
    compareMode: 'off', // 'off' | 'side-by-side' | 'overlay'
    compareOpacity: 0.45,
    background: 'checker', // 'checker' | 'light' | 'dark' | 'campus'
    rafId: null,
    walkStartTs: 0,
    bounceMetrics: {
      liftY: 0,
      tiltRad: 0,
      bodyScaleX: 1,
      bodyScaleY: 1,
      shadowScaleX: 1,
      shadowScaleY: 1,
      shadowAlpha: 1,
    },
    lastParity: null,
  };

  function showAlert(title, message) {
    dom.alertTitle.textContent = title;
    dom.alertMessage.textContent = message;
    dom.alertBanner.hidden = false;
  }

  function hideAlert() {
    dom.alertBanner.hidden = true;
  }

  function setStatus(kind, text) {
    dom.statusBadge.className = `status-pill status-${kind}`;
    dom.statusBadge.textContent = text;
  }

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`โหลดไฟล์ภาพไม่สำเร็จ: ${url}`));
      img.src = url;
    });
  }

  function getOrderedVisibleLayers() {
    return state.layers
      .filter((layer) => state.activeLayerIds.has(layer.id))
      .sort((a, b) => a.zIndex - b.zIndex);
  }

  function getActivePreset() {
    if (!state.catalog || !Array.isArray(state.catalog.presets)) return null;
    return state.catalog.presets.find((p) => p.id === state.activePresetId) || state.catalog.presets[0] || null;
  }

  function computeBounceMetrics(timestamp) {
    if (!state.walkBounce) {
      return {
        liftY: 0,
        tiltRad: 0,
        bodyScaleX: 1,
        bodyScaleY: 1,
        shadowScaleX: 1,
        shadowScaleY: 1,
        shadowAlpha: 1,
      };
    }

    if (!state.walkStartTs) state.walkStartTs = timestamp;
    const elapsedSec = (timestamp - state.walkStartTs) / 1000;
    // LINE PLAY rhythmic two-step walk bounce (~2.2 steps/sec)
    const phase = elapsedSec * Math.PI * 2.2;
    const stepArc = Math.abs(Math.sin(phase));
    const liftY = -stepArc * 14;
    const tiltRad = Math.sin(phase) * 0.026;
    const stretch = (stepArc - 0.45) * 0.032;

    return {
      liftY,
      tiltRad,
      bodyScaleX: 1 - stretch * 0.8,
      bodyScaleY: 1 + stretch,
      shadowScaleX: 1 - stepArc * 0.14,
      shadowScaleY: 1 - stepArc * 0.12,
      shadowAlpha: 1 - stepArc * 0.18,
    };
  }

  function drawAvatarLayers(targetCtx, metrics, includeOverlay) {
    const { width, height } = state.canvasSize;
    const { x: ax, y: ay } = state.anchor;
    targetCtx.clearRect(0, 0, width, height);

    const visibleLayers = getOrderedVisibleLayers();

    for (const layer of visibleLayers) {
      const img = state.images.get(layer.id);
      if (!img) continue;

      targetCtx.save();

      if (layer.category === 'shadow') {
        // Ground shadow stays pinned on the floor at anchor (256, 448)
        targetCtx.translate(ax, ay);
        if (state.flipped) targetCtx.scale(-1, 1);
        targetCtx.scale(metrics.shadowScaleX, metrics.shadowScaleY);
        targetCtx.globalAlpha = metrics.shadowAlpha;
        targetCtx.translate(-ax, -ay);
        targetCtx.drawImage(img, 0, 0, width, height);
      } else {
        // Body, hair, outfit, face, and accessory bounce rigidly as one unit
        targetCtx.translate(ax, ay + metrics.liftY);
        if (state.flipped) targetCtx.scale(-1, 1);
        targetCtx.rotate(metrics.tiltRad);
        targetCtx.scale(metrics.bodyScaleX, metrics.bodyScaleY);
        targetCtx.translate(-ax, -ay);
        targetCtx.drawImage(img, 0, 0, width, height);
      }

      targetCtx.restore();
    }

    if (includeOverlay) {
      drawDebugOverlay(targetCtx, width, height, ax, ay, metrics);
    }
  }

  function drawDebugOverlay(targetCtx, width, height, ax, ay, metrics) {
    targetCtx.save();

    // Outer 512x512 canvas boundary
    targetCtx.strokeStyle = '#0D9488';
    targetCtx.lineWidth = 2;
    targetCtx.setLineDash([8, 5]);
    targetCtx.strokeRect(1, 1, width - 2, height - 2);

    // Center axis x=256 and ground baseline y=448
    targetCtx.lineWidth = 1.5;
    targetCtx.setLineDash([5, 5]);
    targetCtx.beginPath();
    targetCtx.moveTo(ax, 0);
    targetCtx.lineTo(ax, height);
    targetCtx.moveTo(0, ay);
    targetCtx.lineTo(width, ay);
    targetCtx.stroke();

    // Anchor target marker at (256, 448)
    targetCtx.setLineDash([]);
    targetCtx.strokeStyle = '#E86F1F';
    targetCtx.lineWidth = 2.5;
    targetCtx.beginPath();
    targetCtx.arc(ax, ay, 8, 0, Math.PI * 2);
    targetCtx.stroke();

    targetCtx.fillStyle = '#E86F1F';
    targetCtx.beginPath();
    targetCtx.arc(ax, ay, 2.5, 0, Math.PI * 2);
    targetCtx.fill();

    // Show lifted body pivot marker while Walk Bounce is active
    if (state.walkBounce && Math.abs(metrics.liftY) > 0.2) {
      const liftedY = ay + metrics.liftY;
      targetCtx.strokeStyle = '#E86F1F';
      targetCtx.lineWidth = 1.5;
      targetCtx.beginPath();
      targetCtx.moveTo(ax, ay);
      targetCtx.lineTo(ax, liftedY);
      targetCtx.stroke();

      targetCtx.fillStyle = '#0D9488';
      targetCtx.beginPath();
      targetCtx.arc(ax, liftedY, 3.5, 0, Math.PI * 2);
      targetCtx.fill();
    }

    // Coordinate label pill
    const label = `anchor (${ax}, ${ay})`;
    targetCtx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    const textWidth = targetCtx.measureText(label).width;
    const pillW = textWidth + 14;
    const pillH = 22;
    const pillX = Math.min(width - pillW - 8, ax + 12);
    const pillY = ay + 10;

    targetCtx.fillStyle = 'rgba(24, 34, 53, 0.86)';
    targetCtx.beginPath();
    targetCtx.roundRect(pillX, pillY, pillW, pillH, 6);
    targetCtx.fill();

    targetCtx.fillStyle = '#FFFFFF';
    targetCtx.textBaseline = 'middle';
    targetCtx.fillText(label, pillX + 7, pillY + pillH / 2 + 0.5);

    targetCtx.restore();
  }

  function renderFrame(timestamp = performance.now()) {
    state.bounceMetrics = computeBounceMetrics(timestamp);
    drawAvatarLayers(ctx, state.bounceMetrics, state.showOverlay);
    updateBounceTelemetry();
  }

  function tick(timestamp) {
    renderFrame(timestamp);
    if (state.walkBounce) {
      state.rafId = requestAnimationFrame(tick);
    } else {
      state.rafId = null;
    }
  }

  function startWalkLoop() {
    if (state.rafId) cancelAnimationFrame(state.rafId);
    state.walkStartTs = 0;
    state.rafId = requestAnimationFrame(tick);
  }

  function stopWalkLoop() {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    state.walkStartTs = 0;
    renderFrame();
  }

  function compareWithReference() {
    const preset = getActivePreset();
    if (!preset) return null;
    const refImg = state.previewImages.get(preset.id);
    if (!refImg) return null;

    const { width, height } = state.canvasSize;
    const liveCanvas = document.createElement('canvas');
    liveCanvas.width = width;
    liveCanvas.height = height;
    const liveCtx = liveCanvas.getContext('2d', { willReadFrequently: true });
    drawAvatarLayers(liveCtx, computeBounceMetrics(performance.now()), false);

    const refCanvas = document.createElement('canvas');
    refCanvas.width = width;
    refCanvas.height = height;
    const refCtx = refCanvas.getContext('2d', { willReadFrequently: true });
    refCtx.drawImage(refImg, 0, 0, width, height);

    const liveData = liveCtx.getImageData(0, 0, width, height).data;
    const refData = refCtx.getImageData(0, 0, width, height).data;

    let maxChannelDiff = 0;
    let mismatchedPixels = 0;
    let maxVisibleDiff = 0;
    let visibleMismatchedPixels = 0;
    const totalPixels = width * height;
    const VISIBLE_TOLERANCE = 3; // Covers Canvas 2D 8-bit premultiplied-alpha rounding

    for (let i = 0; i < liveData.length; i += 4) {
      const dr = Math.abs(liveData[i] - refData[i]);
      const dg = Math.abs(liveData[i + 1] - refData[i + 1]);
      const db = Math.abs(liveData[i + 2] - refData[i + 2]);
      const da = Math.abs(liveData[i + 3] - refData[i + 3]);
      const pixelDiff = Math.max(dr, dg, db, da);
      if (pixelDiff > 0) {
        mismatchedPixels += 1;
        if (pixelDiff > maxChannelDiff) maxChannelDiff = pixelDiff;
      }

      const al = liveData[i + 3] / 255;
      const ar = refData[i + 3] / 255;
      const visDiff = Math.max(
        Math.abs(liveData[i] * al - refData[i] * ar),
        Math.abs(liveData[i + 1] * al - refData[i + 1] * ar),
        Math.abs(liveData[i + 2] * al - refData[i + 2] * ar),
        da
      );
      if (visDiff > maxVisibleDiff) maxVisibleDiff = visDiff;
      if (visDiff > VISIBLE_TOLERANCE) visibleMismatchedPixels += 1;
    }

    const result = {
      presetId: preset.id,
      previewFile: preset.preview,
      totalPixels,
      mismatchedPixels,
      maxChannelDiff,
      visibleMismatchedPixels,
      maxVisibleDiff: Number(maxVisibleDiff.toFixed(2)),
      exactMatch: mismatchedPixels === 0,
      visualMatch: visibleMismatchedPixels === 0,
      matchPercent: Number((((totalPixels - visibleMismatchedPixels) / totalPixels) * 100).toFixed(4)),
    };
    state.lastParity = result;
    return result;
  }

  function updateParityReadout() {
    if (!state.loaded) return;
    if (state.flipped || state.walkBounce) {
      const reason = state.flipped && state.walkBounce
        ? 'เปิด Flip + Bounce'
        : state.flipped
          ? 'เปิด Flip อยู่'
          : 'กำลัง Walk Bounce';
      dom.tParity.textContent = reason;
      dom.diffReadout.textContent = reason;
      return;
    }

    const parity = compareWithReference();
    if (!parity) {
      dom.tParity.textContent = 'ไม่มีภาพอ้างอิง';
      dom.diffReadout.textContent = 'ไม่มีภาพอ้างอิง';
      return;
    }

    if (parity.exactMatch) {
      dom.tParity.textContent = 'ตรงกัน 100% (0 px)';
      dom.diffReadout.textContent = 'ตรงกัน 100%';
    } else if (parity.visualMatch) {
      dom.tParity.textContent = `ตรงกัน 100% (premul Δ${parity.maxVisibleDiff})`;
      dom.diffReadout.textContent = 'ตรงกัน 100%';
    } else {
      dom.tParity.textContent = `ต่าง ${parity.visibleMismatchedPixels.toLocaleString()} px (Δ${parity.maxVisibleDiff})`;
      dom.diffReadout.textContent = `ต่าง ${parity.visibleMismatchedPixels.toLocaleString()} px`;
    }
  }

  function updateBounceTelemetry() {
    const m = state.bounceMetrics;
    if (state.walkBounce) {
      dom.tBounce.textContent = `ทำงาน (dy ${m.liftY.toFixed(1)}px · เงา ${m.shadowScaleX.toFixed(2)}×)`;
    } else {
      dom.tBounce.textContent = 'ปิด (dy 0.0px · เงา 1.00×)';
    }
  }

  function updateReferenceUI() {
    const preset = getActivePreset();
    const previewUrl = preset ? `${ASSET_BASE}${preset.preview}` : '';

    dom.stageShell.dataset.compare = state.compareMode;
    dom.viewportRef.hidden = state.compareMode !== 'side-by-side';
    dom.refOverlayImg.hidden = state.compareMode !== 'overlay';
    dom.opacityRow.hidden = state.compareMode !== 'overlay';
    dom.refOverlaySvg.toggleAttribute('hidden', !state.showOverlay);

    if (preset) {
      dom.refFilename.textContent = preset.preview;
      if (dom.refSideImg.getAttribute('src') !== previewUrl) {
        dom.refSideImg.src = previewUrl;
      }
      if (dom.refOverlayImg.getAttribute('src') !== previewUrl) {
        dom.refOverlayImg.src = previewUrl;
      }
    }

    dom.refOverlayImg.style.opacity = String(state.compareOpacity);
    dom.compareOpacity.value = String(Math.round(state.compareOpacity * 100));
    dom.opacityValue.textContent = `${Math.round(state.compareOpacity * 100)}%`;

    for (const btn of dom.compareSwitcher.querySelectorAll('.seg-btn')) {
      const active = btn.dataset.compare === state.compareMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    }

    if (state.compareMode !== 'off' && (state.flipped || state.walkBounce)) {
      dom.compareNote.textContent = 'หมายเหตุ: ภาพอ้างอิงเป็นท่ายืนปกติ (ไม่พลิก/ไม่เด้ง) ปิด Flip และ Walk Bounce เพื่อเทียบพิกเซลแบบ 1:1';
      dom.compareNote.hidden = false;
    } else {
      dom.compareNote.hidden = true;
    }
  }

  function updateToolbarAndTelemetry() {
    dom.btnFlip.classList.toggle('is-active', state.flipped);
    dom.btnFlip.setAttribute('aria-pressed', String(state.flipped));

    dom.btnWalk.classList.toggle('is-active', state.walkBounce);
    dom.btnWalk.setAttribute('aria-pressed', String(state.walkBounce));

    dom.btnOverlay.classList.toggle('is-active', state.showOverlay);
    dom.btnOverlay.setAttribute('aria-pressed', String(state.showOverlay));

    dom.stageShell.classList.remove('bg-checker', 'bg-light', 'bg-dark', 'bg-campus');
    dom.stageShell.classList.add(`bg-${state.background}`);
    const isCampus = state.background === 'campus';
    dom.campusMockLayer.hidden = !isCampus;
    dom.campusMockUi.hidden = !isCampus;

    for (const btn of dom.bgSwitcher.querySelectorAll('.seg-btn')) {
      const active = btn.dataset.bg === state.background;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    }

    const activeCount = state.activeLayerIds.size;
    const totalCount = state.layers.length;
    dom.telemetryPill.textContent = `${state.canvasSize.width}×${state.canvasSize.height} · ${activeCount}/${totalCount} เลเยอร์`;
    dom.tAnchor.textContent = `(${state.anchor.x}, ${state.anchor.y}) / (${state.anchor.normalizedX}, ${state.anchor.normalizedY})`;
    dom.tFlip.textContent = state.flipped
      ? `พลิกซ้าย-ขวา (scaleX -1 รอบ x=${state.anchor.x})`
      : 'ปกติ (scaleX 1)';
    dom.liveMeta.textContent = `anchor (${state.anchor.x}, ${state.anchor.y})`;

    const activeOutfits = state.layers.filter(
      (l) => l.category === 'outfit' && state.activeLayerIds.has(l.id)
    );
    dom.outfitOverlapNote.hidden = activeOutfits.length <= 1;

    updateReferenceUI();
    updateBounceTelemetry();
    updateParityReadout();
  }

  function renderPresetButtons() {
    dom.presetList.innerHTML = '';
    if (!state.catalog || !Array.isArray(state.catalog.presets)) return;

    for (const preset of state.catalog.presets) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `preset-btn${preset.id === state.activePresetId ? ' is-active' : ''}`;
      btn.dataset.presetId = preset.id;
      btn.setAttribute('aria-pressed', String(preset.id === state.activePresetId));

      const img = document.createElement('img');
      img.className = 'preset-thumb';
      img.src = `${ASSET_BASE}${preset.preview}`;
      img.alt = preset.label;

      const title = document.createElement('span');
      title.className = 'preset-title';
      title.textContent = preset.label.split(' (')[0];

      const sub = document.createElement('span');
      sub.className = 'preset-sub mono-num';
      const outfitId = preset.layers.find((id) => id.startsWith('outfit_')) || preset.id;
      sub.textContent = outfitId;

      btn.append(img, title, sub);
      btn.addEventListener('click', () => setPreset(preset.id));
      dom.presetList.appendChild(btn);
    }
  }

  function renderLayerList() {
    dom.layerList.innerHTML = '';
    // Sort top-to-bottom visually (highest zIndex first) for intuitive layer inspection
    const sortedForUi = [...state.layers].sort((a, b) => {
      if (b.zIndex !== a.zIndex) return b.zIndex - a.zIndex;
      return a.id.localeCompare(b.id);
    });

    for (const layer of sortedForUi) {
      const isVisible = state.activeLayerIds.has(layer.id);
      const status = state.layerStatuses.get(layer.id) || { ok: false, error: 'ยังไม่โหลด' };

      const li = document.createElement('li');
      li.className = `layer-row${!isVisible ? ' is-disabled' : ''}${!status.ok ? ' is-error' : ''}`;
      li.dataset.layerId = layer.id;

      const label = document.createElement('label');
      label.className = 'layer-main';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'layer-checkbox';
      checkbox.checked = isVisible;
      checkbox.dataset.layerToggle = layer.id;
      checkbox.addEventListener('change', () => setLayerVisible(layer.id, checkbox.checked));

      const zBadge = document.createElement('span');
      zBadge.className = 'z-badge';
      zBadge.textContent = `z${layer.zIndex}`;

      const info = document.createElement('span');
      info.className = 'layer-info';

      const name = document.createElement('span');
      name.className = 'layer-name';
      name.textContent = layer.label;

      const meta = document.createElement('span');
      meta.className = 'layer-meta';
      meta.textContent = `${layer.id} · ${layer.file}`;

      info.append(name, meta);
      label.append(checkbox, zBadge, info);

      const tag = document.createElement('span');
      tag.className = `layer-state-tag${status.ok ? '' : ' tag-err'}`;
      tag.textContent = status.ok ? (isVisible ? 'แสดง' : 'ซ่อน') : 'พลาด';

      li.append(label, tag);
      dom.layerList.appendChild(li);
    }
  }

  function syncPresetButtons() {
    for (const btn of dom.presetList.querySelectorAll('.preset-btn')) {
      const active = btn.dataset.presetId === state.activePresetId;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
  }

  function syncLayerListUI() {
    for (const row of dom.layerList.querySelectorAll('.layer-row')) {
      const layerId = row.dataset.layerId;
      const isVisible = state.activeLayerIds.has(layerId);
      const status = state.layerStatuses.get(layerId) || { ok: false };
      row.classList.toggle('is-disabled', !isVisible);
      const cb = row.querySelector('.layer-checkbox');
      if (cb) cb.checked = isVisible;
      const tag = row.querySelector('.layer-state-tag');
      if (tag && status.ok) tag.textContent = isVisible ? 'แสดง' : 'ซ่อน';
    }
  }

  function setPreset(presetId) {
    if (!state.catalog) return false;
    const preset = state.catalog.presets.find((p) => p.id === presetId);
    if (!preset) return false;

    state.activePresetId = preset.id;
    state.activeLayerIds = new Set(preset.layers);
    syncPresetButtons();
    syncLayerListUI();
    renderFrame();
    updateToolbarAndTelemetry();
    return true;
  }

  function setLayerVisible(layerId, visible) {
    if (!state.layerMap.has(layerId)) return false;
    if (visible) {
      state.activeLayerIds.add(layerId);
    } else {
      state.activeLayerIds.delete(layerId);
    }
    syncLayerListUI();
    renderFrame();
    updateToolbarAndTelemetry();
    return true;
  }

  function toggleLayer(layerId) {
    return setLayerVisible(layerId, !state.activeLayerIds.has(layerId));
  }

  function setFlipped(flipped) {
    state.flipped = Boolean(flipped);
    renderFrame();
    updateToolbarAndTelemetry();
    return state.flipped;
  }

  function setWalkBounce(enabled) {
    state.walkBounce = Boolean(enabled);
    if (state.walkBounce) {
      startWalkLoop();
    } else {
      stopWalkLoop();
    }
    updateToolbarAndTelemetry();
    return state.walkBounce;
  }

  function setOverlay(enabled) {
    state.showOverlay = Boolean(enabled);
    renderFrame();
    updateToolbarAndTelemetry();
    return state.showOverlay;
  }

  function setCompareMode(mode) {
    if (!['off', 'side-by-side', 'overlay'].includes(mode)) return false;
    state.compareMode = mode;
    updateToolbarAndTelemetry();
    return true;
  }

  function setCompareOpacity(value) {
    const clamped = Math.max(0, Math.min(1, Number(value)));
    if (Number.isNaN(clamped)) return false;
    state.compareOpacity = clamped;
    updateReferenceUI();
    return true;
  }

  function setBackground(bg) {
    if (!['checker', 'light', 'dark', 'campus'].includes(bg)) return false;
    state.background = bg;
    updateToolbarAndTelemetry();
    return true;
  }

  async function initCatalog() {
    state.loading = true;
    state.error = null;
    hideAlert();
    dom.loadingVeil.hidden = false;
    dom.loadingText.textContent = 'กำลังโหลด avatar-catalog.json…';
    setStatus('loading', 'กำลังโหลดแคตตาล็อก…');

    try {
      const response = await fetch(CATALOG_URL, { cache: 'no-cache' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} (${response.statusText || 'ไม่สามารถอ่านแคตตาล็อกได้'})`);
      }

      const catalog = await response.json();
      if (!catalog || !Array.isArray(catalog.layers) || !Array.isArray(catalog.presets)) {
        throw new Error('โครงสร้าง avatar-catalog.json ไม่ถูกต้อง (ไม่พบ layers หรือ presets)');
      }

      state.catalog = catalog;
      state.canvasSize = {
        width: catalog.canvas?.width || DEFAULT_CANVAS_SIZE.width,
        height: catalog.canvas?.height || DEFAULT_CANVAS_SIZE.height,
      };
      state.anchor = {
        x: catalog.anchor?.x ?? DEFAULT_ANCHOR.x,
        y: catalog.anchor?.y ?? DEFAULT_ANCHOR.y,
        normalizedX: catalog.anchor?.normalizedX ?? DEFAULT_ANCHOR.normalizedX,
        normalizedY: catalog.anchor?.normalizedY ?? DEFAULT_ANCHOR.normalizedY,
      };

      dom.canvas.width = state.canvasSize.width;
      dom.canvas.height = state.canvasSize.height;

      state.layers = [...catalog.layers].sort((a, b) => a.zIndex - b.zIndex);
      state.layerMap = new Map(state.layers.map((l) => [l.id, l]));
      state.images.clear();
      state.layerStatuses.clear();
      state.previewImages.clear();

      let loadedCount = 0;
      const totalImages = state.layers.length + catalog.presets.length;
      const failedFiles = [];

      dom.loadingText.textContent = `กำลังโหลดภาพเลเยอร์ (0/${totalImages})…`;

      const layerPromises = state.layers.map(async (layer) => {
        const url = `${ASSET_BASE}${layer.file}`;
        try {
          const img = await loadImage(url);
          state.images.set(layer.id, img);
          state.layerStatuses.set(layer.id, {
            ok: true,
            width: img.naturalWidth,
            height: img.naturalHeight,
            file: layer.file,
          });
        } catch (err) {
          state.layerStatuses.set(layer.id, { ok: false, error: err.message, file: layer.file });
          failedFiles.push(layer.file);
        } finally {
          loadedCount += 1;
          dom.loadingText.textContent = `กำลังโหลดภาพเลเยอร์ (${loadedCount}/${totalImages})…`;
        }
      });

      const previewPromises = catalog.presets.map(async (preset) => {
        if (!preset.preview) return;
        const url = `${ASSET_BASE}${preset.preview}`;
        try {
          const img = await loadImage(url);
          state.previewImages.set(preset.id, img);
        } catch (err) {
          failedFiles.push(preset.preview);
        } finally {
          loadedCount += 1;
          dom.loadingText.textContent = `กำลังโหลดภาพเลเยอร์ (${loadedCount}/${totalImages})…`;
        }
      });

      await Promise.all([...layerPromises, ...previewPromises]);

      state.loaded = true;
      state.loading = false;
      dom.loadingVeil.hidden = true;

      const defaultPreset = catalog.presets[0];
      state.activePresetId = defaultPreset ? defaultPreset.id : null;
      state.activeLayerIds = new Set(defaultPreset ? defaultPreset.layers : state.layers.map((l) => l.id));

      renderPresetButtons();
      renderLayerList();
      renderFrame();
      updateToolbarAndTelemetry();

      if (failedFiles.length > 0) {
        state.error = `โหลดบางไฟล์ไม่สำเร็จ: ${failedFiles.join(', ')}`;
        setStatus('error', `โหลดพลาด ${failedFiles.length} ไฟล์`);
        showAlert('บางเลเยอร์โหลดไม่สำเร็จ', `ไม่พบหรือเปิดไฟล์ไม่ได้: ${failedFiles.join(', ')}`);
      } else {
        setStatus('ready', `พร้อมทดสอบ (${state.layers.length} เลเยอร์)`);
      }

      dom.catalogFooter.textContent = '';
      const codeEl = document.createElement('code');
      codeEl.textContent = CATALOG_URL;
      dom.catalogFooter.append(
        `${catalog.name} v${catalog.version} · โหลดจาก `,
        codeEl,
        ` · ${catalog.style}`
      );
    } catch (err) {
      state.loaded = false;
      state.loading = false;
      state.error = err instanceof Error ? err.message : String(err);
      dom.loadingVeil.hidden = true;
      setStatus('error', 'โหลดแคตตาล็อกพลาด');

      const protocolHint = window.location.protocol === 'file:'
        ? ' (หากเปิดผ่าน file:// กรุณารันผ่าน local HTTP server เช่น python3 -m http.server)'
        : '';
      showAlert('โหลดข้อมูลอวาตาร์ไม่สำเร็จ', `${state.error}${protocolHint}`);
    }
  }

  function bindEvents() {
    dom.btnRetry.addEventListener('click', initCatalog);

    dom.bgSwitcher.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-bg]');
      if (!btn) return;
      setBackground(btn.dataset.bg);
    });

    dom.btnFlip.addEventListener('click', () => setFlipped(!state.flipped));
    dom.btnWalk.addEventListener('click', () => setWalkBounce(!state.walkBounce));
    dom.btnOverlay.addEventListener('click', () => setOverlay(!state.showOverlay));

    dom.btnReset.addEventListener('click', () => {
      if (state.activePresetId) setPreset(state.activePresetId);
    });

    dom.btnShowAll.addEventListener('click', () => {
      state.activeLayerIds = new Set(state.layers.map((l) => l.id));
      syncLayerListUI();
      renderFrame();
      updateToolbarAndTelemetry();
    });

    dom.btnHideAll.addEventListener('click', () => {
      state.activeLayerIds.clear();
      syncLayerListUI();
      renderFrame();
      updateToolbarAndTelemetry();
    });

    dom.compareSwitcher.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-compare]');
      if (!btn) return;
      setCompareMode(btn.dataset.compare);
    });

    dom.compareOpacity.addEventListener('input', (e) => {
      setCompareOpacity(Number(e.target.value) / 100);
    });
  }

  // QA inspection & automation helper
  window.__AVATAR_POC__ = {
    getState() {
      const statuses = {};
      for (const [id, info] of state.layerStatuses.entries()) {
        statuses[id] = { ...info };
      }
      return {
        loaded: state.loaded,
        loading: state.loading,
        error: state.error,
        catalogName: state.catalog?.name || null,
        catalogVersion: state.catalog?.version || null,
        canvasSize: { ...state.canvasSize },
        anchor: { ...state.anchor },
        activePresetId: state.activePresetId,
        activeLayerIds: Array.from(state.activeLayerIds),
        orderedVisibleLayers: getOrderedVisibleLayers().map((l) => ({
          id: l.id,
          zIndex: l.zIndex,
          category: l.category,
          file: l.file,
        })),
        flipped: state.flipped,
        walkBounce: state.walkBounce,
        bounceMetrics: { ...state.bounceMetrics },
        showOverlay: state.showOverlay,
        compareMode: state.compareMode,
        compareOpacity: state.compareOpacity,
        background: state.background,
        layerStatuses: statuses,
        lastParity: state.lastParity ? { ...state.lastParity } : null,
      };
    },
    setPreset,
    setLayerVisible,
    toggleLayer,
    setFlipped,
    setWalkBounce,
    setOverlay,
    setCompareMode,
    setCompareOpacity,
    setBackground,
    compareWithReference,
    renderNow: () => renderFrame(),
    getCanvas: () => dom.canvas,
    reload: initCatalog,
  };

  bindEvents();
  initCatalog();
})();
