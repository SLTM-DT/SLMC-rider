async function initRider() {
  try {
    const response = await fetch('dados.json');
    if (!response.ok) {
      throw new Error('Não foi possível carregar dados.json (' + response.status + ')');
    }
    const lastModified = response.headers.get('Last-Modified');
    const data = await response.json();
    renderMeta(data.meta, lastModified);
    renderNavigation(data.navigation);
    setupNavLanguageToggle();
    setupMobileNav();
    renderHero(data.heroFigure, data.heroIntro);
    renderChapters(data.chapters);
    setupSearch();
    handleInitialHash();
  } catch (err) {
    console.error(err);
    const chaptersContainer = document.getElementById('chaptersContainer');
    if (chaptersContainer){
    chaptersContainer.innerHTML =
      '<div class="info-card"><h4>Erro ao carregar os dados</h4>' +
      '<p>Não foi possível ler o ficheiro <code>dados.json</code>. Se estiver a abrir localmente, utilize um servidor local (ex.: Live Server) ou publique no Netlify.</p></div>';
    }
  }
}

function setupMobileNav() {
  const toggleBtn = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');
  if (!toggleBtn || !navLinks) return;

  const mobileQuery = window.matchMedia('(max-width: 900px)');
  let openedAt = 0;
  let openScrollY = 0;
  let lastScrollY = Math.max(0, window.scrollY);
  let closingFromLink = false;
  let ignoreScrollCloseUntil = 0;
  let linkTimerId = null;

  function setMenuOpen(isOpen) {
    navLinks.classList.toggle('is-open', isOpen);
    toggleBtn.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) {
      openedAt = Date.now();
      openScrollY = Math.max(0, window.scrollY);
      lastScrollY = openScrollY;
    }
  }

  function armLinkScrollGuard(durationMs, shouldClose) {
    clearTimeout(linkTimerId);
    closingFromLink = true;
    ignoreScrollCloseUntil = Date.now() + durationMs;
    if (shouldClose) {
      setMenuOpen(false);
    }
    linkTimerId = setTimeout(() => {
      closingFromLink = false;
      ignoreScrollCloseUntil = 0;
    }, durationMs);
  }

  toggleBtn.addEventListener('click', event => {
    event.stopPropagation();
    const willOpen = !navLinks.classList.contains('is-open');
    setMenuOpen(willOpen);
  });

  navLinks.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || !mobileQuery.matches) return;

    const href = link.getAttribute('href') || '';
    const isAnchorLink = href.startsWith('#');

    if (isAnchorLink) {
      // Mantém o menu aberto durante o scroll suave até à secção
      armLinkScrollGuard(3500, false);
    } else {
      armLinkScrollGuard(600, true);
    }
  });

  window.addEventListener('scrollend', () => {
    if (!closingFromLink) return;
    clearTimeout(linkTimerId);
    closingFromLink = false;
    ignoreScrollCloseUntil = 0;
    lastScrollY = Math.max(0, window.scrollY);
  }, { passive: true });

  function releaseLinkScrollGuard() {
  clearTimeout(linkTimerId);
  closingFromLink = false;
  ignoreScrollCloseUntil = 0;
}

