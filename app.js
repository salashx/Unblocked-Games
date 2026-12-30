const STORAGE_KEYS = {
  favorites: 'arcadedeck_favorites_v1',
  recent: 'arcadedeck_recent_v1',
  customGames: 'arcadedeck_custom_games_v1',
};

const state = {
  baseGames: [],
  customGames: [],
  favorites: new Set(),
  recent: [],
  activeView: 'catalog',
  activeCategory: 'All',
  searchQuery: '',
  activeGameId: null,
  theaterMode: false,
  loadError: '',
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
  catalogHeading: document.getElementById('catalogHeading'),
  catalogCount: document.getElementById('catalogCount'),
  searchInput: document.getElementById('searchInput'),
  filterButtons: Array.from(document.querySelectorAll('.filter-btn')),
  catalogStatus: document.getElementById('catalogStatus'),
  emptyAddBtn: document.getElementById('emptyAddBtn'),
  gamesGrid: document.getElementById('gamesGrid'),
  playerView: document.getElementById('playerView'),
  backToCatalogBtn: document.getElementById('backToCatalogBtn'),
  playerTitle: document.getElementById('playerTitle'),
  playerMeta: document.getElementById('playerMeta'),
  playerFavoriteBtn: document.getElementById('playerFavoriteBtn'),
  reloadFrameBtn: document.getElementById('reloadFrameBtn'),
  theaterBtn: document.getElementById('theaterBtn'),
  fullscreenBtn: document.getElementById('fullscreenBtn'),
  iframeStage: document.getElementById('iframeStage'),
  iframeMount: document.getElementById('iframeMount'),
  playerDesc: document.getElementById('playerDesc'),
  playerControls: document.getElementById('playerControls'),
  playerSource: document.getElementById('playerSource'),
  relatedSection: document.getElementById('relatedSection'),
  relatedGrid: document.getElementById('relatedGrid'),
  addGameView: document.getElementById('addGameView'),
  closeAddViewBtn: document.getElementById('closeAddViewBtn'),
  addGameForm: document.getElementById('addGameForm'),
  formFeedback: document.getElementById('formFeedback'),
  resetCustomBtn: document.getElementById('resetCustomBtn'),
  customGamesListWrap: document.getElementById('customGamesListWrap'),
  customGamesList: document.getElementById('customGamesList'),
  copyJsonBtn: document.getElementById('copyJsonBtn'),
  downloadJsonBtn: document.getElementById('downloadJsonBtn'),
  jsonPreviewCode: document.getElementById('jsonPreviewCode'),
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function isSafeUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if ((trimmed.startsWith('./') || trimmed.startsWith('/')) && !trimmed.startsWith('//')) {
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
    };
  }

  if (!isSafeUrl(trimmed)) return null;
  return {
    src: trimmed,
    title: '',
    allow: 'fullscreen; autoplay',
  };
}

function getAllGames() {
  return [...state.baseGames, ...state.customGames];
}

function getGameById(id) {
  return getAllGames().find((game) => game.id === id) || null;
}

