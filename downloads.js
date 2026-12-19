'use strict';

const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

const lista = document.getElementById('tools');
const searchInput = document.getElementById('script-search');
const countEl = document.getElementById('script-count');
const filterButtons = document.querySelectorAll('[data-filter]');
const tabWinCount = document.getElementById('tab-win-count');
const tabLinuxCount = document.getElementById('tab-linux-count');
const homeScriptCount = document.getElementById('home-scripts-count');

const dialog = document.getElementById('script-dialog');
const dialogTitle = document.getElementById('dialog-title');
const dialogMeta = document.getElementById('dialog-meta');
const dialogCode = document.getElementById('dialog-code');
const dialogCopy = document.getElementById('dialog-copy');
const dialogDownload = document.getElementById('dialog-download');
const dialogClose = document.getElementById('dialog-close');

let catalogCache = null;
let catalogRequest = 0;
let activePlatform = 'windows';
let activeFilter = 'all';
let searchTerm = '';
let activePreviewText = '';

function isValidScriptPath(scriptPath) {
  if (typeof scriptPath !== 'string' || !scriptPath) return false;
  const parts = scriptPath.split('/');
  return !parts.some((p) => !p || p === '.' || p === '..' || p.includes('\\'));
}

function classifyScript(script) {
  const text = `${script.name} ${script.filename}`.toLowerCase();
  if (text.includes('remoção') || text.includes('remocao') || text.includes('ccleaner')) {
    return 'removal';
  }
  if (
    text.includes('smb') ||
    text.includes('nicteam') ||
    text.includes('domínio') ||
    text.includes('dominio') ||
    text.includes('ad') ||
    text.includes('speedtest') ||
    text.includes('rede')
  ) {
    return 'network';
  }
  return 'system';
}

function categoryLabel(key) {
  if (key === 'removal') return 'Remoção';
  if (key === 'network') return 'Rede e Domínio';
  return 'Sistema e Reparo';
}

function detectClientPlatform() {
  const ua = `${navigator.userAgent || ''} ${navigator.platform || ''}`.toLowerCase();
  if (ua.includes('linux') && !ua.includes('android')) return 'linux';
  return 'windows';
}

async function fetchCatalog() {
  if (catalogCache) return catalogCache;
  const response = await fetch('scripts.json', { cache: 'no-store' });
  if (!response.ok) throw new Error('Catálogo indisponível');
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error('Formato inválido');
  catalogCache = data.filter((item) => item && isValidScriptPath(item.path));
  updatePlatformCounts();
  return catalogCache;
}

function updatePlatformCounts() {
  if (!catalogCache) return;
  const winCount = catalogCache.filter((s) => s.platform === 'windows').length;
  const linuxCount = catalogCache.filter((s) => s.platform === 'linux').length;
  if (tabWinCount) tabWinCount.textContent = `(${winCount})`;
  if (tabLinuxCount) tabLinuxCount.textContent = `(${linuxCount})`;
  if (homeScriptCount) {
    homeScriptCount.textContent = `${catalogCache.length} arquivos`;
  }
}

function scriptDownloadUrl(script) {
  return 'downloads/' + script.path.split('/').map(encodeURIComponent).join('/');
}

async function openPreview(script) {
  if (!dialog) return;
  const url = scriptDownloadUrl(script);
  activePreviewText = '';
  dialogTitle.textContent = script.name;
  dialogMeta.textContent = `${script.filename} • ${script.type || 'Arquivo'} • ${categoryLabel(classifyScript(script))}`;
  dialogCode.textContent = 'Carregando conteúdo do arquivo...';
  dialogDownload.setAttribute('href', url);
  dialogDownload.setAttribute('download', script.filename);
  if (dialogCopy) dialogCopy.textContent = 'Copiar conteúdo';

  if (typeof dialog.showModal === 'function') {
    dialog.showModal();
  } else {
    dialog.setAttribute('open', '');
  }

  try {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) throw new Error('Erro ao abrir arquivo');
    const text = await response.text();
    activePreviewText = text;
    dialogCode.textContent = text || '(Arquivo vazio)';
  } catch {
    dialogCode.textContent = 'Não foi possível carregar o conteúdo para visualização. Use o botão Baixar arquivo.';
  }
}