window.addEventListener('wheel', releaseLinkScrollGuard, { passive: true });
window.addEventListener('touchstart', releaseLinkScrollGuard, { passive: true });

  function releaseLinkScrollGuard() {
    clearTimeout(linkTimerId);
    closingFromLink = false;
    ignoreScrollCloseUntil = 0;
    openScrollY = Math.max(0, window.scrollY);
    lastScrollY = openScrollY;
  }

  window.addEventListener('wheel', releaseLinkScrollGuard, { passive: true });

  window.addEventListener('scrollend', () => {
    if (!closingFromLink) return;
    releaseLinkScrollGuard();
  }, { passive: true });

  function handleScrollClose() {
    const currentScrollY = Math.max(0, window.scrollY);

    if (!mobileQuery.matches || !navLinks.classList.contains('is-open')) {
      lastScrollY = currentScrollY;
      return;
    }

    if (closingFromLink || Date.now() < ignoreScrollCloseUntil || isSearchProgrammaticScroll) {
      lastScrollY = currentScrollY;
      return;
    }

    if (Date.now() - openedAt < 220) {
      lastScrollY = currentScrollY;
      return;
    }

    const movedDownFromOpen = currentScrollY - openScrollY > 40;
    const deltaDown = currentScrollY - lastScrollY > 4;

    if (movedDownFromOpen && deltaDown) {
      setMenuOpen(false);
    }

    lastScrollY = currentScrollY;
  }

  window.addEventListener('scroll', handleScrollClose, { passive: true });

  mobileQuery.addEventListener('change', event => {
    if (!event.matches) {
      clearTimeout(linkTimerId);
      closingFromLink = false;
      ignoreScrollCloseUntil = 0;
      setMenuOpen(false);
    }
  });
}
function formatLastModified(headerValue) {
  if (!headerValue) return '';
  const date = new Date(headerValue);
  if (Number.isNaN(date.getTime())) return '';
  const formatted = new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(date);
  return `atualizado · updated · ${formatted}`;
}

function setElementText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function setElementHtml(id, value) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = value;
}

function renderMeta(meta, lastModifiedHeader) {
  if (!meta) return;
  document.title = meta.pageTitle || document.title;

  setElementText('topbarBrand', meta.topbarBrand || '');

const topbarLogo = document.getElementById('topbarLogo');
  if (topbarLogo) {
    if (meta.logoSrc && topbarLogo.getAttribute('src') !== meta.logoSrc) {
      topbarLogo.src = meta.logoSrc;
    }
    topbarLogo.alt = meta.logoAlt || '';
  }

  const docLogo = document.getElementById('docLogo');
  if (docLogo) {
    const logoSrc = meta.docLogoSrc || meta.logoSrc;
    if (logoSrc) docLogo.src = logoSrc;
    docLogo.alt = meta.logoAlt || meta.institution || '';
  }

  setElementText('docInstitution', meta.institution || '');
  setElementText('docVenue', meta.venue || '');
  setElementHtml('docRiderLabel', meta.riderLabel || '');
  setElementHtml('footerLeft', meta.footerLeft || '');
  setElementHtml('footerRight', meta.footerRight || '');

  const footerDisclaimerEl = document.getElementById('footerDisclaimer');
  if (footerDisclaimerEl) {
    footerDisclaimerEl.innerHTML = meta.footerDisclaimer || '';
    footerDisclaimerEl.style.display = meta.footerDisclaimer ? '' : 'none';
  }

  const lastUpdatedEl = document.getElementById('lastUpdated');
  if (lastUpdatedEl) {
    lastUpdatedEl.textContent = formatLastModified(lastModifiedHeader) || meta.lastUpdated || '';
  }

  const updatedText = formatLastModified(lastModifiedHeader) || meta.lastUpdated || '';
  if (lastUpdatedEl) {
  lastUpdatedEl.textContent = updatedText;
  }
  
  setElementText('footer-last-updated', updatedText);

  const footerRightEl = document.getElementById('footerRight');
  if (footerRightEl) {
  const footerLogoSrc = meta.footerLogoSrc || meta.logoSrc || meta.docLogoSrc;
  const logoHtml = footerLogoSrc
    ? `<img src="${footerLogoSrc}" alt="${meta.logoAlt || meta.institution || ''}" class="footer-logo-img">`
    : '';
  footerRightEl.innerHTML = meta.footerRight ? `${meta.footerRight}${logoHtml}` : logoHtml;
  }
}

let navLang = 'pt';
let cachedNavItems = [];