function buildFallbackArtwork() {
  const wrap = document.createElement('div');
  wrap.className = 'card-artwork-fallback';

  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 400 300');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `
    <rect width="400" height="300" fill="#141923"/>
    <rect x="32" y="32" width="336" height="236" rx="14" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="2"/>
    <circle cx="200" cy="150" r="54" fill="none" stroke="#f59e0b" stroke-width="3" opacity="0.8"/>
    <polygon points="188,126 226,150 188,174" fill="#f59e0b"/>
  `;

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
      mediaBtn.appendChild(buildFallbackArtwork());
    });
    mediaBtn.appendChild(img);
  } else {
    mediaBtn.appendChild(buildFallbackArtwork());
  }

  const body = document.createElement('div');
  body.className = 'card-body';

  const metaRow = document.createElement('div');
  metaRow.className = 'card-meta-row';

  const meta = document.createElement('span');
  meta.className = 'card-meta';
  meta.textContent = `${game.category || 'Arcade'} · ${game.custom ? 'Custom Embed' : 'Iframe Game'}`;

  const favBtn = document.createElement('button');
  favBtn.type = 'button';
  const isFav = state.favorites.has(game.id);
  favBtn.className = `fav-icon-btn${isFav ? ' is-active' : ''}`;
  favBtn.setAttribute('aria-label', isFav ? `Remove ${game.title} from favorites` : `Add ${game.title} to favorites`);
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

function renderHero() {
  const games = getAllGames();
  const featured = games.find((g) => g.featured) || games[0];
  const showHero =
    Boolean(featured) &&
    state.activeView === 'catalog' &&
    state.activeCategory === 'All' &&
    !state.searchQuery.trim();

  dom.heroSection.classList.toggle('hidden', !showHero);
  if (!showHero || !featured) return;

  dom.heroMeta.textContent = `Featured · ${featured.category || 'Arcade'} · Instant Play`;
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
      dom.heroMedia.appendChild(buildFallbackArtwork());
    });
    dom.heroMedia.appendChild(img);
  } else {
    dom.heroMedia.appendChild(buildFallbackArtwork());
  }

  dom.heroPlayBtn.onclick = () => openGame(featured.id);
}

function getFilteredGames() {
  let list = getAllGames();

  if (state.activeView === 'favorites') {
    list = list.filter((g) => state.favorites.has(g.id));
  } else if (state.activeView === 'recent') {
    const map = new Map(list.map((g) => [g.id, g]));
    list = state.recent.map((id) => map.get(id)).filter(Boolean);
  }

  if (state.activeCategory !== 'All') {
    list = list.filter((g) => g.category === state.activeCategory);
  }

  const q = state.searchQuery.trim().toLowerCase();
  if (q) {
    list = list.filter(
      (g) =>
        (g.title || '').toLowerCase().includes(q) ||
        (g.description || '').toLowerCase().includes(q) ||
        (g.category || '').toLowerCase().includes(q)
    );
  }

  return list;
}

function renderEmptyState(title, message, showAddButton) {
  dom.catalogStatus.innerHTML = '';

  const heading = document.createElement('h3');
  heading.className = 'empty-title';
  heading.textContent = title;

  const desc = document.createElement('p');
  desc.className = 'empty-desc';
  desc.textContent = message;

  dom.catalogStatus.append(heading, desc);

  if (showAddButton) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-primary';
    btn.textContent = 'Add Your First Game';
    btn.addEventListener('click', () => setActiveView('add'));
    dom.catalogStatus.appendChild(btn);
  }

  dom.catalogStatus.classList.remove('hidden');
}

function renderCatalog() {
  renderHero();

  const headingMap = {
    catalog: state.activeCategory === 'All' ? 'All Games' : `${state.activeCategory} Games`,
    favorites: 'Favorite Games',
    recent: 'Recently Played',
  };
  dom.catalogHeading.textContent = headingMap[state.activeView] || 'All Games';

  const allGames = getAllGames();
  const games = getFilteredGames();
  dom.catalogCount.textContent = `${games.length} ${games.length === 1 ? 'title' : 'titles'}`;

  dom.gamesGrid.innerHTML = '';

  if (state.loadError && allGames.length === 0) {
    renderEmptyState('Catalog unavailable', state.loadError, true);
    return;
  }

  if (games.length === 0) {
    if (allGames.length === 0) {
      renderEmptyState(
        'No games in catalog yet',
        'Add iframe entries to games.json or use the Add Game tab to build your library.',
        true
      );
    } else if (state.activeView === 'favorites') {
      renderEmptyState(
        'No favorites saved',
        'Click the star on any game card to pin it to your favorites list.',
        false
      );
    } else if (state.activeView === 'recent') {
      renderEmptyState(
        'No recent games',
        'Launch a game from the catalog and it will appear here for quick access.',
        false
      );
    } else {
      renderEmptyState(
        'No matching games',
        'Try clearing your search query or selecting a different category filter.',
        false
      );
    }
    return;
  }

  dom.catalogStatus.classList.add('hidden');
  const fragment = document.createDocumentFragment();
  games.forEach((game) => fragment.appendChild(createGameCard(game)));
  dom.gamesGrid.appendChild(fragment);
}

function mountGameIframe(game) {
  dom.iframeMount.innerHTML = '';

  const src = game.iframe && game.iframe.src ? game.iframe.src : '';
  if (!isSafeUrl(src)) {
    const err = document.createElement('div');
    err.className = 'empty-state';
    err.textContent = 'Invalid iframe URL configured for this game.';
    dom.iframeMount.appendChild(err);
    return;
  }

  const iframe = document.createElement('iframe');
  iframe.src = src;
  iframe.title = (game.iframe && game.iframe.title) || `${game.title} Game`;
  iframe.setAttribute('allow', (game.iframe && game.iframe.allow) || 'fullscreen; autoplay');
  if (game.iframe && game.iframe.sandbox) {
    iframe.setAttribute('sandbox', game.iframe.sandbox);
  }
  iframe.setAttribute('allowfullscreen', '');
  iframe.loading = 'eager';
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

function openGame(gameId) {
  const game = getGameById(gameId);
  if (!game) return;

  state.activeGameId = game.id;
  state.recent = [game.id, ...state.recent.filter((id) => id !== game.id)].slice(0, 12);
  writeStorage(STORAGE_KEYS.recent, state.recent);

  dom.playerTitle.textContent = game.title;
  dom.playerMeta.textContent = `${game.category || 'Arcade'} · ${game.custom ? 'Custom Embed' : 'Embedded Iframe'}`;
  dom.playerDesc.textContent = game.description || 'Embedded browser game.';
  dom.playerControls.textContent = game.controls || 'Keyboard / Mouse';
  dom.playerSource.textContent = (game.iframe && game.iframe.src) || '';
  updatePlayerFavoriteButton(game.id);

  mountGameIframe(game);
  renderRelatedGames(game.id);

  dom.catalogView.classList.add('hidden');
  dom.addGameView.classList.add('hidden');
  dom.playerView.classList.remove('hidden');

  dom.navLinks.forEach((btn) => btn.classList.remove('is-active'));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function setActiveView(view) {
  state.activeView = view;
  state.activeGameId = null;
  dom.iframeMount.innerHTML = '';

  dom.navLinks.forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === view);
  });

  if (view === 'add') {
    dom.catalogView.classList.add('hidden');
    dom.playerView.classList.add('hidden');
    dom.addGameView.classList.remove('hidden');
    renderManageView();
  } else {
    dom.playerView.classList.add('hidden');
    dom.addGameView.classList.add('hidden');
    dom.catalogView.classList.remove('hidden');
    renderCatalog();
  }
}

function toggleFavorite(gameId) {
  if (state.favorites.has(gameId)) {
    state.favorites.delete(gameId);
  } else {
    state.favorites.add(gameId);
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

function renderManageView() {
  const payload = { games: getAllGames() };
  dom.jsonPreviewCode.textContent = JSON.stringify(payload, null, 2);

  dom.customGamesList.innerHTML = '';
  if (state.customGames.length === 0) {
    dom.customGamesListWrap.classList.add('hidden');
    return;
  }

  dom.customGamesListWrap.classList.remove('hidden');
  state.customGames.forEach((game) => {
    const li = document.createElement('li');
    li.className = 'custom-list-item';

    const label = document.createElement('span');
    label.textContent = `${game.title} · ${game.category}`;

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'custom-remove-btn';
    removeBtn.textContent = 'Remove';
    removeBtn.addEventListener('click', () => {
      state.customGames = state.customGames.filter((g) => g.id !== game.id);
      writeStorage(STORAGE_KEYS.customGames, state.customGames);
      renderManageView();
    });

    li.append(label, removeBtn);
    dom.customGamesList.appendChild(li);
  });
}

function handleAddGameSubmit(event) {
  event.preventDefault();
  const formData = new FormData(dom.addGameForm);
  const title = String(formData.get('title') || '').trim();
  const category = String(formData.get('category') || 'Arcade');
  const controls = String(formData.get('controls') || '').trim() || 'Keyboard or Mouse';
  const rawIframe = String(formData.get('iframeSrc') || '').trim();
  const rawThumb = String(formData.get('thumbnail') || '').trim();
  const description =
    String(formData.get('description') || '').trim() || 'Unblocked game loaded via iframe.';

  dom.formFeedback.classList.remove('is-error');

  if (!title) {
    dom.formFeedback.textContent = 'Please enter a game title.';
    dom.formFeedback.classList.add('is-error');
    return;
  }

  const parsedIframe = parseIframeInput(rawIframe);
  if (!parsedIframe) {
    dom.formFeedback.textContent = 'Enter a valid https:// URL, relative path, or <iframe> tag.';
    dom.formFeedback.classList.add('is-error');
    return;
  }

  if (rawThumb && !isSafeUrl(rawThumb)) {
    dom.formFeedback.textContent = 'Thumbnail must be a valid https:// URL or relative path.';
    dom.formFeedback.classList.add('is-error');
    return;
  }

  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const newGame = {
    id: `${slug || 'game'}-${Date.now().toString(36)}`,
    title,
    category,
    featured: false,
    custom: true,
    description,
    controls,
    thumbnail: rawThumb,
    iframe: {
      src: parsedIframe.src,
      title: parsedIframe.title || `${title} Game`,
      allow: parsedIframe.allow || 'fullscreen; autoplay',
      sandbox: 'allow-scripts allow-same-origin allow-forms allow-pointer-lock',
    },
  };

  state.customGames.push(newGame);
  writeStorage(STORAGE_KEYS.customGames, state.customGames);
  dom.addGameForm.reset();
  dom.formFeedback.textContent = `Added "${title}" to your catalog.`;
  renderManageView();
}

function bindEvents() {
  dom.brandLink.addEventListener('click', (e) => {
    e.preventDefault();
    setActiveView('catalog');
  });

  dom.navLinks.forEach((btn) => {
    btn.addEventListener('click', () => {
      setActiveView(btn.dataset.view || 'catalog');
    });
  });

  if (dom.emptyAddBtn) {
    dom.emptyAddBtn.addEventListener('click', () => setActiveView('add'));
  }

  dom.randomPlayBtn.addEventListener('click', () => {
    const games = getAllGames();
    if (!games.length) {
      setActiveView('add');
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

  dom.filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeCategory = btn.dataset.category || 'All';
      dom.filterButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderCatalog();
    });
  });

  dom.backToCatalogBtn.addEventListener('click', () => {
    setActiveView('catalog');
  });

  dom.playerFavoriteBtn.addEventListener('click', () => {
    if (state.activeGameId) toggleFavorite(state.activeGameId);
  });

  dom.reloadFrameBtn.addEventListener('click', () => {
    if (!state.activeGameId) return;
    const game = getGameById(state.activeGameId);
    if (game) mountGameIframe(game);
  });

  dom.theaterBtn.addEventListener('click', () => {
    state.theaterMode = !state.theaterMode;
    dom.iframeStage.classList.toggle('is-theater', state.theaterMode);
    dom.theaterBtn.textContent = state.theaterMode ? 'Standard' : 'Theater';
  });

  dom.fullscreenBtn.addEventListener('click', () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (dom.iframeStage.requestFullscreen) {
      dom.iframeStage.requestFullscreen().catch(() => {});
    }
  });

  dom.closeAddViewBtn.addEventListener('click', () => {
    setActiveView('catalog');
  });

  dom.addGameForm.addEventListener('submit', handleAddGameSubmit);

  dom.resetCustomBtn.addEventListener('click', () => {
    state.customGames = [];
    writeStorage(STORAGE_KEYS.customGames, []);
    dom.formFeedback.classList.remove('is-error');
    dom.formFeedback.textContent = 'Cleared all custom games.';
    renderManageView();
  });

  dom.copyJsonBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(dom.jsonPreviewCode.textContent || '');
      dom.copyJsonBtn.textContent = 'Copied';
      setTimeout(() => {
        dom.copyJsonBtn.textContent = 'Copy JSON';
      }, 1500);
    } catch {
      dom.copyJsonBtn.textContent = 'Copy Failed';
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
  });
}

async function init() {
  state.favorites = new Set(readStorage(STORAGE_KEYS.favorites, []));
  state.recent = readStorage(STORAGE_KEYS.recent, []);
  state.customGames = readStorage(STORAGE_KEYS.customGames, []);

  bindEvents();

  try {
    const res = await fetch('./games.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    state.baseGames = Array.isArray(data.games) ? data.games : [];
    state.loadError = '';
  } catch {
    state.baseGames = [];
    state.loadError = 'Could not load ./games.json. Add games below or verify games.json exists next to index.html.';
  }

  renderCatalog();
}

init();
