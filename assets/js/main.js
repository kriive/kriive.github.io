(() => {
  const THEME_KEY = 'tortelli-theme';
  const pad2 = (n) => (n < 10 ? `0${n}` : `${n}`);

  // Theme toggle
  const themeBtn = document.getElementById('theme-toggle-btn');
  const themeLabel = document.getElementById('theme-toggle-label');
  const syncTheme = () => {
    const dark = document.documentElement.classList.contains('dark');
    if (themeLabel) themeLabel.textContent = dark ? 'THEME: DARK' : 'THEME: LIGHT';
    if (themeBtn) themeBtn.setAttribute('aria-pressed', String(dark));
  };
  syncTheme();
  themeBtn?.addEventListener('click', () => {
    const dark = document.documentElement.classList.toggle('dark');
    try { localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light'); } catch {}
    syncTheme();
  });

  // Writing index: filter, sort & pagination
  const root = document.getElementById('writing-index');
  if (root) {
    const pageSize = parseInt(root.dataset.pageSize, 10) || 10;
    const tbody = document.getElementById('post-rows');
    const mobileList = document.getElementById('mobile-post-list');
    const statusDesktop = document.getElementById('page-status-desktop');
    const statusMobile = document.getElementById('page-status-mobile');
    const pageNums = document.getElementById('page-nums');
    const prevBtn = document.getElementById('page-prev-btn');
    const nextBtn = document.getElementById('page-next-btn');
    const filterBtns = [...root.querySelectorAll('.filter-btn')];
    const sortHeaders = [...root.querySelectorAll('th[data-sort-col]')];

    let page = 1;
    let filter = 'all';
    let sortCol = 'date';
    let sortDir = 'desc';

    const rows = () => (tbody ? [...tbody.querySelectorAll('tr[data-kind]')] : []);
    const cards = () => (mobileList ? [...mobileList.querySelectorAll('article[data-kind]')] : []);

    const render = () => {
      const rAll = rows();
      const cAll = cards();
      const matchedR = rAll.filter((r) => filter === 'all' || r.dataset.kind === filter);
      const matchedC = cAll.filter((c) => filter === 'all' || c.dataset.kind === filter);
      const total = matchedR.length || matchedC.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      if (page > totalPages) page = totalPages;

      const start = (page - 1) * pageSize;
      const end = Math.min(start + pageSize, total);

      rAll.forEach((r) => r.classList.add('hidden'));
      cAll.forEach((c) => c.classList.add('hidden'));
      for (let i = start; i < end; i++) {
        matchedR[i]?.classList.remove('hidden');
        matchedC[i]?.classList.remove('hidden');
      }

      if (statusDesktop) {
        statusDesktop.textContent = `${total ? pad2(start + 1) : '00'}–${pad2(end)} OF ${pad2(total)} - PAGE ${pad2(page)} / ${pad2(totalPages)}`;
      }
      if (statusMobile) statusMobile.textContent = `PAGE ${pad2(page)} / ${pad2(totalPages)}`;

      if (pageNums) {
        pageNums.replaceChildren(
          ...Array.from({ length: totalPages }, (_, idx) => {
            const p = idx + 1;
            const b = document.createElement('button');
            b.type = 'button';
            b.className = `btn tabular-nums${p === page ? ' is-active' : ''}`;
            b.dataset.page = String(p);
            b.textContent = pad2(p);
            if (p === page) b.setAttribute('aria-current', 'page');
            b.addEventListener('click', () => { page = p; render(); });
            return b;
          })
        );
      }

      if (prevBtn) prevBtn.disabled = page <= 1;
      if (nextBtn) nextBtn.disabled = page >= totalPages;
    };

    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        filter = btn.dataset.filter || 'all';
        page = 1;
        filterBtns.forEach((b) => {
          b.classList.toggle('is-active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });
        render();
      });
    });

    prevBtn?.addEventListener('click', () => { if (page > 1) { page--; render(); } });
    nextBtn?.addEventListener('click', () => { page++; render(); });

    tbody?.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.target.closest('a, button')) return;
      const url = e.target.closest('tr[data-url]')?.dataset.url;
      if (url) window.location.href = url;
    });

    const sortBy = (th) => {
      if (!tbody) return;
      const col = th.dataset.sortCol;
      const idx = parseInt(th.dataset.colIdx, 10);
      sortDir = sortCol === col ? (sortDir === 'desc' ? 'asc' : 'desc') : (col === 'date' || col === 'words' ? 'desc' : 'asc');
      sortCol = col;

      sortHeaders.forEach((h) => {
        const ind = h.querySelector('.sort-ind');
        if (ind) ind.textContent = '';
        h.setAttribute('aria-sort', 'none');
      });
      const activeInd = th.querySelector('.sort-ind');
      if (activeInd) activeInd.textContent = sortDir === 'desc' ? ' ▼' : ' ▲';
      th.setAttribute('aria-sort', sortDir === 'desc' ? 'descending' : 'ascending');

      const sorted = rows().sort((a, b) => {
        const va = a.children[idx].textContent.trim();
        const vb = b.children[idx].textContent.trim();
        if (col === 'words') {
          const na = parseInt(va.replace(/,/g, ''), 10) || 0;
          const nb = parseInt(vb.replace(/,/g, ''), 10) || 0;
          return sortDir === 'asc' ? na - nb : nb - na;
        }
        return sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
      });

      sorted.forEach((tr) => tbody.appendChild(tr));
      if (mobileList) {
        const cardMap = Object.fromEntries(cards().map((c) => [c.dataset.url, c]));
        sorted.forEach((tr) => { const c = cardMap[tr.dataset.url]; if (c) mobileList.appendChild(c); });
      }
      page = 1;
      render();
    };

    sortHeaders.forEach((th) => {
      th.addEventListener('click', () => sortBy(th));
      th.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sortBy(th); }
      });
    });

    render();
  }

  // Code block copy buttons
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.copy-btn');
    const text = btn?.closest('.codeblock')?.querySelector('.codeblock-pre code')?.textContent;
    if (text == null) return;

    const fallback = () => {
      const ta = Object.assign(document.createElement('textarea'), { value: text, readOnly: true });
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch {}
      ta.remove();
    };

    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).catch(fallback);
    else fallback();

    const label = btn.querySelector('.copy-label');
    if (label) {
      label.textContent = 'COPIED';
      clearTimeout(btn._t);
      btn._t = setTimeout(() => { label.textContent = 'COPY'; }, 1600);
    }
  });
})();