function renderNavigation(navItems) {
  if (navItems) cachedNavItems = navItems;
  const navContainer = document.getElementById('navLinks');
  if (!navContainer) return;

  const isEn = navLang === 'en';
  navContainer.classList.toggle('is-en', isEn);

  const inner = document.createElement('div');
  inner.className = 'nav-links-inner';

  cachedNavItems.forEach(item => {
    const a = document.createElement('a');
    a.href = item.href;

    const labelText = isEn && item.labelEn ? item.labelEn : item.label;
    const match = labelText.match(/^(\d+\.\s*)(.+)$/);

    if (match) {
      const numSpan = document.createElement('span');
      numSpan.className = 'nav-num';
      numSpan.textContent = match[1];

      const textSpan = document.createElement('span');
      textSpan.className = 'nav-label';
      textSpan.textContent = match[2];

      a.append(numSpan, textSpan);
    } else {
      const textSpan = document.createElement('span');
      textSpan.className = 'nav-label';
      textSpan.textContent = labelText;
      a.appendChild(textSpan);
    }

    inner.appendChild(a);
  });

  navContainer.replaceChildren(inner);
}

function setupNavLanguageToggle() {
  const langBtn = document.getElementById('langToggle');
  if (!langBtn) return;

  function updateBtnLabel() {
    langBtn.innerHTML = navLang === 'pt'
      ? '<strong>PT</strong> / EN'
      : 'PT / <strong>EN</strong>';
  }

  updateBtnLabel();

  langBtn.addEventListener('click', () => {
    navLang = navLang === 'pt' ? 'en' : 'pt';
    updateBtnLabel();
    renderNavigation();
  });
}

function updateUiLanguage() {
  const isEn = navLang === 'en';

  const langBtn = document.getElementById('langToggle');
  if (langBtn) {
    langBtn.innerHTML = isEn ? 'PT / <strong>EN</strong>' : '<strong>PT</strong> / EN';
  }

  const searchInput = document.getElementById('riderSearch');
  if (searchInput) {
    searchInput.placeholder = isEn ? 'Search equipment...' : 'Pesquisar equipamento...';
  }

  const clearBtn = document.querySelector('#searchStatus .search-clear');
  if (clearBtn) {
    clearBtn.textContent = isEn ? 'Clear' : 'Limpar';
  }

  const printBtn = document.querySelector('.btn-print');
  if (printBtn) {
    printBtn.textContent = isEn ? 'Print / PDF' : 'Imprimir / PDF';
  }
  const prevBtn = document.getElementById('searchPrevBtn');
  if (prevBtn) prevBtn.textContent = isEn ? '↑ Previous' : '↑ Anterior';

  const nextBtn = document.getElementById('searchNextBtn');
  if (nextBtn) nextBtn.textContent = isEn ? 'Next ↓' : 'Seguinte ↓';
}

function setupNavLanguageToggle() {
  const langBtn = document.getElementById('langToggle');
  if (!langBtn) return;

  updateUiLanguage();

  langBtn.addEventListener('click', () => {
    navLang = navLang === 'pt' ? 'en' : 'pt';
    updateUiLanguage();
    renderNavigation();
    refreshSearchCountText();
  });
}

function createFigureElement(block) {
  const fig = document.createElement('figure');
  fig.className = 'doc-figure';
  const img = document.createElement('img');
  img.src = block.src;
  img.alt = block.alt || '';
  img.decoding = 'async';
  fig.appendChild(img);
  if (block.caption) {
    const cap = document.createElement('figcaption');
    cap.innerHTML = block.caption;
    fig.appendChild(cap);
  }
  return fig;
}

function createBilingualIntroElement(block) {
  const div = document.createElement('div');
  div.className = 'bilingual-intro';
  const pPt = document.createElement('p');
  pPt.innerHTML = block.pt || '';
  const pEn = document.createElement('p');
  pEn.className = 'en';
  pEn.innerHTML = block.en || '';
  div.appendChild(pPt);
  div.appendChild(pEn);
  return div;
}

function createCardElement(card, extraMargin) {
  const div = document.createElement('div');
  div.className = 'info-card' + (card.neutral ? ' neutral' : '');
  if (card.class) {
    div.classList.add(...card.class.split(/\s+/));
  }
  if (extraMargin) {
    div.style.marginBottom = '1.25rem';
  }
  if (card.title) {
    const h4 = document.createElement('h4');
    h4.innerHTML = card.title;
    div.appendChild(h4);
  }
  (card.items || []).forEach(item => {
    const p = document.createElement('p');
    if (item.class) p.className = item.class;
    p.innerHTML = item.html || '';
    div.appendChild(p);
  });
  return div;
}

