(() => {
  'use strict';

  const STORAGE_KEYS = {
    favorites: 'arcadedeck_favorites_v2',
    recent: 'arcadedeck_recent_v2',
    playStats: 'arcadedeck_stats_v2',
    customGames: 'arcadedeck_custom_games_v2',
    prefs: 'arcadedeck_prefs_v2',
  };

  const LEGACY_KEYS = {
    favorites: 'arcadedeck_favorites_v1',
    recent: 'arcadedeck_recent_v1',
    customGames: 'arcadedeck_custom_games_v1',
  };

  const DEFAULT_TITLE = 'WaffleGames — Unblocked Browser Games';

  const SCHEMA_TEMPLATES = {
    standard: {
      games: [
        {
          id: 'example-game',
          title: 'Example Game',
          category: 'Arcade',
          featured: true,
          description: 'Short description shown on the catalog card.',
          controls: 'Arrow Keys or Mouse',
          thumbnail: './covers/example.jpg',
          iframe: {
            src: 'https://example.com/embed/game',
            title: 'Example Game',
            allow: 'fullscreen; autoplay',
            sandbox: 'allow-scripts allow-same-origin allow-forms allow-pointer-lock',
          },
        },
      ],
    },
    simple: {
      games: [
        {
          title: 'Example Game',
          category: 'Arcade',
          iframe: '<iframe src="https://example.com/embed/game" allowfullscreen></iframe>',
        },
      ],
    },
  };

  const state = {
    baseGames: [],
    cloudGames: [],
    favorites: new Set(),
    recent: [],
    playStats: {},
    prefs: {
      theme: 'dark',
      layout: 'grid',
      cloakTitle: DEFAULT_TITLE,
      panicEnabled: false,
      panicKey: '`',
      panicUrl: 'https://docs.google.com',
    },
    activeView: 'catalog',
    activeCategory: 'All',
    sortBy: 'default',
    searchQuery: '',
    schemaFormat: 'standard',
    activeGameId: null,
    theaterMode: false,
    aspectRatio: 'auto',
    loadError: '',
    sessionSeconds: 0,
    sessionTimer: null,
    toastTimer: null,
    firebase: null,
    cloudReady: false,
    cloudError: '',
    authReady: false,
    user: null,
    isAdmin: false,
    authNotice: '',
    isSaving: false,
    unsubscribeGames: null,
    unsubscribeAuth: null,
  };

  const dom = {
    brandLink: document.getElementById('brandLink'),
    navLinks: Array.from(document.querySelectorAll('.nav-link')),
    randomPlayBtn: document.getElementById('randomPlayBtn'),
    catalogView: document.getElementById('catalogView'),
    heroSection: document.getElementById('heroSection'),
    heroMeta: document.getElementById('heroMeta'),
    heroTitle: document.getElementById('heroTitle'),
    heroDesc: document.getElementById('heroDesc'),
    heroControls: document.getElementById('heroControls'),
    heroPlayBtn: document.getElementById('heroPlayBtn'),
    heroMedia: document.getElementById('heroMedia'),
    emptyHeroSection: document.getElementById('emptyHeroSection'),
    emptyHeroAddBtn: document.getElementById('emptyHeroAddBtn'),
    emptyHeroSignInBtn: document.getElementById('emptyHeroSignInBtn'),
    schemaFormatButtons: Array.from(document.querySelectorAll('#schemaFormatGroup .seg-btn')),
    copySchemaBtn: document.getElementById('copySchemaBtn'),
    schemaExampleCode: document.getElementById('schemaExampleCode'),
    catalogHeading: document.getElementById('catalogHeading'),
    catalogCount: document.getElementById('catalogCount'),
    searchInput: document.getElementById('searchInput'),
    sortSelect: document.getElementById('sortSelect'),
    gridLayoutBtn: document.getElementById('gridLayoutBtn'),
    listLayoutBtn: document.getElementById('listLayoutBtn'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    openSettingsBtn: document.getElementById('openSettingsBtn'),
    categoryFilters: document.getElementById('categoryFilters'),
    clearFiltersBtn: document.getElementById('clearFiltersBtn'),
    catalogStatus: document.getElementById('catalogStatus'),
    gamesGrid: document.getElementById('gamesGrid'),
    playerView: document.getElementById('playerView'),
    backToCatalogBtn: document.getElementById('backToCatalogBtn'),
    playerTitle: document.getElementById('playerTitle'),
    playerMeta: document.getElementById('playerMeta'),
    sessionClock: document.getElementById('sessionClock'),
    aspectButtons: Array.from(document.querySelectorAll('#aspectGroup .seg-btn')),
    playerFavoriteBtn: document.getElementById('playerFavoriteBtn'),
    reloadFrameBtn: document.getElementById('reloadFrameBtn'),
    theaterBtn: document.getElementById('theaterBtn'),
    shareGameBtn: document.getElementById('shareGameBtn'),
    fullscreenBtn: document.getElementById('fullscreenBtn'),
    iframeStage: document.getElementById('iframeStage'),
    iframeLoader: document.getElementById('iframeLoader'),
    iframeMount: document.getElementById('iframeMount'),
    playerDesc: document.getElementById('playerDesc'),
    playerControls: document.getElementById('playerControls'),
    playerSource: document.getElementById('playerSource'),
    openExternalLink: document.getElementById('openExternalLink'),
    relatedSection: document.getElementById('relatedSection'),
    relatedGrid: document.getElementById('relatedGrid'),
    manageView: document.getElementById('manageView'),
    importJsonInput: document.getElementById('importJsonInput'),
    triggerImportBtn: document.getElementById('triggerImportBtn'),
    closeManageViewBtn: document.getElementById('closeManageViewBtn'),
    adminGatePanel: document.getElementById('adminGatePanel'),
    adminGateDesc: document.getElementById('adminGateDesc'),
    adminPasswordForm: document.getElementById('adminPasswordForm'),
    adminLoginEmailInput: document.getElementById('adminLoginEmailInput'),
    adminLoginPasswordInput: document.getElementById('adminLoginPasswordInput'),
    adminPasswordSubmitBtn: document.getElementById('adminPasswordSubmitBtn'),
    adminAuthNotice: document.getElementById('adminAuthNotice'),
    adminVerifyActions: document.getElementById('adminVerifyActions'),
    sendVerifyEmailBtn: document.getElementById('sendVerifyEmailBtn'),
    refreshVerifyBtn: document.getElementById('refreshVerifyBtn'),
    adminSignInBtn: document.getElementById('adminSignInBtn'),
    adminGateSignOutBtn: document.getElementById('adminGateSignOutBtn'),
    adminWorkspace: document.getElementById('adminWorkspace'),
    adminEmailDisplay: document.getElementById('adminEmailDisplay'),
    passwordSetupToggleBtn: document.getElementById('passwordSetupToggleBtn'),
    adminSignOutBtn: document.getElementById('adminSignOutBtn'),
    setPasswordForm: document.getElementById('setPasswordForm'),
    passwordSetupHeading: document.getElementById('passwordSetupHeading'),
    closePasswordSetupBtn: document.getElementById('closePasswordSetupBtn'),
    newAdminPasswordInput: document.getElementById('newAdminPasswordInput'),
    confirmAdminPasswordInput: document.getElementById('confirmAdminPasswordInput'),
    passwordSetupFeedback: document.getElementById('passwordSetupFeedback'),
    saveAdminPasswordBtn: document.getElementById('saveAdminPasswordBtn'),
    gameForm: document.getElementById('gameForm'),
    formHeading: document.getElementById('formHeading'),
    cancelEditBtn: document.getElementById('cancelEditBtn'),
    editingGameId: document.getElementById('editingGameId'),
    gameTitleInput: document.getElementById('gameTitleInput'),
    formQuickCatButtons: Array.from(document.querySelectorAll('#formQuickCats .quick-cat-btn')),
    gameCategoryInput: document.getElementById('gameCategoryInput'),
    gameControlsInput: document.getElementById('gameControlsInput'),
    gameUrlInput: document.getElementById('gameUrlInput'),
    gameThumbInput: document.getElementById('gameThumbInput'),
    gameDescInput: document.getElementById('gameDescInput'),
    gameFeaturedInput: document.getElementById('gameFeaturedInput'),
    saveGameBtn: document.getElementById('saveGameBtn'),
    testPreviewBtn: document.getElementById('testPreviewBtn'),
    formFeedback: document.getElementById('formFeedback'),
    embedPreviewWrap: document.getElementById('embedPreviewWrap'),
    closePreviewBtn: document.getElementById('closePreviewBtn'),
    embedPreviewMount: document.getElementById('embedPreviewMount'),
    customGamesListWrap: document.getElementById('customGamesListWrap'),
    customGamesList: document.getElementById('customGamesList'),
    copyJsonBtn: document.getElementById('copyJsonBtn'),
    downloadJsonBtn: document.getElementById('downloadJsonBtn'),
    jsonDropZone: document.getElementById('jsonDropZone'),
    jsonPreviewCode: document.getElementById('jsonPreviewCode'),
    settingsBackdrop: document.getElementById('settingsBackdrop'),
    settingsDrawer: document.getElementById('settingsDrawer'),
    closeSettingsBtn: document.getElementById('closeSettingsBtn'),
    cloakButtons: Array.from(document.querySelectorAll('#cloakPresets button')),
    customCloakInput: document.getElementById('customCloakInput'),
    applyCloakBtn: document.getElementById('applyCloakBtn'),
    panicEnabledInput: document.getElementById('panicEnabledInput'),
    panicKeyInput: document.getElementById('panicKeyInput'),
    panicUrlInput: document.getElementById('panicUrlInput'),
    savePanicBtn: document.getElementById('savePanicBtn'),
    clearHistoryBtn: document.getElementById('clearHistoryBtn'),
    clearFavoritesBtn: document.getElementById('clearFavoritesBtn'),
    toast: document.getElementById('toast'),
  };

  function readStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function readStorageWithLegacy(key, legacyKey, fallback) {
    const current = readStorage(key, null);
    if (current !== null) return current;
    if (legacyKey) {
      const legacy = readStorage(legacyKey, null);
      if (legacy !== null) return legacy;
    }
    return fallback;
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota or sandbox errors
    }
  }

  function safeSetHash(hash) {
    try {
      history.replaceState(null, '', hash);
    } catch {
      try {
        window.location.hash = hash;
      } catch {
        // Ignore opaque-origin history errors
      }
    }
  }

  function showToast(message) {
    if (!dom.toast) return;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    dom.toast.textContent = message;
    dom.toast.classList.remove('hidden');
    state.toastTimer = setTimeout(() => {
      dom.toast.classList.add('hidden');
    }, 2400);
  }

  function isSafeUrl(rawUrl) {
    if (typeof rawUrl !== 'string') return false;
    const trimmed = rawUrl.trim();
    if (!trimmed) return false;
    if (/^(javascript|vbscript|data):/i.test(trimmed)) return false;
    if (trimmed.startsWith('//')) return false;

    if (!/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
      return true;
    }

    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }

  function parseIframeInput(rawInput) {
    const trimmed = String(rawInput || '').trim();
    if (!trimmed) return null;

    if (trimmed.toLowerCase().includes('<iframe')) {
      const parser = new DOMParser();
      const doc = parser.parseFromString(trimmed, 'text/html');
      const iframeEl = doc.querySelector('iframe');
      const src = iframeEl ? iframeEl.getAttribute('src') : '';
      if (!isSafeUrl(src)) return null;
      return {
        src: src.trim(),
        title: iframeEl.getAttribute('title') || '',
        allow: iframeEl.getAttribute('allow') || 'fullscreen; autoplay',
        sandbox: iframeEl.getAttribute('sandbox') || '',
      };
    }

    if (!isSafeUrl(trimmed)) return null;
    return {
      src: trimmed,
      title: '',
      allow: 'fullscreen; autoplay',
      sandbox: '',
    };
  }

  function normalizeGameEntry(entry, isCustom = false) {
    if (!entry || typeof entry !== 'object') return null;

    const title = String(entry.title || entry.name || '').trim();
    let iframeConfig = null;

    if (entry.iframe && typeof entry.iframe === 'object' && typeof entry.iframe.src === 'string') {
      iframeConfig = parseIframeInput(entry.iframe.src);
      if (iframeConfig) {
        iframeConfig.title = entry.iframe.title || iframeConfig.title;
        iframeConfig.allow = entry.iframe.allow || iframeConfig.allow;
        iframeConfig.sandbox = entry.iframe.sandbox || iframeConfig.sandbox;
      }
    } else if (typeof entry.iframe === 'string') {
      iframeConfig = parseIframeInput(entry.iframe);
    } else if (typeof entry.url === 'string') {
      iframeConfig = parseIframeInput(entry.url);
    } else if (typeof entry.src === 'string') {
      iframeConfig = parseIframeInput(entry.src);
    } else if (typeof entry.embed === 'string') {
      iframeConfig = parseIframeInput(entry.embed);
    }

    if (!title || !iframeConfig) return null;

    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const thumbCandidate = entry.thumbnail || entry.image || entry.cover || '';

    return {
      id: String(entry.id || `${slug || 'game'}-${Math.random().toString(36).slice(2, 7)}`),
      title,
      category: String(entry.category || 'Arcade').trim() || 'Arcade',
      featured: Boolean(entry.featured),
      description: String(entry.description || 'Embedded browser game.').trim(),
      controls: String(entry.controls || 'Keyboard or Mouse').trim(),
      thumbnail: isSafeUrl(thumbCandidate) ? String(thumbCandidate).trim() : '',
      custom: Boolean(isCustom),
      iframe: {
        src: iframeConfig.src,
        title: String(iframeConfig.title || `${title} Game`),
        allow: String(iframeConfig.allow || 'fullscreen; autoplay'),
        sandbox: String(
          iframeConfig.sandbox ||
            'allow-scripts allow-same-origin allow-forms allow-pointer-lock'
        ),
      },
    };
  }

  function getAllGames() {
    const byId = new Map();
    state.baseGames.forEach((g) => byId.set(g.id, g));
    state.cloudGames.forEach((g) => byId.set(g.id, g));
    return Array.from(byId.values());
  }

  function getViewScopedGames() {
    const all = getAllGames();
    if (state.activeView === 'favorites') {
      return all.filter((g) => state.favorites.has(g.id));
    }
    if (state.activeView === 'recent') {
      const map = new Map(all.map((g) => [g.id, g]));
      return state.recent.map((id) => map.get(id)).filter(Boolean);
    }
    return all;
  }

  function getCleanExportPayload() {
    const cleanGames = getAllGames().map((game) => ({
      id: game.id,
      title: game.title,
      category: game.category,
      featured: Boolean(game.featured),
      description: game.description,
      controls: game.controls,
      thumbnail: game.thumbnail || '',
      iframe: {
        src: game.iframe.src,
        title: game.iframe.title,
        allow: game.iframe.allow,
        sandbox: game.iframe.sandbox,
      },
    }));
    return { games: cleanGames };
  }

  function getGameById(id) {
    return getAllGames().find((game) => game.id === id) || null;
  }

  function hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash);
  }

  function buildProceduralArtwork(game) {
    const wrap = document.createElement('div');
    wrap.className = 'card-artwork-fallback';

    const palettes = [
      ['#151b26', '#f59e0b', '#334155'],
      ['#141d22', '#10b981', '#283644'],
      ['#1c1720', '#ea580c', '#352b3b'],
      ['#131a26', '#38bdf8', '#293548'],
      ['#1a1b1e', '#eab308', '#2e3138'],
    ];

    const seed = hashString(`${game.title || 'Game'}-${game.category || 'Arcade'}`);
    const [bg, accent, stroke] = palettes[seed % palettes.length];
    const patternType = seed % 3;
    const initials = (game.title || 'W')
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0] || '')
      .join('')
      .toUpperCase();

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 400 300');
    svg.setAttribute('aria-hidden', 'true');

    const rect = document.createElementNS(svgNS, 'rect');
    rect.setAttribute('width', '400');
    rect.setAttribute('height', '300');
    rect.setAttribute('fill', bg);
    svg.appendChild(rect);

    if (patternType === 0) {
      for (let x = 40; x < 400; x += 40) {
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', String(x));
        line.setAttribute('y1', '0');
        line.setAttribute('x2', String(x));
        line.setAttribute('y2', '300');
        line.setAttribute('stroke', stroke);
        line.setAttribute('stroke-width', '1');
        svg.appendChild(line);
      }
      for (let y = 40; y < 300; y += 40) {
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', '0');
        line.setAttribute('y1', String(y));
        line.setAttribute('x2', '400');
        line.setAttribute('y2', String(y));
        line.setAttribute('stroke', stroke);
        line.setAttribute('stroke-width', '1');
        svg.appendChild(line);
      }
    } else if (patternType === 1) {
      [48, 86, 124].forEach((radius) => {
        const ring = document.createElementNS(svgNS, 'circle');
        ring.setAttribute('cx', '200');
        ring.setAttribute('cy', '150');
        ring.setAttribute('r', String(radius));
        ring.setAttribute('fill', 'none');
        ring.setAttribute('stroke', stroke);
        ring.setAttribute('stroke-width', '1.5');
        svg.appendChild(ring);
      });
    } else {
      for (let i = -200; i < 600; i += 36) {
        const diag = document.createElementNS(svgNS, 'line');
        diag.setAttribute('x1', String(i));
        diag.setAttribute('y1', '0');
        diag.setAttribute('x2', String(i + 180));
        diag.setAttribute('y2', '300');
        diag.setAttribute('stroke', stroke);
        diag.setAttribute('stroke-width', '1.25');
        svg.appendChild(diag);
      }
    }

    const frame = document.createElementNS(svgNS, 'rect');
    frame.setAttribute('x', '24');
    frame.setAttribute('y', '24');
    frame.setAttribute('width', '352');
    frame.setAttribute('height', '252');
    frame.setAttribute('rx', '12');
    frame.setAttribute('fill', 'none');
    frame.setAttribute('stroke', stroke);
    frame.setAttribute('stroke-width', '1.5');
    svg.appendChild(frame);

    const badge = document.createElementNS(svgNS, 'rect');
    badge.setAttribute('x', '154');
    badge.setAttribute('y', '104');
    badge.setAttribute('width', '92');
    badge.setAttribute('height', '92');
    badge.setAttribute('rx', '18');
    badge.setAttribute('fill', bg);
    badge.setAttribute('stroke', accent);
    badge.setAttribute('stroke-width', '2.5');
    svg.appendChild(badge);

    const label = document.createElementNS(svgNS, 'text');
    label.setAttribute('x', '200');
    label.setAttribute('y', '161');
    label.setAttribute('text-anchor', 'middle');
    label.setAttribute('fill', accent);
    label.setAttribute('font-family', 'Bricolage Grotesque, system-ui, sans-serif');
    label.setAttribute('font-size', '34');
    label.setAttribute('font-weight', '700');
    label.textContent = initials || 'W';
    svg.appendChild(label);

    wrap.appendChild(svg);
    return wrap;
  }

  function createStarIcon(filled) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '17');
    svg.setAttribute('height', '17');
    svg.setAttribute('fill', filled ? 'currentColor' : 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('aria-hidden', 'true');
    const polygon = document.createElementNS(svgNS, 'polygon');
    polygon.setAttribute(
      'points',
      '12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2'
    );
    svg.appendChild(polygon);
    return svg;
  }

  function formatDuration(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function createGameCard(game) {
    const article = document.createElement('article');
    article.className = 'game-card';

    const mediaBtn = document.createElement('button');
    mediaBtn.type = 'button';
    mediaBtn.className = 'card-media-btn';
    mediaBtn.setAttribute('aria-label', `Play ${game.title}`);
    mediaBtn.addEventListener('click', () => openGame(game.id));

    if (game.thumbnail && isSafeUrl(game.thumbnail)) {
      const img = document.createElement('img');
      img.src = game.thumbnail;
      img.alt = `${game.title} game cover artwork`;
      img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', () => {
        img.remove();
        mediaBtn.insertBefore(buildProceduralArtwork(game), mediaBtn.firstChild);
      });
      mediaBtn.appendChild(img);
    } else {
      mediaBtn.appendChild(buildProceduralArtwork(game));
    }

    const scrim = document.createElement('div');
    scrim.className = 'card-play-scrim';
    const playCue = document.createElement('span');
    playCue.className = 'card-play-cue';
    playCue.textContent = 'Play';
    scrim.appendChild(playCue);
    mediaBtn.appendChild(scrim);

    const body = document.createElement('div');
    body.className = 'card-body';

    const metaRow = document.createElement('div');
    metaRow.className = 'card-meta-row';

    const plays = (state.playStats[game.id] && state.playStats[game.id].plays) || 0;
    const meta = document.createElement('span');
    meta.className = 'card-meta';
    meta.textContent =
      plays > 0
        ? `${game.category} · ${plays} ${plays === 1 ? 'play' : 'plays'}`
        : `${game.category} · Ready to play`;

    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    const isFav = state.favorites.has(game.id);
    favBtn.className = `fav-icon-btn${isFav ? ' is-active' : ''}`;
    favBtn.setAttribute(
      'aria-label',
      isFav ? `Remove ${game.title} from favorites` : `Add ${game.title} to favorites`
    );
    favBtn.setAttribute('aria-pressed', String(isFav));
    favBtn.appendChild(createStarIcon(isFav));
    favBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      toggleFavorite(game.id);
    });

    metaRow.append(meta, favBtn);

    const titleBtn = document.createElement('button');
    titleBtn.type = 'button';
    titleBtn.className = 'card-title-btn';
    titleBtn.textContent = game.title;
    titleBtn.addEventListener('click', () => openGame(game.id));

    const desc = document.createElement('p');
    desc.className = 'card-desc';
    desc.textContent = game.description || '';

    body.append(metaRow, titleBtn, desc);
    article.append(mediaBtn, body);
    return article;
  }

  function renderSchemaExample() {
    const template = SCHEMA_TEMPLATES[state.schemaFormat] || SCHEMA_TEMPLATES.standard;
    dom.schemaExampleCode.textContent = JSON.stringify(template, null, 2);
    dom.schemaFormatButtons.forEach((btn) => {
      const active = btn.dataset.format === state.schemaFormat;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function renderCategoryFilters() {
    const allGames = getAllGames();
    const scopedGames = getViewScopedGames();
    const baseCategories = ['All', 'Arcade', 'Puzzle', 'Strategy', 'Action'];
    const extraCategories = Array.from(
      new Set(allGames.map((g) => g.category).filter((c) => c && !baseCategories.includes(c)))
    ).sort();
    const categories = [...baseCategories, ...extraCategories];

    if (!categories.includes(state.activeCategory)) {
      state.activeCategory = 'All';
    }

    dom.categoryFilters.innerHTML = '';
    categories.forEach((cat) => {
      const count =
        cat === 'All'
          ? scopedGames.length
          : scopedGames.filter((g) => g.category.toLowerCase() === cat.toLowerCase()).length;

      const btn = document.createElement('button');
      btn.type = 'button';
      const isActive = state.activeCategory === cat;
      btn.className = `filter-btn${isActive ? ' is-active' : ''}`;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(isActive));

      const nameSpan = document.createElement('span');
      nameSpan.textContent = cat;
      const countSpan = document.createElement('span');
      countSpan.className = 'filter-count';
      countSpan.textContent = String(count);

      btn.append(nameSpan, countSpan);
      btn.addEventListener('click', () => {
        state.activeCategory = cat;
        renderCatalog();
      });
      dom.categoryFilters.appendChild(btn);
    });

    const hasFilters =
      state.activeCategory !== 'All' || Boolean(state.searchQuery.trim()) || state.sortBy !== 'default';
    dom.clearFiltersBtn.classList.toggle('hidden', !hasFilters);
  }

  function renderHero() {
    const games = getAllGames();
    const isEmptyCatalog = games.length === 0;
    const isDefaultBrowse =
      state.activeView === 'catalog' &&
      state.activeCategory === 'All' &&
      !state.searchQuery.trim();

    dom.emptyHeroSection.classList.toggle('hidden', !(isEmptyCatalog && isDefaultBrowse));

    const featured = games.find((g) => g.featured) || games[0];
    const showFeaturedHero = !isEmptyCatalog && Boolean(featured) && isDefaultBrowse;

    dom.heroSection.classList.toggle('hidden', !showFeaturedHero);
    if (!showFeaturedHero || !featured) return;

    const plays = (state.playStats[featured.id] && state.playStats[featured.id].plays) || 0;
    dom.heroMeta.textContent =
      plays > 0
        ? `Featured · ${featured.category} · ${plays} ${plays === 1 ? 'play' : 'plays'}`
        : `Featured · ${featured.category} · Instant Play`;
    dom.heroTitle.textContent = featured.title;
    dom.heroDesc.textContent = featured.description || '';
    dom.heroControls.textContent = featured.controls || 'Keyboard or Mouse';
    dom.heroMedia.innerHTML = '';

    if (featured.thumbnail && isSafeUrl(featured.thumbnail)) {
      const img = document.createElement('img');
      img.src = featured.thumbnail;
      img.alt = `${featured.title} game artwork`;
      img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', () => {
        img.remove();
        dom.heroMedia.appendChild(buildProceduralArtwork(featured));
      });
      dom.heroMedia.appendChild(img);
    } else {
      dom.heroMedia.appendChild(buildProceduralArtwork(featured));
    }

    dom.heroPlayBtn.onclick = () => openGame(featured.id);
  }

  function getFilteredGames() {
    let list = getViewScopedGames();

    if (state.activeCategory !== 'All') {
      const target = state.activeCategory.toLowerCase();
      list = list.filter((g) => g.category.toLowerCase() === target);
    }

    const q = state.searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q) ||
          g.category.toLowerCase().includes(q) ||
          g.controls.toLowerCase().includes(q)
      );
    }

    const sorted = [...list];
    if (state.sortBy === 'az') {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else if (state.sortBy === 'za') {
      sorted.sort((a, b) => b.title.localeCompare(a.title));
    } else if (state.sortBy === 'most-played') {
      sorted.sort((a, b) => {
        const pa = (state.playStats[a.id] && state.playStats[a.id].plays) || 0;
        const pb = (state.playStats[b.id] && state.playStats[b.id].plays) || 0;
        return pb - pa || a.title.localeCompare(b.title);
      });
    } else if (state.sortBy === 'recent') {
      sorted.sort((a, b) => {
        const ra = state.recent.indexOf(a.id);
        const rb = state.recent.indexOf(b.id);
        if (ra === -1 && rb === -1) return 0;
        if (ra === -1) return 1;
        if (rb === -1) return -1;
        return ra - rb;
      });
    } else if (state.sortBy === 'favorites') {
      sorted.sort((a, b) => Number(state.favorites.has(b.id)) - Number(state.favorites.has(a.id)));
    }

    return sorted;
  }

  function openManageWithCategory(category) {
    setActiveView('manage');
    if (category && category !== 'All') {
      syncFormCategory(category);
    }
    if (state.isAdmin && dom.gameTitleInput) {
      dom.gameTitleInput.focus();
    }
  }

  function renderEmptyState(title, message, buttons = []) {
    dom.catalogStatus.innerHTML = '';

    const heading = document.createElement('h3');
    heading.className = 'empty-title';
    heading.textContent = title;

    const desc = document.createElement('p');
    desc.className = 'empty-desc';
    desc.textContent = message;

    dom.catalogStatus.append(heading, desc);

    if (buttons.length > 0) {
      const actionWrap = document.createElement('div');
      actionWrap.className = 'empty-actions';
      buttons.forEach((cfg) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = cfg.primary ? 'btn btn-primary' : 'btn btn-secondary';
        btn.textContent = cfg.label;
        btn.addEventListener('click', cfg.onClick);
        actionWrap.appendChild(btn);
      });
      dom.catalogStatus.appendChild(actionWrap);
    }

    dom.catalogStatus.classList.remove('hidden');
  }

  function renderCatalog() {
    renderCategoryFilters();
    renderHero();

    const headingMap = {
      catalog: state.activeCategory === 'All' ? 'All Games' : `${state.activeCategory} Games`,
      favorites: state.activeCategory === 'All' ? 'Favorite Games' : `Favorite ${state.activeCategory} Games`,
      recent: state.activeCategory === 'All' ? 'Recently Played' : `Recent ${state.activeCategory} Games`,
    };
    dom.catalogHeading.textContent = headingMap[state.activeView] || 'All Games';

    const allGames = getAllGames();
    const games = getFilteredGames();
    dom.catalogCount.textContent = `${games.length} ${games.length === 1 ? 'title' : 'titles'}`;
    dom.gamesGrid.classList.toggle('is-list', state.prefs.layout === 'list');
    dom.gamesGrid.innerHTML = '';

    if (state.loadError && allGames.length === 0) {
      renderEmptyState('Unable to load catalog', state.loadError, [
        { label: 'Open Admin Panel', primary: true, onClick: () => setActiveView('manage') },
      ]);
      return;
    }

    if (games.length === 0) {
      const isFilteringCategory = state.activeCategory !== 'All';
      const isSearching = Boolean(state.searchQuery.trim());

      if (isSearching) {
        renderEmptyState(
          `No matches for "${state.searchQuery.trim()}"`,
          'Try a different keyword or reset your filters to browse the full catalog.',
          [
            {
              label: 'Clear Search',
              primary: true,
              onClick: () => {
                state.searchQuery = '';
                dom.searchInput.value = '';
                renderCatalog();
              },
            },
          ]
        );
      } else if (isFilteringCategory) {
        const cat = state.activeCategory;
        const buttons = [
          {
            label: 'Show All Categories',
            primary: !state.isAdmin,
            onClick: () => {
              state.activeCategory = 'All';
              renderCatalog();
            },
          },
        ];
        if (state.isAdmin) {
          buttons.unshift({
            label: `Publish ${cat} Game`,
            primary: true,
            onClick: () => openManageWithCategory(cat),
          });
        } else {
          buttons.push({
            label: 'Open Admin Panel',
            primary: false,
            onClick: () => openManageWithCategory(cat),
          });
        }
        renderEmptyState(
          `No ${cat} games yet`,
          state.isAdmin
            ? `Publish a global ${cat} game in the Admin panel or switch back to All categories.`
            : `No games have been published under ${cat} yet. Switch back to All categories or sign in as Admin to add one.`,
          buttons
        );
      } else if (allGames.length === 0) {
        if (state.activeView === 'catalog') {
          dom.catalogStatus.classList.add('hidden');
        } else {
          renderEmptyState(
            'No games published yet',
            'Sign in under Admin to publish iframe games across the whole website.',
            [{ label: 'Open Admin Panel', primary: true, onClick: () => setActiveView('manage') }]
          );
        }
      } else if (state.activeView === 'favorites') {
        renderEmptyState(
          'No favorites yet',
          'Click the star on any game card to pin it to your favorites list.',
          [{ label: 'Browse All Games', primary: true, onClick: () => setActiveView('catalog') }]
        );
      } else if (state.activeView === 'recent') {
        renderEmptyState(
          'No recent sessions',
          'Launch any game from the catalog and it will appear here automatically.',
          [{ label: 'Browse All Games', primary: true, onClick: () => setActiveView('catalog') }]
        );
      }
      return;
    }

    dom.catalogStatus.classList.add('hidden');
    const fragment = document.createDocumentFragment();
    games.forEach((game) => fragment.appendChild(createGameCard(game)));
    dom.gamesGrid.appendChild(fragment);
  }

  function stopSessionClock() {
    if (state.sessionTimer) {
      clearInterval(state.sessionTimer);
      state.sessionTimer = null;
    }
  }

  function startSessionClock() {
    stopSessionClock();
    state.sessionSeconds = 0;
    dom.sessionClock.textContent = '00:00';
    state.sessionTimer = setInterval(() => {
      state.sessionSeconds += 1;
      dom.sessionClock.textContent = formatDuration(state.sessionSeconds);
    }, 1000);
  }

  function mountGameIframe(game) {
    dom.iframeMount.innerHTML = '';

    const src = game.iframe && game.iframe.src ? game.iframe.src : '';
    if (!isSafeUrl(src)) {
      dom.iframeLoader.classList.add('hidden');
      const err = document.createElement('div');
      err.className = 'empty-state';
      err.textContent = 'Invalid iframe URL configured for this game.';
      dom.iframeMount.appendChild(err);
      return;
    }

    dom.iframeLoader.classList.remove('hidden');

    const iframe = document.createElement('iframe');
    iframe.src = src;
    iframe.title = (game.iframe && game.iframe.title) || `${game.title} Game`;
    iframe.setAttribute('allow', (game.iframe && game.iframe.allow) || 'fullscreen; autoplay');
    if (game.iframe && game.iframe.sandbox) {
      iframe.setAttribute('sandbox', game.iframe.sandbox);
    }
    iframe.setAttribute('allowfullscreen', '');
    iframe.loading = 'eager';
    iframe.addEventListener('load', () => {
      dom.iframeLoader.classList.add('hidden');
    });

    setTimeout(() => {
      dom.iframeLoader.classList.add('hidden');
    }, 4500);

    dom.iframeMount.appendChild(iframe);
  }

  function renderRelatedGames(currentId) {
    const others = getAllGames()
      .filter((g) => g.id !== currentId)
      .slice(0, 4);
    dom.relatedGrid.innerHTML = '';

    if (others.length === 0) {
      dom.relatedSection.classList.add('hidden');
      return;
    }

    dom.relatedSection.classList.remove('hidden');
    const fragment = document.createDocumentFragment();
    others.forEach((game) => fragment.appendChild(createGameCard(game)));
    dom.relatedGrid.appendChild(fragment);
  }

  function updatePlayerFavoriteButton(gameId) {
    const isFav = state.favorites.has(gameId);
    dom.playerFavoriteBtn.textContent = isFav ? 'Favorited' : 'Favorite';
    dom.playerFavoriteBtn.classList.toggle('is-favorited', isFav);
    dom.playerFavoriteBtn.setAttribute('aria-pressed', String(isFav));
  }

  function openGame(gameId, updateHash = true) {
    const game = getGameById(gameId);
    if (!game) return;

    state.activeGameId = game.id;
    state.recent = [game.id, ...state.recent.filter((id) => id !== game.id)].slice(0, 16);
    writeStorage(STORAGE_KEYS.recent, state.recent);

    const prevStats = state.playStats[game.id] || { plays: 0, lastPlayed: 0 };
    state.playStats[game.id] = {
      plays: prevStats.plays + 1,
      lastPlayed: Date.now(),
    };
    writeStorage(STORAGE_KEYS.playStats, state.playStats);

    dom.playerTitle.textContent = game.title;
    dom.playerMeta.textContent = `${game.category} · ${state.playStats[game.id].plays} ${
      state.playStats[game.id].plays === 1 ? 'play' : 'plays'
    }`;
    dom.playerDesc.textContent = game.description || 'Embedded browser game.';
    dom.playerControls.textContent = game.controls || 'Keyboard or Mouse';
    dom.playerSource.textContent = game.iframe.src;
    dom.openExternalLink.href = game.iframe.src;
    updatePlayerFavoriteButton(game.id);

    mountGameIframe(game);
    renderRelatedGames(game.id);
    startSessionClock();

    dom.catalogView.classList.add('hidden');
    dom.manageView.classList.add('hidden');
    dom.playerView.classList.remove('hidden');

    dom.navLinks.forEach((btn) => btn.classList.remove('is-active'));

    if (updateHash) {
      safeSetHash(`#play=${encodeURIComponent(game.id)}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setActiveView(view, updateHash = true) {
    state.activeView = view;
    state.activeGameId = null;
    stopSessionClock();
    dom.iframeMount.innerHTML = '';
    closeEmbedPreview();

    dom.navLinks.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.view === view);
    });

    if (view === 'manage') {
      dom.catalogView.classList.add('hidden');
      dom.playerView.classList.add('hidden');
      dom.manageView.classList.remove('hidden');
      renderManageView();
    } else {
      dom.playerView.classList.add('hidden');
      dom.manageView.classList.add('hidden');
      dom.catalogView.classList.remove('hidden');
      renderCatalog();
    }

    if (updateHash) {
      safeSetHash(`#${view}`);
    }
  }

  function toggleFavorite(gameId) {
    if (state.favorites.has(gameId)) {
      state.favorites.delete(gameId);
      showToast('Removed from favorites');
    } else {
      state.favorites.add(gameId);
      showToast('Saved to favorites');
    }
    writeStorage(STORAGE_KEYS.favorites, Array.from(state.favorites));

    if (state.activeGameId) {
      updatePlayerFavoriteButton(state.activeGameId);
      renderRelatedGames(state.activeGameId);
    }
    if (!dom.catalogView.classList.contains('hidden')) {
      renderCatalog();
    }
  }

  function syncFormCategory(category) {
    const value = String(category || '').trim() || 'Arcade';
    dom.gameCategoryInput.value = value;
    dom.formQuickCatButtons.forEach((btn) => {
      const active = btn.dataset.cat.toLowerCase() === value.toLowerCase();
      btn.classList.toggle('is-active', active);
    });
  }

  function resetFormMode() {
    dom.gameForm.reset();
    dom.editingGameId.value = '';
    syncFormCategory('Arcade');
    dom.formHeading.textContent = 'Publish Global Game';
    dom.saveGameBtn.textContent = 'Publish Globally';
    dom.cancelEditBtn.classList.add('hidden');
    closeEmbedPreview();
  }

  function startEditCloudGame(game) {
    dom.editingGameId.value = game.id;
    dom.gameTitleInput.value = game.title;
    syncFormCategory(game.category);
    dom.gameControlsInput.value = game.controls;
    dom.gameUrlInput.value = game.iframe.src;
    dom.gameThumbInput.value = game.thumbnail || '';
    dom.gameDescInput.value = game.description;
    dom.gameFeaturedInput.checked = Boolean(game.featured);
    dom.formHeading.textContent = `Edit "${game.title}"`;
    dom.saveGameBtn.textContent = 'Save Global Changes';
    dom.cancelEditBtn.classList.remove('hidden');
    dom.formFeedback.textContent = '';
    dom.gameTitleInput.focus();
  }

  function closeEmbedPreview() {
    dom.embedPreviewWrap.classList.add('hidden');
    dom.embedPreviewMount.innerHTML = '';
  }

  function formatAuthError(error) {
    const code = error && error.code ? String(error.code) : '';
    const msg = error instanceof Error ? error.message : String(error || '');
    if (code === 'auth/operation-not-allowed') {
      return 'Email/Password sign-in is not enabled in Firebase Console yet. Enable Authentication -> Sign-in method -> Email/Password, or click Continue with Google below.';
    }
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      return 'Incorrect admin password, or no password has been set for this admin email yet. Sign in with Google below and click "Set Admin Password" to configure your password.';
    }
    if (code === 'auth/invalid-email') {
      return 'Enter a valid admin email address.';
    }
    if (code === 'auth/weak-password') {
      return 'Password must be at least 6 characters long.';
    }
    if (code === 'auth/too-many-requests') {
      return 'Too many failed login attempts. Please wait a moment before trying again.';
    }
    if (code === 'auth/requires-recent-login') {
      return 'For security, sign out and sign back in before changing your admin password.';
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return 'Sign-in window was closed before completing login.';
    }
    if (code === 'auth/popup-blocked') {
      return 'Sign-in popup was blocked by your browser. Allow popups for this site and try again.';
    }
    if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
      return 'This domain is not authorized yet. Add your GitHub Pages domain under Firebase Console -> Authentication -> Settings -> Authorized domains.';
    }
    return msg || 'Unable to sign in right now. Please try again.';
  }

  function formatCloudWriteError(error) {
    const msg = error instanceof Error ? error.message : String(error || '');
    if (msg.includes('Quota exceeded')) {
      return 'Daily database quota reached. Quota resets tomorrow at midnight Pacific.';
    }
    if (msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied')) {
      return 'Permission denied. Make sure you are signed in with a verified Admin account.';
    }
    return msg || 'Could not save changes to the global catalog.';
  }

  async function handleAdminPasswordSubmit(event) {
    event.preventDefault();
    if (!state.firebase || !state.cloudReady) {
      state.authNotice =
        state.cloudError ||
        'Cloud database configuration is unavailable. Ensure firebase-applet-config.json is present next to index.html.';
      renderManageView();
      return;
    }

    const email = dom.adminLoginEmailInput.value.trim();
    const password = dom.adminLoginPasswordInput.value;
    dom.adminLoginPasswordInput.value = '';

    if (!email || !password) {
      state.authNotice = 'Enter both your admin email and password.';
      renderManageView();
      return;
    }

    state.authNotice = '';
    dom.adminPasswordSubmitBtn.disabled = true;
    dom.adminPasswordSubmitBtn.textContent = 'Unlocking...';

    try {
      await state.firebase.signInAdminWithPassword(email, password);
    } catch (error) {
      state.authNotice = formatAuthError(error);
      renderManageView();
    } finally {
      dom.adminPasswordSubmitBtn.disabled = false;
      dom.adminPasswordSubmitBtn.textContent = 'Unlock Admin Panel';
    }
  }

  async function handleSendVerificationEmail() {
    if (!state.firebase) return;
    dom.sendVerifyEmailBtn.disabled = true;
    dom.sendVerifyEmailBtn.textContent = 'Sending...';
    try {
      await state.firebase.sendAdminVerificationEmail();
      state.authNotice = 'Verification email sent. Check your inbox, open the link, then click "I Verified — Refresh".';
      renderManageView();
    } catch (error) {
      state.authNotice = formatAuthError(error);
      renderManageView();
    } finally {
      dom.sendVerifyEmailBtn.disabled = false;
      dom.sendVerifyEmailBtn.textContent = 'Send Verification Email';
    }
  }

  async function handleRefreshVerification() {
    if (!state.firebase) return;
    dom.refreshVerifyBtn.disabled = true;
    dom.refreshVerifyBtn.textContent = 'Checking...';
    try {
      const updatedUser = await state.firebase.reloadAdminUser();
      state.user = updatedUser;
      state.isAdmin = updatedUser ? await state.firebase.checkIsAdmin(updatedUser) : false;
      state.authNotice = state.isAdmin
        ? ''
        : 'Email is still not verified yet. Click the link in your verification email, then try again.';
      renderManageView();
    } catch (error) {
      state.authNotice = formatAuthError(error);
      renderManageView();
    } finally {
      dom.refreshVerifyBtn.disabled = false;
      dom.refreshVerifyBtn.textContent = 'I Verified — Refresh';
    }
  }

  async function handleSetPasswordSubmit(event) {
    event.preventDefault();
    if (!state.firebase || !state.isAdmin) return;

    const pwd = dom.newAdminPasswordInput.value;
    const confirmPwd = dom.confirmAdminPasswordInput.value;
    dom.passwordSetupFeedback.classList.remove('is-error');

    if (pwd.length < 6) {
      dom.passwordSetupFeedback.textContent = 'Password must be at least 6 characters.';
      dom.passwordSetupFeedback.classList.add('is-error');
      return;
    }

    if (pwd !== confirmPwd) {
      dom.passwordSetupFeedback.textContent = 'Passwords do not match.';
      dom.passwordSetupFeedback.classList.add('is-error');
      return;
    }

    dom.saveAdminPasswordBtn.disabled = true;
    dom.saveAdminPasswordBtn.textContent = 'Saving...';

    try {
      const result = await state.firebase.setAdminPassword(pwd);
      dom.newAdminPasswordInput.value = '';
      dom.confirmAdminPasswordInput.value = '';
      dom.passwordSetupFeedback.textContent =
        result === 'updated'
          ? 'Admin password updated securely. You can now sign in with this password anywhere.'
          : 'Admin password saved securely. You can now unlock the Admin panel with this password anywhere.';
      showToast('Admin password saved');
      renderManageView();
    } catch (error) {
      dom.passwordSetupFeedback.textContent = formatAuthError(error);
      dom.passwordSetupFeedback.classList.add('is-error');
    } finally {
      dom.saveAdminPasswordBtn.disabled = false;
      dom.saveAdminPasswordBtn.textContent = 'Save Admin Password';
    }
  }

  async function handleAdminSignIn() {
    if (!state.firebase || !state.cloudReady) {
      state.authNotice =
        state.cloudError ||
        'Cloud database configuration is unavailable. Ensure firebase-applet-config.json is present next to index.html.';
      renderManageView();
      return;
    }

    state.authNotice = '';
    dom.adminSignInBtn.disabled = true;
    dom.adminSignInBtn.textContent = 'Signing in...';
    try {
      await state.firebase.signInAdmin();
    } catch (error) {
      state.authNotice = formatAuthError(error);
      renderManageView();
    } finally {
      dom.adminSignInBtn.disabled = false;
      dom.adminSignInBtn.textContent = 'Continue with Google';
    }
  }

  async function handleAdminSignOut() {
    if (!state.firebase) return;
    try {
      await state.firebase.signOutAdmin();
      state.authNotice = '';
      dom.setPasswordForm.classList.add('hidden');
      dom.passwordSetupFeedback.textContent = '';
      resetFormMode();
      showToast('Signed out of Admin');
    } catch {
      showToast('Could not sign out');
    }
  }

  function renderManageView() {
    const canAdmin = Boolean(state.cloudReady && state.isAdmin && state.user);
    dom.adminGatePanel.classList.toggle('hidden', canAdmin);
    dom.adminWorkspace.classList.toggle('hidden', !canAdmin);
    dom.triggerImportBtn.classList.toggle('hidden', !canAdmin);

    if (!canAdmin) {
      const signedInUser = Boolean(state.user && state.authReady);
      const needsEmailVerify = Boolean(signedInUser && !state.user.emailVerified);
      const signedInNonAdmin = Boolean(signedInUser && !state.isAdmin);

      dom.adminGateSignOutBtn.classList.toggle('hidden', !signedInNonAdmin);
      dom.adminVerifyActions.classList.toggle('hidden', !needsEmailVerify);
      dom.adminSignInBtn.textContent = signedInNonAdmin ? 'Switch Google Account' : 'Continue with Google';

      let notice = state.authNotice;
      if (!notice && !state.cloudReady && state.cloudError) {
        notice = state.cloudError;
      } else if (!notice && needsEmailVerify) {
        notice = `Signed in as ${state.user.email || 'admin'}, but this email needs one-time verification before publishing globally. Click "Send Verification Email" below or continue with Google.`;
      } else if (!notice && signedInNonAdmin) {
        const email = state.user.email || 'This account';
        notice = `${email} is not authorized as a WaffleGames Admin. Sign in with the authorized Admin email and password or Google account.`;
      }

      if (notice) {
        dom.adminAuthNotice.textContent = notice;
        dom.adminAuthNotice.classList.remove('hidden');
      } else {
        dom.adminAuthNotice.textContent = '';
        dom.adminAuthNotice.classList.add('hidden');
      }
      return;
    }

    dom.adminEmailDisplay.textContent = state.user.email || 'Admin';
    const hasPwd = state.firebase && state.firebase.hasPasswordProvider(state.user);
    dom.passwordSetupToggleBtn.textContent = hasPwd ? 'Change Admin Password' : 'Set Admin Password';
    dom.passwordSetupHeading.textContent = hasPwd ? 'Change Admin Password' : 'Set Admin Password';
    dom.jsonPreviewCode.textContent = JSON.stringify(getCleanExportPayload(), null, 2);
    dom.customGamesList.innerHTML = '';

    if (state.cloudGames.length === 0) {
      dom.customGamesListWrap.classList.add('hidden');
      return;
    }

    dom.customGamesListWrap.classList.remove('hidden');
    state.cloudGames.forEach((game) => {
      const li = document.createElement('li');
      li.className = 'custom-list-item';

      const label = document.createElement('span');
      label.textContent = `${game.title} · ${game.category}${game.featured ? ' · Featured' : ''}`;

      const actions = document.createElement('div');
      actions.className = 'custom-item-actions';

      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'custom-action-btn';
      playBtn.textContent = 'Play';
      playBtn.addEventListener('click', () => openGame(game.id));

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'custom-action-btn';
      editBtn.textContent = 'Edit';
      editBtn.addEventListener('click', () => startEditCloudGame(game));

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'custom-action-btn is-danger';
      removeBtn.textContent = 'Delete';
      removeBtn.addEventListener('click', async () => {
        if (state.isSaving || !state.firebase) return;
        removeBtn.disabled = true;
        removeBtn.textContent = 'Deleting...';
        try {
          await state.firebase.deleteGlobalGame(game.id);
          if (dom.editingGameId.value === game.id) resetFormMode();
          showToast(`Deleted "${game.title}" globally`);
        } catch (error) {
          dom.formFeedback.textContent = formatCloudWriteError(error);
          dom.formFeedback.classList.add('is-error');
          removeBtn.disabled = false;
          removeBtn.textContent = 'Delete';
        }
      });

      actions.append(playBtn, editBtn, removeBtn);
      li.append(label, actions);
      dom.customGamesList.appendChild(li);
    });
  }

  async function handleGameFormSubmit(event) {
    event.preventDefault();
    if (state.isSaving) return;

    dom.formFeedback.classList.remove('is-error');

    if (!state.isAdmin || !state.firebase) {
      dom.formFeedback.textContent = 'Admin sign-in is required to publish global games.';
      dom.formFeedback.classList.add('is-error');
      return;
    }

    const title = dom.gameTitleInput.value.trim().slice(0, 80);
    const category = (dom.gameCategoryInput.value.trim() || 'Arcade').slice(0, 30);
    const controls = (dom.gameControlsInput.value.trim() || 'Keyboard or Mouse').slice(0, 100);
    const rawIframe = dom.gameUrlInput.value.trim();
    const rawThumb = dom.gameThumbInput.value.trim();
    const description = (dom.gameDescInput.value.trim() || 'Unblocked game loaded via iframe.').slice(0, 300);
    const featured = dom.gameFeaturedInput.checked;
    const editingId = dom.editingGameId.value.trim();

    if (!title) {
      dom.formFeedback.textContent = 'Please enter a game title.';
      dom.formFeedback.classList.add('is-error');
      return;
    }

    const parsedIframe = parseIframeInput(rawIframe);
    if (!parsedIframe) {
      dom.formFeedback.textContent = 'Enter a valid https:// URL, relative path, or <iframe> embed tag.';
      dom.formFeedback.classList.add('is-error');
      return;
    }

    if (rawThumb && !isSafeUrl(rawThumb)) {
      dom.formFeedback.textContent = 'Cover image must be a valid https:// URL or relative path.';
      dom.formFeedback.classList.add('is-error');
      return;
    }

    state.isSaving = true;
    dom.saveGameBtn.disabled = true;
    dom.saveGameBtn.textContent = editingId ? 'Saving...' : 'Publishing...';

    try {
      const savedId = await state.firebase.saveGlobalGame(
        {
          title,
          category,
          controls,
          description,
          featured,
          thumbnail: rawThumb,
          iframeSrc: parsedIframe.src,
          iframeTitle: parsedIframe.title || `${title} Game`,
          iframeAllow: parsedIframe.allow || 'fullscreen; autoplay',
          iframeSandbox:
            parsedIframe.sandbox ||
            'allow-scripts allow-same-origin allow-forms allow-pointer-lock',
        },
        editingId
      );

      if (featured) {
        await state.firebase.clearOtherFeaturedGames(savedId, state.cloudGames);
      }

      resetFormMode();
      dom.formFeedback.textContent = editingId
        ? `Updated "${title}" across the site.`
        : `Published "${title}" across WaffleGames for all visitors.`;
      showToast(editingId ? `Updated "${title}" globally` : `Published "${title}" globally`);
    } catch (error) {
      dom.formFeedback.textContent = formatCloudWriteError(error);
      dom.formFeedback.classList.add('is-error');
    } finally {
      state.isSaving = false;
      dom.saveGameBtn.disabled = false;
      dom.saveGameBtn.textContent = dom.editingGameId.value ? 'Save Global Changes' : 'Publish Globally';
    }
  }

  function handleTestPreview() {
    const parsed = parseIframeInput(dom.gameUrlInput.value);
    dom.formFeedback.classList.remove('is-error');

    if (!parsed) {
      dom.formFeedback.textContent = 'Enter a valid iframe URL or embed code first to test preview.';
      dom.formFeedback.classList.add('is-error');
      return;
    }

    dom.formFeedback.textContent = '';
    dom.embedPreviewMount.innerHTML = '';
    const iframe = document.createElement('iframe');
    iframe.src = parsed.src;
    iframe.title = parsed.title || 'Game Preview';
    iframe.setAttribute('allow', parsed.allow || 'fullscreen; autoplay');
    iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-pointer-lock');
    dom.embedPreviewMount.appendChild(iframe);
    dom.embedPreviewWrap.classList.remove('hidden');
  }

  async function importGamesFromJsonText(jsonText) {
    if (!state.isAdmin || !state.firebase) {
      showToast('Sign in as Admin to import games globally');
      return;
    }

    try {
      const parsed = JSON.parse(String(jsonText || ''));
      const rawList = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed && parsed.games)
          ? parsed.games
          : null;
      if (!rawList) throw new Error('Expected a JSON object with a "games" array.');

      const validGames = rawList
        .slice(0, 50)
        .map((item) => normalizeGameEntry(item, false))
        .filter(Boolean);
      if (validGames.length === 0) {
        showToast('No valid iframe game entries found in file');
        return;
      }

      const existingIds = new Set(state.cloudGames.map((g) => g.id));
      let addedCount = 0;

      for (const game of validGames) {
        const candidateId = state.firebase.sanitizeDocumentId(game.id);
        if (existingIds.has(candidateId)) continue;
        await state.firebase.saveGlobalGame({
          id: candidateId,
          title: game.title,
          category: game.category,
          description: game.description,
          controls: game.controls,
          thumbnail: game.thumbnail,
          featured: game.featured,
          iframeSrc: game.iframe.src,
          iframeTitle: game.iframe.title,
          iframeAllow: game.iframe.allow,
          iframeSandbox: game.iframe.sandbox,
        });
        existingIds.add(candidateId);
        addedCount += 1;
      }

      showToast(
        addedCount > 0
          ? `Published ${addedCount} ${addedCount === 1 ? 'game' : 'games'} globally`
          : 'All games in file are already published'
      );
    } catch (error) {
      showToast(formatCloudWriteError(error));
    }
  }

  function handleImportJsonFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      importGamesFromJsonText(reader.result);
    };
    reader.readAsText(file);
  }

  function applyTheme(theme) {
    const normalized = theme === 'light' ? 'light' : 'dark';
    state.prefs.theme = normalized;
    document.documentElement.setAttribute('data-theme', normalized);
    dom.themeToggleBtn.textContent = normalized === 'dark' ? 'Light Mode' : 'Dark Mode';
    writeStorage(STORAGE_KEYS.prefs, state.prefs);
  }

  function applyLayout(layout) {
    const normalized = layout === 'list' ? 'list' : 'grid';
    state.prefs.layout = normalized;
    dom.gridLayoutBtn.classList.toggle('is-active', normalized === 'grid');
    dom.gridLayoutBtn.setAttribute('aria-pressed', String(normalized === 'grid'));
    dom.listLayoutBtn.classList.toggle('is-active', normalized === 'list');
    dom.listLayoutBtn.setAttribute('aria-pressed', String(normalized === 'list'));
    dom.gamesGrid.classList.toggle('is-list', normalized === 'list');
    writeStorage(STORAGE_KEYS.prefs, state.prefs);
  }

  function applyTabCloak(titleText) {
    const raw = String(titleText || '').trim();
    const finalTitle = !raw || raw === 'ArcadeDeck — Unblocked Browser Games' ? DEFAULT_TITLE : raw;
    state.prefs.cloakTitle = finalTitle;
    document.title = finalTitle;
    dom.customCloakInput.value = finalTitle === DEFAULT_TITLE ? '' : finalTitle;
    writeStorage(STORAGE_KEYS.prefs, state.prefs);
  }

  function openSettingsDrawer() {
    dom.panicEnabledInput.checked = Boolean(state.prefs.panicEnabled);
    dom.panicKeyInput.value = state.prefs.panicKey || '`';
    dom.panicUrlInput.value = state.prefs.panicUrl || 'https://docs.google.com';
    dom.customCloakInput.value = state.prefs.cloakTitle === DEFAULT_TITLE ? '' : state.prefs.cloakTitle;
    dom.settingsBackdrop.classList.remove('hidden');
    dom.settingsDrawer.classList.remove('hidden');
    dom.closeSettingsBtn.focus();
  }

  function closeSettingsDrawer() {
    dom.settingsBackdrop.classList.add('hidden');
    dom.settingsDrawer.classList.add('hidden');
  }

  function applyRouteFromHash() {
    const hash = window.location.hash || '';
    if (hash.startsWith('#play=')) {
      const id = decodeURIComponent(hash.slice(6));
      if (getGameById(id)) {
        openGame(id, false);
        return;
      }
    }
    const rawView = hash.replace('#', '');
    const view = rawView === 'admin' ? 'manage' : rawView;
    if (['catalog', 'favorites', 'recent', 'manage'].includes(view)) {
      setActiveView(view, false);
    } else {
      setActiveView('catalog', false);
    }
  }

  function bindEvents() {
    dom.brandLink.addEventListener('click', (e) => {
      e.preventDefault();
      state.activeCategory = 'All';
      setActiveView('catalog');
    });

    dom.navLinks.forEach((btn) => {
      btn.addEventListener('click', () => {
        setActiveView(btn.dataset.view || 'catalog');
      });
    });

    dom.emptyHeroAddBtn.addEventListener('click', () => setActiveView('manage'));
    dom.emptyHeroSignInBtn.addEventListener('click', () => {
      setActiveView('manage');
      if (!state.isAdmin && dom.adminLoginPasswordInput) {
        dom.adminLoginPasswordInput.focus();
      }
    });

    dom.adminPasswordForm.addEventListener('submit', handleAdminPasswordSubmit);
    dom.sendVerifyEmailBtn.addEventListener('click', handleSendVerificationEmail);
    dom.refreshVerifyBtn.addEventListener('click', handleRefreshVerification);
    dom.adminSignInBtn.addEventListener('click', handleAdminSignIn);
    dom.adminSignOutBtn.addEventListener('click', handleAdminSignOut);
    dom.adminGateSignOutBtn.addEventListener('click', handleAdminSignOut);

    dom.passwordSetupToggleBtn.addEventListener('click', () => {
      dom.setPasswordForm.classList.toggle('hidden');
      dom.passwordSetupFeedback.textContent = '';
      if (!dom.setPasswordForm.classList.contains('hidden')) {
        dom.newAdminPasswordInput.focus();
      }
    });
    dom.closePasswordSetupBtn.addEventListener('click', () => {
      dom.setPasswordForm.classList.add('hidden');
      dom.passwordSetupFeedback.textContent = '';
      dom.setPasswordForm.reset();
    });
    dom.setPasswordForm.addEventListener('submit', handleSetPasswordSubmit);

    dom.schemaFormatButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.schemaFormat = btn.dataset.format || 'standard';
        renderSchemaExample();
      });
    });

    dom.copySchemaBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(dom.schemaExampleCode.textContent || '');
        showToast('Copied games.json template');
      } catch {
        showToast('Clipboard permission unavailable');
      }
    });

    dom.randomPlayBtn.addEventListener('click', () => {
      const games = getAllGames();
      if (!games.length) {
        setActiveView('manage');
        showToast('Add a game first to use Play Random');
        return;
      }
      const pool = games.length > 1 ? games.filter((g) => g.id !== state.activeGameId) : games;
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      openGame(chosen.id);
    });

    dom.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderCatalog();
    });

    dom.sortSelect.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderCatalog();
    });

    dom.clearFiltersBtn.addEventListener('click', () => {
      state.activeCategory = 'All';
      state.searchQuery = '';
      state.sortBy = 'default';
      dom.searchInput.value = '';
      dom.sortSelect.value = 'default';
      renderCatalog();
    });

    dom.gridLayoutBtn.addEventListener('click', () => applyLayout('grid'));
    dom.listLayoutBtn.addEventListener('click', () => applyLayout('list'));

    dom.themeToggleBtn.addEventListener('click', () => {
      applyTheme(state.prefs.theme === 'dark' ? 'light' : 'dark');
    });

    dom.openSettingsBtn.addEventListener('click', openSettingsDrawer);
    dom.closeSettingsBtn.addEventListener('click', closeSettingsDrawer);
    dom.settingsBackdrop.addEventListener('click', closeSettingsDrawer);

    dom.cloakButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        applyTabCloak(btn.dataset.cloak || DEFAULT_TITLE);
        showToast(`Tab title set to "${document.title}"`);
      });
    });

    dom.applyCloakBtn.addEventListener('click', () => {
      applyTabCloak(dom.customCloakInput.value || DEFAULT_TITLE);
      showToast(`Tab title set to "${document.title}"`);
    });

    dom.savePanicBtn.addEventListener('click', () => {
      const url = dom.panicUrlInput.value.trim() || 'https://docs.google.com';
      if (!isSafeUrl(url)) {
        showToast('Enter a valid https:// redirect URL');
        return;
      }
      state.prefs.panicEnabled = dom.panicEnabledInput.checked;
      state.prefs.panicKey = dom.panicKeyInput.value;
      state.prefs.panicUrl = url;
      writeStorage(STORAGE_KEYS.prefs, state.prefs);
      showToast(
        state.prefs.panicEnabled
          ? `Quick escape armed on "${state.prefs.panicKey}"`
          : 'Quick escape disabled'
      );
    });

    dom.clearHistoryBtn.addEventListener('click', () => {
      state.recent = [];
      state.playStats = {};
      writeStorage(STORAGE_KEYS.recent, []);
      writeStorage(STORAGE_KEYS.playStats, {});
      if (!dom.catalogView.classList.contains('hidden')) renderCatalog();
      showToast('Cleared play history');
    });

    dom.clearFavoritesBtn.addEventListener('click', () => {
      state.favorites.clear();
      writeStorage(STORAGE_KEYS.favorites, []);
      if (!dom.catalogView.classList.contains('hidden')) renderCatalog();
      showToast('Cleared favorites');
    });

    dom.backToCatalogBtn.addEventListener('click', () => setActiveView('catalog'));

    dom.aspectButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const ratio = btn.dataset.aspect || 'auto';
        state.aspectRatio = ratio;
        dom.iframeStage.setAttribute('data-aspect', ratio);
        dom.aspectButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
      });
    });

    dom.playerFavoriteBtn.addEventListener('click', () => {
      if (state.activeGameId) toggleFavorite(state.activeGameId);
    });

    dom.reloadFrameBtn.addEventListener('click', () => {
      if (!state.activeGameId) return;
      const game = getGameById(state.activeGameId);
      if (game) {
        mountGameIframe(game);
        showToast('Reloaded game frame');
      }
    });

    dom.theaterBtn.addEventListener('click', () => {
      state.theaterMode = !state.theaterMode;
      dom.iframeStage.classList.toggle('is-theater', state.theaterMode);
      dom.theaterBtn.classList.toggle('is-active', state.theaterMode);
      dom.theaterBtn.textContent = state.theaterMode ? 'Standard' : 'Theater';
    });

    dom.shareGameBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        showToast('Copied direct game link');
      } catch {
        showToast('Could not copy link');
      }
    });

    dom.fullscreenBtn.addEventListener('click', () => {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else if (dom.iframeStage.requestFullscreen) {
        dom.iframeStage.requestFullscreen().catch(() => {});
      }
    });

    dom.triggerImportBtn.addEventListener('click', () => dom.importJsonInput.click());
    dom.importJsonInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      handleImportJsonFile(file);
    });
    dom.closeManageViewBtn.addEventListener('click', () => setActiveView('catalog'));

    dom.formQuickCatButtons.forEach((btn) => {
      btn.addEventListener('click', () => syncFormCategory(btn.dataset.cat || 'Arcade'));
    });

    dom.gameCategoryInput.addEventListener('input', () => {
      const val = dom.gameCategoryInput.value.trim().toLowerCase();
      dom.formQuickCatButtons.forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.cat.toLowerCase() === val);
      });
    });

    dom.jsonDropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dom.jsonDropZone.classList.add('is-dragover');
    });
    dom.jsonDropZone.addEventListener('dragleave', () => {
      dom.jsonDropZone.classList.remove('is-dragover');
    });
    dom.jsonDropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dom.jsonDropZone.classList.remove('is-dragover');
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      handleImportJsonFile(file);
    });

    dom.gameForm.addEventListener('submit', handleGameFormSubmit);
    dom.cancelEditBtn.addEventListener('click', resetFormMode);
    dom.testPreviewBtn.addEventListener('click', handleTestPreview);
    dom.closePreviewBtn.addEventListener('click', closeEmbedPreview);

    dom.copyJsonBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(dom.jsonPreviewCode.textContent || '');
        showToast('Copied games.json to clipboard');
      } catch {
        showToast('Clipboard copy failed');
      }
    });

    dom.downloadJsonBtn.addEventListener('click', () => {
      const content = dom.jsonPreviewCode.textContent || '{"games":[]}';
      const blob = new Blob([content], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'games.json';
      link.click();
      URL.revokeObjectURL(url);
      showToast('Downloaded games.json');
    });

    window.addEventListener('hashchange', applyRouteFromHash);

    window.addEventListener('keydown', (e) => {
      const tag = document.activeElement ? document.activeElement.tagName : '';
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (state.prefs.panicEnabled && !typing && e.key === state.prefs.panicKey) {
        if (isSafeUrl(state.prefs.panicUrl)) {
          window.location.href = state.prefs.panicUrl;
        }
        return;
      }

      if (e.key === '/' && !typing && !dom.catalogView.classList.contains('hidden')) {
        e.preventDefault();
        dom.searchInput.focus();
        return;
      }

      if (e.key === 'Escape') {
        if (!dom.settingsDrawer.classList.contains('hidden')) {
          closeSettingsDrawer();
        } else if (state.theaterMode) {
          state.theaterMode = false;
          dom.iframeStage.classList.remove('is-theater');
          dom.theaterBtn.classList.remove('is-active');
          dom.theaterBtn.textContent = 'Theater';
        } else if (document.activeElement === dom.searchInput && dom.searchInput.value) {
          state.searchQuery = '';
          dom.searchInput.value = '';
          renderCatalog();
        }
      }
    });
  }

  async function initCloudSync() {
    try {
      const fb = await import('./firebase-client.js');
      state.firebase = fb;
      const status = await fb.initFirebase();
      state.cloudReady = status.ready;
      state.cloudError = status.error || '';

      if (!status.ready) {
        state.authReady = true;
        if (state.activeView === 'manage') renderManageView();
        return;
      }

      state.unsubscribeAuth = fb.subscribeAuth(async (user) => {
        state.user = user;
        state.authNotice = '';
        if (user) {
          try {
            state.isAdmin = await fb.checkIsAdmin(user);
          } catch {
            state.isAdmin = false;
          }
        } else {
          state.isAdmin = false;
        }
        state.authReady = true;
        if (state.activeView === 'manage') {
          renderManageView();
        } else if (!dom.catalogView.classList.contains('hidden')) {
          renderCatalog();
        }
      });

      state.unsubscribeGames = fb.subscribePublishedGames(
        (cloudList) => {
          state.cloudGames = cloudList;
          state.loadError = '';
          if (state.activeView === 'manage') {
            renderManageView();
          } else if (state.activeGameId) {
            renderRelatedGames(state.activeGameId);
          } else {
            renderCatalog();
          }
          if (window.location.hash.startsWith('#play=') && !state.activeGameId) {
            applyRouteFromHash();
          }
        },
        () => {
          if (state.baseGames.length === 0 && state.cloudGames.length === 0) {
            state.loadError = 'Unable to sync global games from the cloud right now.';
            if (!dom.catalogView.classList.contains('hidden')) {
              renderCatalog();
            }
          }
        }
      );
    } catch {
      state.cloudReady = false;
      state.authReady = true;
      state.cloudError =
        'Cloud module could not load. Serve WaffleGames over HTTPS (such as GitHub Pages) to use global Admin publishing.';
      if (state.activeView === 'manage') renderManageView();
    }
  }

  async function init() {
    const savedFavs = readStorageWithLegacy(STORAGE_KEYS.favorites, LEGACY_KEYS.favorites, []);
    const savedRecent = readStorageWithLegacy(STORAGE_KEYS.recent, LEGACY_KEYS.recent, []);
    const savedStats = readStorage(STORAGE_KEYS.playStats, {});
    const savedPrefs = readStorage(STORAGE_KEYS.prefs, {});

    state.favorites = new Set(Array.isArray(savedFavs) ? savedFavs : []);
    state.recent = Array.isArray(savedRecent) ? savedRecent : [];
    state.playStats = savedStats && typeof savedStats === 'object' ? savedStats : {};
    state.prefs = {
      ...state.prefs,
      ...(savedPrefs && typeof savedPrefs === 'object' ? savedPrefs : {}),
    };

    renderSchemaExample();
    applyTheme(state.prefs.theme);
    applyLayout(state.prefs.layout);
    applyTabCloak(state.prefs.cloakTitle);
    bindEvents();

    try {
      const res = await fetch('./games.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data && data.games)
          ? data.games
          : [];
      state.baseGames = list.map((g) => normalizeGameEntry(g, false)).filter(Boolean);
      state.loadError = '';
    } catch {
      state.baseGames = [];
    }

    applyRouteFromHash();
    initCloudSync();
  }

  window.addEventListener('beforeunload', () => {
    if (typeof state.unsubscribeGames === 'function') state.unsubscribeGames();
    if (typeof state.unsubscribeAuth === 'function') state.unsubscribeAuth();
  });

  init();
})();