function renderScripts() {
  if (!lista || !catalogCache) return;
  const platformScripts = catalogCache.filter((s) => s.platform === activePlatform);
  const query = searchTerm.trim().toLowerCase();

  const filtered = platformScripts.filter((script) => {
    const cat = classifyScript(script);
    if (activeFilter !== 'all' && cat !== activeFilter) return false;
    if (!query) return true;
    const hay = `${script.name} ${script.filename} ${script.type || ''} ${categoryLabel(cat)}`.toLowerCase();
    return hay.includes(query);
  });

  if (countEl) {
    const total = platformScripts.length;
    countEl.textContent =
      filtered.length === total
        ? `${total} ${total === 1 ? 'script disponível' : 'scripts disponíveis'}`
        : `${filtered.length} de ${total} scripts`;
  }

  const fragment = document.createDocumentFragment();
  for (const script of filtered) {
    const cat = classifyScript(script);
    const url = scriptDownloadUrl(script);

    const row = document.createElement('li');
    row.className = 'script-row';

    const main = document.createElement('div');
    main.className = 'script-main';

    const title = document.createElement('h3');
    title.className = 'script-name';
    title.textContent = script.name;

    const meta = document.createElement('div');
    meta.className = 'script-meta';

    const filenameBadge = document.createElement('span');
    filenameBadge.className = 'mono-meta';
    filenameBadge.textContent = script.filename;

    const typeBadge = document.createElement('span');
    typeBadge.className = 'tag-badge';
    typeBadge.textContent = script.type || 'Arquivo';

    const catBadge = document.createElement('span');
    catBadge.className = 'tag-badge tag-muted';
    catBadge.textContent = categoryLabel(cat);

    meta.append(filenameBadge, typeBadge, catBadge);
    main.append(title, meta);

    const actions = document.createElement('div');
    actions.className = 'script-actions';

    const previewBtn = document.createElement('button');
    previewBtn.type = 'button';
    previewBtn.className = 'btn-secondary';
    previewBtn.textContent = 'Visualizar';
    previewBtn.setAttribute('aria-label', `Visualizar conteúdo de ${script.name}`);
    previewBtn.addEventListener('click', () => openPreview(script));

    const downloadBtn = document.createElement('a');
    downloadBtn.className = 'btn-primary';
    downloadBtn.textContent = 'Baixar';
    downloadBtn.setAttribute('aria-label', `Baixar ${script.name}`);
    downloadBtn.href = url;
    downloadBtn.download = script.filename;

    actions.append(previewBtn, downloadBtn);
    row.append(main, actions);
    fragment.append(row);
  }

  lista.replaceChildren(fragment);

  if (!filtered.length) {
    const empty = document.createElement('li');
    empty.className = 'script-empty';
    empty.textContent = platformScripts.length
      ? 'Nenhum script corresponde à busca ou filtro selecionado.'
      : `Nenhum script para ${activePlatform === 'linux' ? 'Linux' : 'Windows'} disponível no momento.`;
    lista.append(empty);
  }
}

async function carregar(platform) {
  activePlatform = platform;
  const request = ++catalogRequest;
  if (!catalogCache && lista) {
    lista.textContent = 'Carregando scripts...';
  }
  try {
    await fetchCatalog();
    if (request !== catalogRequest) return;
    renderScripts();
  } catch (error) {
    if (request !== catalogRequest) return;
    if (lista) {
      lista.textContent = 'Não foi possível carregar os scripts. Atualize a página para tentar novamente.';
    }
    console.error('Falha ao carregar catálogo:', error);
  }
}