function createTableElement(block) {
  const wrap = document.createElement('div');
  wrap.className = 'table-wrap';
  const table = document.createElement('table');

  if (block.headers && block.headers.length) {
    const thead = document.createElement('thead');
    const tr = document.createElement('tr');
    block.headers.forEach(h => {
      const th = document.createElement('th');
      if (h.class) th.className = h.class;
      th.innerHTML = h.html || '';
      tr.appendChild(th);
    });
    thead.appendChild(tr);
    table.appendChild(thead);
  }

const tbody = document.createElement('tbody');
  let remainingFirstColRowspan = 0;
  let groupIndex = 0;

  (block.rows || []).forEach(row => {
    const tr = document.createElement('tr');

    if (row.note !== undefined) {
      tr.className = 'table-note-row';
      const td = document.createElement('td');
      td.colSpan = row.colspan || (block.headers ? block.headers.length : 1);
      td.innerHTML = row.note;
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    const cells = row.cells || [];
    const firstCell = cells[0];
    const isContinuation = remainingFirstColRowspan > 0;

    if (!isContinuation) {
      groupIndex += 1;
      const firstRowspan = firstCell && firstCell.rowspan ? Number(firstCell.rowspan) : 1;
      remainingFirstColRowspan = firstRowspan > 1 ? firstRowspan - 1 : 0;
    } else {
      remainingFirstColRowspan -= 1;
    }

    tr.dataset.zebra = groupIndex % 2 === 0 ? 'even' : 'odd';

    cells.forEach(cell => {
      const td = document.createElement('td');
      if (cell.class) td.className = cell.class;
      if (cell.rowspan) td.rowSpan = cell.rowspan;
      if (cell.colspan) td.colSpan = cell.colspan;
      td.innerHTML = cell.html || '';
      tr.appendChild(td);
    });

    tbody.appendChild(tr);
  });

  table.appendChild(tbody);
  wrap.appendChild(table);
  return wrap;
}

function renderHero(heroFigure, heroIntro) {
  const heroContainer = document.getElementById('heroContainer');
  if (!heroContainer) return;
  heroContainer.innerHTML = '';
  if (heroFigure) {
    heroContainer.appendChild(createFigureElement(heroFigure));
  }
  if (heroIntro) {
    heroContainer.appendChild(createBilingualIntroElement(heroIntro));
  }
}

function renderChapters(chapters) {
  const container = document.getElementById('chaptersContainer');
  container.innerHTML = '';

  let startPageBreak = false;

  (chapters || []).forEach(ch => {
    const sec = document.createElement('section');
    sec.className = 'chapter';
    if (ch.id) sec.id = ch.id;

    const legacySalaLmcFallback =
      ch.id === 'sala' ||
      ch.id === 'sala-luis-miguel-cintra' ||
      /lu[ií]s\s+miguel\s+cintra/i.test(ch.title || '');

    const shouldBreakHere =
      typeof ch.pageBreakBefore === 'boolean'
        ? ch.pageBreakBefore
        : legacySalaLmcFallback;

    if (startPageBreak || shouldBreakHere) {
      sec.classList.add('page-break-before');
      startPageBreak = true;
    }

    const h2 = document.createElement('h2');
    h2.className = 'chapter-title';
    h2.innerHTML = ch.title || '';
    sec.appendChild(h2);

    (ch.blocks || []).forEach(block => {
      switch (block.type) {
        case 'subchapter': {
          const h3 = document.createElement('h3');
          h3.className = 'subchapter-title';
          if (block.id) h3.id = block.id;
          h3.innerHTML = block.title || '';
          sec.appendChild(h3);
          break;
        }
        case 'paragraph': {
          const p = document.createElement('p');
          if (block.class) p.className = block.class;
          p.innerHTML = block.html || '';
          sec.appendChild(p);
          break;
        }
        case 'figure':
          sec.appendChild(createFigureElement(block));
          break;
        case 'bilingual_intro':
          sec.appendChild(createBilingualIntroElement(block));
          break;
        case 'info_grid': {
          const grid = document.createElement('div');
          grid.className = 'info-grid-2';
          (block.cards || []).forEach(c => grid.appendChild(createCardElement(c, false)));
          sec.appendChild(grid);
          break;
        }
        case 'info_card':
          sec.appendChild(createCardElement(block, true));
          break;
        case 'shared_badge': {
          const badge = document.createElement('div');
          badge.className = 'shared-badge';
          badge.innerHTML = block.html || '';
          sec.appendChild(badge);
          break;
        }
        case 'table':
          sec.appendChild(createTableElement(block));
          break;
        default:
          break;
      }
    });

    container.appendChild(sec);
  });  
}
let searchMarks = [];
let currentHitIndex = -1;
let searchOriginY = null;
let userScrolledDuringSearch = false;
let isSearchProgrammaticScroll = false;
let searchScrollGuardTimer = null;

function cancelSearchProgrammaticScroll() {
  isSearchProgrammaticScroll = false;
  clearTimeout(searchScrollGuardTimer);
}

function markSearchProgrammaticScroll(duration = 900) {
  isSearchProgrammaticScroll = true;
  clearTimeout(searchScrollGuardTimer);
  searchScrollGuardTimer = setTimeout(() => {
    isSearchProgrammaticScroll = false;
  }, duration);
}

function markUserScrolledDuringSearch() {
  if (searchOriginY === null) return;
  userScrolledDuringSearch = true;
  cancelSearchProgrammaticScroll();
}

window.addEventListener('wheel', markUserScrolledDuringSearch, { passive: true });
window.addEventListener('touchmove', markUserScrolledDuringSearch, { passive: true });
document.addEventListener('pointerdown', event => {
  if (searchOriginY === null) return;
  if (event.target.closest('.topbar, .search-status')) return;
  markUserScrolledDuringSearch();
}, { passive: true });

window.addEventListener('scrollend', () => {
  if (isSearchProgrammaticScroll) {
    cancelSearchProgrammaticScroll();
  }
}, { passive: true });

function clearSearchHighlights() {
  document.querySelectorAll('tbody td[data-orig-html]').forEach(td => {
    td.innerHTML = td.getAttribute('data-orig-html');
    td.removeAttribute('data-orig-html');
  });
  document.querySelectorAll('tr.search-target-row').forEach(tr => {
    tr.classList.remove('search-target-row');
  });
  searchMarks = [];
  currentHitIndex = -1;
}

function setSearchScrollPosition(top) {
  const htmlEl = document.documentElement;
  const prevBehavior = htmlEl.style.scrollBehavior;
  htmlEl.style.scrollBehavior = 'auto';

  window.scrollTo(0, top);

  requestAnimationFrame(() => {
    htmlEl.style.scrollBehavior = prevBehavior;
  });
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function highlightTextNodes(rootEl, regex) {
  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, null);
  const textNodes = [];
  let node;
  while ((node = walker.nextNode())) {
    if (node.nodeValue && node.nodeValue.trim() && regex.test(node.nodeValue)) {
      regex.lastIndex = 0;
      textNodes.push(node);
    }
  }

  textNodes.forEach(textNode => {
    const text = textNode.nodeValue;
    regex.lastIndex = 0;
    let lastIndex = 0;
    let match;
    const frag = document.createDocumentFragment();

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        frag.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
      }
      const mark = document.createElement('mark');
      mark.className = 'search-hit';
      mark.textContent = match[0];
      frag.appendChild(mark);
      searchMarks.push(mark);
      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
      frag.appendChild(document.createTextNode(text.slice(lastIndex)));
    }

    if (frag.childNodes.length > 0 && textNode.parentNode) {
      textNode.parentNode.replaceChild(frag, textNode);
    }
  });
}

