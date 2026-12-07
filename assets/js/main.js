(function () {
  'use strict';

  var STORAGE_KEY = 'tortelli-theme';

  function syncThemeUI() {
    var isDark = document.documentElement.classList.contains('dark');
    var btn = document.getElementById('theme-toggle-btn');
    var label = document.getElementById('theme-toggle-label');
    if (label) {
      label.textContent = isDark ? 'THEME: DARK' : 'THEME: LIGHT';
    }
    if (btn) {
      btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    }
  }

  function initThemeToggle() {
    syncThemeUI();
    var btn = document.getElementById('theme-toggle-btn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var isDark = document.documentElement.classList.toggle('dark');
      try {
        localStorage.setItem(STORAGE_KEY, isDark ? 'dark' : 'light');
      } catch (e) {}
      syncThemeUI();
    });
  }

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function initWritingIndex() {
    var root = document.getElementById('writing-index');
    if (!root) return;

    var pageSize = parseInt(root.getAttribute('data-page-size'), 10) || 10;
    var currentPage = 1;
    var currentFilter = 'all';

    var filterBtns = Array.prototype.slice.call(root.querySelectorAll('.filter-btn'));
    var tbody = document.getElementById('post-rows');
    var mobileList = document.getElementById('mobile-post-list');
    var statusDesktop = document.getElementById('page-status-desktop');
    var statusMobile = document.getElementById('page-status-mobile');
    var pageNumsWrap = document.getElementById('page-nums');
    var prevBtn = document.getElementById('page-prev-btn');
    var nextBtn = document.getElementById('page-next-btn');

    function getRows() {
      return tbody ? Array.prototype.slice.call(tbody.querySelectorAll('tr[data-kind]')) : [];
    }

    function getCards() {
      return mobileList ? Array.prototype.slice.call(mobileList.querySelectorAll('article[data-kind]')) : [];
    }

    function renderIndex() {
      var rows = getRows();
      var cards = getCards();

      var matchedRows = rows.filter(function (row) {
        return currentFilter === 'all' || row.getAttribute('data-kind') === currentFilter;
      });
      var matchedCards = cards.filter(function (card) {
        return currentFilter === 'all' || card.getAttribute('data-kind') === currentFilter;
      });

      var total = matchedRows.length > 0 ? matchedRows.length : matchedCards.length;
      var totalPages = Math.max(1, Math.ceil(total / pageSize));
      if (currentPage > totalPages) currentPage = totalPages;

      var start = (currentPage - 1) * pageSize;
      var end = Math.min(start + pageSize, total);

      rows.forEach(function (r) { r.classList.add('hidden'); });
      cards.forEach(function (c) { c.classList.add('hidden'); });

      for (var i = start; i < end; i++) {
        if (matchedRows[i]) matchedRows[i].classList.remove('hidden');
        if (matchedCards[i]) matchedCards[i].classList.remove('hidden');
      }

      if (statusDesktop) {
        var sStr = total === 0 ? '00' : pad2(start + 1);
        statusDesktop.textContent = sStr + '–' + pad2(end) + ' OF ' + pad2(total) + ' - PAGE ' + pad2(currentPage) + ' / ' + pad2(totalPages);
      }
      if (statusMobile) {
        statusMobile.textContent = 'PAGE ' + pad2(currentPage) + ' / ' + pad2(totalPages);
      }

      if (pageNumsWrap) {
        pageNumsWrap.innerHTML = '';
        for (var p = 1; p <= totalPages; p++) {
          (function (pageNum) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'usg-btn tabular-nums' + (pageNum === currentPage ? ' is-active' : '');
            b.setAttribute('data-page', '' + pageNum);
            b.textContent = pad2(pageNum);
            if (pageNum === currentPage) {
              b.setAttribute('aria-current', 'page');
            }
            b.addEventListener('click', function () {
              currentPage = pageNum;
              renderIndex();
            });
            pageNumsWrap.appendChild(b);
          })(p);
        }
      }

      if (prevBtn) prevBtn.disabled = currentPage <= 1;
      if (nextBtn) nextBtn.disabled = currentPage >= totalPages;
    }

    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentFilter = btn.getAttribute('data-filter') || 'all';
        currentPage = 1;
        filterBtns.forEach(function (b) {
          var active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        renderIndex();
      });
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        if (currentPage > 1) {
          currentPage--;
          renderIndex();
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        currentPage++;
        renderIndex();
      });
    }

    if (tbody) {
      tbody.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (e.target && e.target.closest('a, button')) return;
        var row = e.target && e.target.closest('tr[data-url]');
        if (row) {
          var url = row.getAttribute('data-url');
          if (url) window.location.href = url;
        }
      });
    }

    var sortHeaders = Array.prototype.slice.call(root.querySelectorAll('th[data-sort-col]'));
    var currentSortCol = 'date';
    var currentSortDir = 'desc';

    function sortByHeader(th) {
      if (!tbody) return;
      var col = th.getAttribute('data-sort-col');
      var idx = parseInt(th.getAttribute('data-col-idx'), 10);
      if (currentSortCol === col) {
        currentSortDir = currentSortDir === 'desc' ? 'asc' : 'desc';
      } else {
        currentSortCol = col;
        currentSortDir = (col === 'date' || col === 'words') ? 'desc' : 'asc';
      }

      sortHeaders.forEach(function (h) {
        var ind = h.querySelector('.sort-ind');
        if (ind) ind.textContent = '';
        h.setAttribute('aria-sort', 'none');
      });

      var activeInd = th.querySelector('.sort-ind');
      if (activeInd) activeInd.textContent = currentSortDir === 'desc' ? ' ▼' : ' ▲';
      th.setAttribute('aria-sort', currentSortDir === 'desc' ? 'descending' : 'ascending');

      var trs = getRows();
      trs.sort(function (a, b) {
        var va = a.children[idx].textContent.trim();
        var vb = b.children[idx].textContent.trim();
        if (col === 'words') {
          var na = parseInt(va.replace(/,/g, ''), 10) || 0;
          var nb = parseInt(vb.replace(/,/g, ''), 10) || 0;
          return currentSortDir === 'asc' ? na - nb : nb - na;
        }
        return currentSortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
      });

      trs.forEach(function (tr) { tbody.appendChild(tr); });

      if (mobileList) {
        var cardMap = {};
        getCards().forEach(function (c) {
          cardMap[c.getAttribute('data-url')] = c;
        });
        trs.forEach(function (tr) {
          var card = cardMap[tr.getAttribute('data-url')];
          if (card) mobileList.appendChild(card);
        });
      }

      currentPage = 1;
      renderIndex();
    }

    sortHeaders.forEach(function (th) {
      th.addEventListener('click', function () {
        sortByHeader(th);
      });
      th.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          sortByHeader(th);
        }
      });
    });

    renderIndex();
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
    } catch (e) {}
    document.body.removeChild(ta);
  }

  function initCopyButtons() {
    document.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest('.usg-copy-btn');
      if (!btn) return;
      var block = btn.closest('.usg-codeblock');
      if (!block) return;
      var codeEl = block.querySelector('.usg-codeblock-pre code');
      if (!codeEl) return;

      var text = codeEl.textContent || '';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(function () {
          fallbackCopy(text);
        });
      } else {
        fallbackCopy(text);
      }

      var label = btn.querySelector('.usg-copy-label');
      if (label) {
        label.textContent = 'COPIED';
        if (btn._copyTimer) clearTimeout(btn._copyTimer);
        btn._copyTimer = setTimeout(function () {
          label.textContent = 'COPY';
        }, 1600);
      }
    });
  }

  initThemeToggle();
  initWritingIndex();
  initCopyButtons();
})();