function navegar(focus = false) {
  const requested = location.hash.slice(1);
  const route = /^(downloads|scripts)\/(windows|linux)$/.exec(requested);
  const section = route
    ? route[1]
    : ['downloads', 'scripts', 'openspeedtest'].includes(requested)
      ? requested
      : 'home';

  const platform = route ? route[2] : null;
  const downloadPlatform = section === 'downloads' ? (platform || detectClientPlatform()) : null;
  const scriptPlatform = section === 'scripts' ? (platform || 'windows') : null;

  for (const id of ['home', 'downloads', 'scripts', 'openspeedtest']) {
    const el = document.getElementById(id);
    if (el) el.hidden = id !== section;
  }

  for (const name of ['windows', 'linux']) {
    const panel = document.getElementById(`download-${name}`);
    if (panel) panel.hidden = name !== downloadPlatform;
  }

  document.querySelectorAll('[data-platform]').forEach((link) => {
    if (link.dataset.platform === downloadPlatform) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  document.querySelectorAll('[data-script-platform]').forEach((link) => {
    if (link.dataset.scriptPlatform === scriptPlatform) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  document.querySelectorAll('[data-nav]').forEach((link) => {
    if (link.dataset.nav === section) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  const names = {
    home: 'Central de Suporte',
    downloads: 'Downloads',
    scripts: 'Scripts',
    openspeedtest: 'OpenSpeedTest',
  };
  const activePlat = downloadPlatform || scriptPlatform;
  const platformName = activePlat === 'linux' ? 'Linux' : 'Windows';
  document.title = `${activePlat ? `${names[section]} para ${platformName}` : names[section]} | Lackman Informática`;

  const dlDesc = document.getElementById('downloads-description');
  if (dlDesc) {
    dlDesc.textContent = `Programas e utilitários para ${platformName}, com links oficiais e instaladores da Central.`;
  }

  const scTitle = document.getElementById('scripts-platform-title');
  if (scTitle && scriptPlatform) {
    scTitle.textContent = `Scripts para ${platformName}`;
  }

  catalogRequest++;
  if (scriptPlatform) {
    carregar(scriptPlatform);
  }

  if (focus) {
    const target =
      document.getElementById(`${section}-title`) ||
      document.querySelector('.navigation-card');
    if (target) target.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

if (searchInput) {
  searchInput.addEventListener('input', () => {
    searchTerm = searchInput.value;
    renderScripts();
  });
}

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    activeFilter = btn.dataset.filter || 'all';
    filterButtons.forEach((b) => {
      b.setAttribute('aria-pressed', String(b === btn));
    });
    renderScripts();
  });
});

if (dialogClose && dialog) {
  dialogClose.addEventListener('click', () => {
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog && typeof dialog.close === 'function') {
      dialog.close();
    }
  });
}

if (dialogCopy) {
  dialogCopy.addEventListener('click', async () => {
    if (!activePreviewText) return;
    try {
      await navigator.clipboard.writeText(activePreviewText);
      dialogCopy.textContent = 'Copiado';
      setTimeout(() => {
        dialogCopy.textContent = 'Copiar conteúdo';
      }, 1800);
    } catch {
      dialogCopy.textContent = 'Selecione e copie manualmente';
    }
  });
}

document.querySelectorAll('[data-copy]').forEach((btn) => {
  const original = btn.textContent;
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy || '');
      btn.textContent = 'Copiado';
      setTimeout(() => {
        btn.textContent = original;
      }, 1600);
    } catch {
      // Silencioso caso clipboard não esteja disponível
    }
  });
});

const quickForm = document.getElementById('quick-script-form');
const quickInput = document.getElementById('quick-script-input');
if (quickForm && quickInput) {
  quickForm.addEventListener('submit', (event) => {
    event.preventDefault();
    searchTerm = quickInput.value;
    if (searchInput) searchInput.value = searchTerm;
    location.hash = '#scripts/windows';
  });
}

window.addEventListener('hashchange', () => navegar(true));
fetchCatalog().catch(() => {});
navegar(false);