function focusSearchHit(index, shouldScroll = true) {
  if (!searchMarks.length) return;
  searchMarks.forEach(m => m.classList.remove('current-hit'));

  currentHitIndex = ((index % searchMarks.length) + searchMarks.length) % searchMarks.length;
  const activeMark = searchMarks[currentHitIndex];
  activeMark.classList.add('current-hit');

  if (shouldScroll) {
    const row = activeMark.closest('tr') || activeMark;
    markSearchProgrammaticScroll(900);
    row.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  const posEl = document.getElementById('searchHitPos');
  if (posEl) {
    posEl.textContent = `${currentHitIndex + 1} / ${searchMarks.length}`;
  }
}

function ensureSearchNavControls(searchStatus) {
  if (document.getElementById('searchNavControls')) return;

  const clearBtn = searchStatus.querySelector('.search-clear');
  const actionsWrap = document.createElement('div');
  actionsWrap.className = 'search-actions';
  actionsWrap.id = 'searchNavControls';

  const posSpan = document.createElement('span');
  posSpan.id = 'searchHitPos';

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'search-nav-btn';
  prevBtn.id = 'searchPrevBtn';
  prevBtn.textContent = '↑ Anterior';
  prevBtn.addEventListener('click', () => focusSearchHit(currentHitIndex - 1, true));

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'search-nav-btn';
  nextBtn.id = 'searchNextBtn';
  nextBtn.textContent = 'Seguinte ↓';
  nextBtn.addEventListener('click', () => focusSearchHit(currentHitIndex + 1, true));

  actionsWrap.appendChild(posSpan);
  actionsWrap.appendChild(prevBtn);
  actionsWrap.appendChild(nextBtn);

  if (clearBtn) {
    searchStatus.insertBefore(actionsWrap, clearBtn);
  } else {
    searchStatus.appendChild(actionsWrap);
  }
}

function setupSearch() {
  const searchInput = document.getElementById('riderSearch');
  const searchStatus = document.getElementById('searchStatus');
  const searchCount = document.getElementById('searchCount');
  if (!searchInput || !searchStatus || !searchCount) return;
  ensureSearchNavControls(searchStatus);

  const navControls = document.getElementById('searchNavControls');
  const prevBtn = document.getElementById('searchPrevBtn');
  const nextBtn = document.getElementById('searchNextBtn');

  searchInput.addEventListener('input', function () {
    const rawQuery = this.value.trim();
    const q = rawQuery.toLowerCase();
    const rows = document.querySelectorAll('tbody tr');

// Guarda o local original apenas no início de uma nova pesquisa
    if (q && searchOriginY === null) {
      searchOriginY = window.scrollY;
      userScrolledDuringSearch = false;
    }

    clearSearchHighlights();

    if (!q) {
      const returnY = searchOriginY;
      const shouldRestore = returnY !== null && !userScrolledDuringSearch;
      searchOriginY = null;
      userScrolledDuringSearch = false;
      cancelSearchProgrammaticScroll();
      searchStatus.classList.remove('active');
      if (shouldRestore) {
        markSearchProgrammaticScroll(150);
        setSearchScrollPosition(returnY);
      }
      return;
    }

    

    let matches = 0;
    const regex = new RegExp(escapeRegExp(rawQuery), 'gi');

    rows.forEach(r => {
      r.classList.remove('hidden-row');

      if (r.classList.contains('table-note-row')) {
        return;
      }

      const text = r.textContent.toLowerCase();
      if (text.includes(q)) {
        r.classList.add('search-target-row');
        matches++;
      }
    });

    document.querySelectorAll('tbody tr.search-target-row td').forEach(td => {
      if (!td.hasAttribute('data-orig-html')) {
        td.setAttribute('data-orig-html', td.innerHTML);
      }
      highlightTextNodes(td, regex);
    });

    searchCount.textContent = matches === 1
      ? `1 registo encontrado para "${rawQuery}"`
      : `${matches} registos encontrados para "${rawQuery}"`;

// ... contagem de matches e highlight igual ao que já tens ...

    if (searchMarks.length > 0) {
      navControls.style.display = 'flex';
      const hasMultiple = searchMarks.length > 1;
      prevBtn.disabled = !hasMultiple;
      nextBtn.disabled = !hasMultiple;
      focusSearchHit(0, true);
    } else {
      navControls.style.display = 'none';
      const posEl = document.getElementById('searchHitPos');
      if (posEl) posEl.textContent = '';
      // Sem reposição aqui: fica no último resultado válido
    }

    searchStatus.classList.add('active');
  });

  searchInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && searchMarks.length > 0) {
      e.preventDefault();
      focusSearchHit(e.shiftKey ? currentHitIndex - 1 : currentHitIndex + 1, true);
    }
  });
}

function formatSearchCountText(matches, rawQuery) {
  if (navLang === 'en') {
    return matches === 1
      ? `1 record found for "${rawQuery}"`
      : `${matches} records found for "${rawQuery}"`;
  }
  return matches === 1
    ? `1 registo encontrado para "${rawQuery}"`
    : `${matches} registos encontrados para "${rawQuery}"`;
}

function setSearchCountText(text) {
  const searchCount = document.getElementById('searchCount');
  const searchStatus = document.getElementById('searchStatus');
  if (!searchCount) return;

  searchCount.textContent = text;
  searchCount.title = text;
  if (searchStatus) {
    searchStatus.title = text;
  }
}

function refreshSearchCountText() {
  const searchInput = document.getElementById('riderSearch');
  const searchStatus = document.getElementById('searchStatus');
  const searchCount = document.getElementById('searchCount');
  if (!searchInput || !searchStatus || !searchCount) return;

  const rawQuery = searchInput.value.trim();
  if (!rawQuery || !searchStatus.classList.contains('active')) return;

  const matches = document.querySelectorAll('tbody tr.search-target-row').length;
  searchCount.textContent = formatSearchCountText(matches, rawQuery);
}

function clearSearch() {
  const searchInput = document.getElementById('riderSearch');
  if (!searchInput) return;
  searchInput.value = '';
  searchInput.dispatchEvent(new Event('input'));
  }

function handleInitialHash() {
  if (window.location.hash) {
    const target = document.querySelector(window.location.hash);
    if (target) target.scrollIntoView();
  }
}
(() => {
  const topbar = document.querySelector('.topbar');
  if (!topbar) return;

  const mobileQuery = window.matchMedia('(max-width: 900px)');
  let lastScrollY = Math.max(0, window.scrollY);
  let upwardAccum = 0;
  let rafId = null;

  function updateTopbarVisibility() {
    rafId = null;
    const currentScrollY = Math.max(0, window.scrollY);
    const navLinks = document.getElementById('navLinks');
    const isMenuOpen = Boolean(navLinks && navLinks.classList.contains('is-open'));
    const searchInput = document.getElementById('riderSearch');
    const hasActiveSearch = Boolean(searchInput && searchInput.value.trim());

    if (!mobileQuery.matches || isMenuOpen || hasActiveSearch || currentScrollY <= 48) {
      topbar.classList.remove('topbar-scrolled');
      lastScrollY = currentScrollY;
      upwardAccum = 0;
      return;
    }

    const delta = currentScrollY - lastScrollY;

    if (delta > 0) {
      // A descer: acumula descida e limpa subida pendente
      upwardAccum = 0;
      if (delta > 8 && currentScrollY > 120) {
        topbar.classList.add('topbar-scrolled');
      }
    } else if (delta < 0) {
      // A subir: só mostra após subida acumulada real (evita bounce ao parar)
      upwardAccum += Math.abs(delta);
      if (upwardAccum >= 28) {
        topbar.classList.remove('topbar-scrolled');
        upwardAccum = 0;
      }
    }

    lastScrollY = currentScrollY;
  }

  function onScroll() {
    if (rafId !== null) return;
    rafId = window.requestAnimationFrame(updateTopbarVisibility);
  }

  updateTopbarVisibility();
  window.addEventListener('scroll', onScroll, { passive: true });
  mobileQuery.addEventListener('change', () => {
    upwardAccum = 0;
    updateTopbarVisibility();
  });
})();

document.addEventListener('DOMContentLoaded', initRider);