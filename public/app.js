const state = {
  catalog: [],
  tray: [],
  activeCategory: 'All',
  lastComparison: null
};

const els = {
  searchInput: document.getElementById('searchInput'),
  catalogGrid: document.getElementById('catalogGrid'),
  categoryPills: document.getElementById('categoryPills'),
  trayList: document.getElementById('trayList'),
  trayCount: document.getElementById('trayCount'),
  compareBtn: document.getElementById('compareBtn'),
  clearTrayBtn: document.getElementById('clearTrayBtn'),
  liveFetchToggle: document.getElementById('liveFetchToggle'),
  setupProfileBtn: document.getElementById('setupProfileBtn'),
  statusBanner: document.getElementById('statusBanner'),
  statusText: document.getElementById('statusText'),
  resultsSection: document.getElementById('resultsSection'),
  resultsSubtitle: document.getElementById('resultsSubtitle'),
  platformCards: document.getElementById('platformCards'),
  openWinnerModalBtn: document.getElementById('openWinnerModalBtn'),
  winnerModal: document.getElementById('winnerModal'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  modalTitle: document.getElementById('modalTitle'),
  modalSubtitle: document.getElementById('modalSubtitle'),
  modalBestTotal: document.getElementById('modalBestTotal'),
  modalSavings: document.getElementById('modalSavings'),
  modalComparisonList: document.getElementById('modalComparisonList'),
  modalPrimaryRedirect: document.getElementById('modalPrimaryRedirect'),
  modalPrimaryRedirectText: document.getElementById('modalPrimaryRedirectText'),
  modalOtherRedirects: document.getElementById('modalOtherRedirects')
};

function formatINR(amount) {
  return `₹${Number(amount).toFixed(2).replace(/\.00$/, '')}`;
}

async function fetchCatalog(query = '') {
  const res = await fetch(`/api/items?q=${encodeURIComponent(query)}`);
  const data = await res.json();
  state.catalog = data.items || [];
  renderCatalog();
}

function renderCatalog() {
  const filtered =
    state.activeCategory === 'All'
      ? state.catalog
      : state.catalog.filter((item) => item.category === state.activeCategory);

  if (!filtered.length) {
    els.catalogGrid.innerHTML = `
      <div class="col-span-full text-center py-8 text-sm text-slate-500 border border-dashed border-slate-800 rounded-xl">
        No matching food items found. Try "Whopper", "Fries", or "Shake".
      </div>
    `;
    return;
  }

  els.catalogGrid.innerHTML = filtered
    .map((item) => {
      const inTray = state.tray.find((t) => t.id === item.id);
      const minPrice = Math.min(
        item.platforms.burgerking.itemPrice,
        item.platforms.swiggy.itemPrice,
        item.platforms.zomato.itemPrice
      );
      return `
        <div class="rounded-xl bg-slate-950/80 border border-slate-800 hover:border-slate-700 p-4 flex flex-col justify-between gap-3 transition">
          <div class="space-y-1.5">
            <div class="flex items-start justify-between gap-2">
              <h3 class="font-semibold text-sm text-white leading-snug">${item.name}</h3>
              <span class="shrink-0 text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                ${item.category}
              </span>
            </div>
            <p class="text-xs text-slate-400 line-clamp-2">${item.description}</p>
          </div>
          <div class="flex items-center justify-between pt-2 border-t border-slate-800/80">
            <span class="text-xs text-slate-400">From <strong class="text-amber-400 text-sm">${formatINR(minPrice)}</strong></span>
            <button
              type="button"
              data-add-id="${item.id}"
              class="px-3 py-1.5 rounded-lg text-xs font-semibold ${
                inTray
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/40'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
              } transition"
            >
              ${inTray ? `Added (${inTray.quantity}) +` : '+ Add'}
            </button>
          </div>
        </div>
      `;
    })
    .join('');

  els.catalogGrid.querySelectorAll('[data-add-id]').forEach((btn) => {
    btn.addEventListener('click', () => addToTray(btn.getAttribute('data-add-id')));
  });
}

function addToTray(itemId) {
  const item = state.catalog.find((c) => c.id === itemId);
  if (!item) return;

  const existing = state.tray.find((t) => t.id === itemId);
  if (existing) {
    existing.quantity += 1;
  } else {
    state.tray.push({ id: item.id, name: item.name, quantity: 1 });
  }
  renderTray();
  renderCatalog();
}

function updateTrayQty(itemId, delta) {
  const idx = state.tray.findIndex((t) => t.id === itemId);
  if (idx === -1) return;
  state.tray[idx].quantity += delta;
  if (state.tray[idx].quantity <= 0) {
    state.tray.splice(idx, 1);
  }
  renderTray();
  renderCatalog();
}

function renderTray() {
  const totalUnits = state.tray.reduce((sum, item) => sum + item.quantity, 0);
  els.trayCount.textContent = `${totalUnits} ${totalUnits === 1 ? 'item' : 'items'}`;
  els.compareBtn.disabled = state.tray.length === 0;

  if (!state.tray.length) {
    els.trayList.innerHTML = `
      <p class="text-sm text-slate-500 py-8 text-center border border-dashed border-slate-800 rounded-xl">
        Select items from the menu to compare live prices across platforms.
      </p>
    `;
    return;
  }

  els.trayList.innerHTML = state.tray
    .map(
      (item) => `
      <div class="flex items-center justify-between gap-2 rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5">
        <span class="text-xs sm:text-sm font-medium text-slate-200 truncate">${item.name}</span>
        <div class="flex items-center gap-1.5 shrink-0">
          <button data-qty-id="${item.id}" data-delta="-1" class="w-6 h-6 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-bold">−</button>
          <span class="w-5 text-center text-xs font-semibold">${item.quantity}</span>
          <button data-qty-id="${item.id}" data-delta="1" class="w-6 h-6 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-bold">+</button>
        </div>
      </div>
    `
    )
    .join('');

  els.trayList.querySelectorAll('[data-qty-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      updateTrayQty(
        btn.getAttribute('data-qty-id'),
        Number(btn.getAttribute('data-delta'))
      );
    });
  });
}

async function runComparison() {
  if (!state.tray.length) return;

  const useLivePlaywright = els.liveFetchToggle.checked;
  els.compareBtn.disabled = true;
  els.statusBanner.classList.remove('hidden');
  els.statusText.textContent = useLivePlaywright
    ? 'Launching persistent Playwright browser (./browser-profile) & intercepting JSON APIs across Burger King, Swiggy, and Zomato...'
    : 'Calculating full bill breakdown across Burger King Direct, Swiggy, and Zomato...';

  try {
    const res = await fetch('/api/compare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: state.tray,
        useLivePlaywright
      })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Comparison failed');
    }

    state.lastComparison = data;
    renderComparisonResults(data);
    openWinnerModal(data);
  } catch (err) {
    alert(`Error: ${err.message}`);
  } finally {
    els.compareBtn.disabled = state.tray.length === 0;
    els.statusBanner.classList.add('hidden');
  }
}

function renderComparisonResults(data) {
  const { summary, query } = data;
  els.resultsSection.classList.remove('hidden');
  els.resultsSubtitle.textContent = `Comparing "${query}" • Cheapest: ${summary.cheapestPlatformName} (${formatINR(summary.cheapestTotal)})`;

  els.platformCards.innerHTML = summary.ranked
    .map((platform, idx) => {
      const isWinner = idx === 0;
      const b = platform.breakdown;
      return `
        <div class="rounded-2xl border ${
          isWinner
            ? 'border-emerald-500/60 bg-slate-900 shadow-xl shadow-emerald-500/10'
            : 'border-slate-800 bg-slate-900/70'
        } p-5 flex flex-col justify-between space-y-4">
          <div class="space-y-3">
            <div class="flex items-start justify-between gap-2">
              <div>
                <div class="flex items-center gap-2">
                  <span class="w-2.5 h-2.5 rounded-full" style="background-color: ${platform.brandColor}"></span>
                  <h3 class="font-bold text-base text-white">${platform.platformName}</h3>
                </div>
                <p class="text-[11px] text-slate-400 mt-0.5">${platform.note}</p>
              </div>
              <div class="flex flex-col items-end gap-1">
                ${
                  isWinner
                    ? '<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">CHEAPEST</span>'
                    : ''
                }
                <span class="px-2 py-0.5 rounded-full text-[10px] font-medium ${
                  platform.source === 'live'
                    ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                    : 'bg-slate-800 text-slate-400'
                }">
                  ${platform.source === 'live' ? 'Live JSON' : 'Estimated'}
                </span>
              </div>
            </div>

            <!-- Bill Breakdown -->
            <div class="space-y-2 text-xs sm:text-sm pt-3 border-t border-slate-800">
              <div class="flex justify-between text-slate-300">
                <span>Item Price</span>
                <span>${formatINR(b.itemPrice)}</span>
              </div>
              <div class="flex justify-between text-slate-400">
                <span>Delivery Fee</span>
                <span>${b.deliveryFee === 0 ? '<span class="text-emerald-400">FREE</span>' : formatINR(b.deliveryFee)}</span>
              </div>
              <div class="flex justify-between text-slate-400">
                <span>Packaging Fee</span>
                <span>${formatINR(b.packagingFee)}</span>
              </div>
              <div class="flex justify-between text-slate-400">
                <span>Platform Fee</span>
                <span>${formatINR(b.platformFee)}</span>
              </div>
              <div class="flex justify-between text-slate-400">
                <span>GST (${b.gstRate})</span>
                <span>${formatINR(b.gst)}</span>
              </div>
              <div class="flex justify-between text-emerald-400">
                <span>Coupon ${b.couponCode ? `(${b.couponCode})` : ''}</span>
                <span>−${formatINR(b.couponDiscount)}</span>
              </div>
              <div class="flex justify-between items-center pt-2.5 border-t border-slate-800 font-bold text-base text-white">
                <span>Total Bill</span>
                <span class="${isWinner ? 'text-emerald-400 text-lg' : ''}">${formatINR(b.totalBill)}</span>
              </div>
            </div>
          </div>

          <a
            href="${platform.url}"
            target="_blank"
            rel="noopener noreferrer"
            class="w-full py-2.5 px-4 rounded-xl text-center text-xs sm:text-sm font-semibold transition ${
              isWinner
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
            }"
          >
            Go to ${platform.shortName} ↗
          </a>
        </div>
      `;
    })
    .join('');
}

function openWinnerModal(data) {
  const { summary, query } = data;
  const winner = summary.ranked[0];
  const others = summary.ranked.slice(1);

  els.modalTitle.textContent = `${summary.cheapestPlatformName} Wins!`;
  els.modalSubtitle.textContent = `Lowest full bill for "${query}" including delivery, packaging, platform fee, 5% GST & coupons.`;
  els.modalBestTotal.textContent = formatINR(summary.cheapestTotal);
  els.modalSavings.textContent = formatINR(summary.savingsVsHighest);

  els.modalComparisonList.innerHTML = summary.ranked
    .map((p, idx) => {
      const diff = p.breakdown.totalBill - summary.cheapestTotal;
      return `
        <div class="flex items-center justify-between px-3.5 py-2 rounded-xl ${
          idx === 0
            ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
            : 'bg-slate-950/60 border border-slate-800 text-slate-300'
        }">
          <span class="font-medium">${idx === 0 ? '🏆 ' : ''}${p.platformName}</span>
          <span>
            <strong>${formatINR(p.breakdown.totalBill)}</strong>
            ${idx > 0 ? `<span class="text-xs text-rose-400 ml-1">(+${formatINR(diff)})</span>` : ''}
          </span>
        </div>
      `;
    })
    .join('');

  els.modalPrimaryRedirect.href = winner.url;
  els.modalPrimaryRedirectText.textContent = `Proceed to ${winner.platformName}`;

  els.modalOtherRedirects.innerHTML = others
    .map(
      (p) => `
      <a
        href="${p.url}"
        target="_blank"
        rel="noopener noreferrer"
        class="py-2.5 px-3 rounded-xl text-center text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
      >
        Open ${p.shortName} ↗
      </a>
    `
    )
    .join('');

  els.winnerModal.classList.remove('hidden');
  els.winnerModal.classList.add('flex');
}

function closeWinnerModal() {
  els.winnerModal.classList.add('hidden');
  els.winnerModal.classList.remove('flex');
}

// Event Listeners
let searchTimer = null;
els.searchInput.addEventListener('input', (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    fetchCatalog(e.target.value);
  }, 150);
});

els.categoryPills.querySelectorAll('.cat-pill').forEach((pill) => {
  pill.addEventListener('click', () => {
    state.activeCategory = pill.getAttribute('data-cat');
    els.categoryPills.querySelectorAll('.cat-pill').forEach((p) => {
      p.classList.remove('bg-amber-500', 'text-slate-950');
      p.classList.add('bg-slate-800', 'text-slate-300');
    });
    pill.classList.remove('bg-slate-800', 'text-slate-300');
    pill.classList.add('bg-amber-500', 'text-slate-950');
    renderCatalog();
  });
});

els.compareBtn.addEventListener('click', runComparison);
els.clearTrayBtn.addEventListener('click', () => {
  state.tray = [];
  renderTray();
  renderCatalog();
});

els.openWinnerModalBtn.addEventListener('click', () => {
  if (state.lastComparison) openWinnerModal(state.lastComparison);
});
els.closeModalBtn.addEventListener('click', closeWinnerModal);
els.winnerModal.addEventListener('click', (e) => {
  if (e.target === els.winnerModal) closeWinnerModal();
});

els.setupProfileBtn.addEventListener('click', async () => {
  try {
    const res = await fetch('/api/browser/setup', { method: 'POST' });
    const data = await res.json();
    alert(data.message || data.error);
  } catch (err) {
    alert(`Failed to launch browser profile: ${err.message}`);
  }
});

// Initial load: fetch catalog & pre-select Burger King Whopper & Fries Meal for instant demo
(async () => {
  await fetchCatalog('');
  const defaultMeal = state.catalog.find((i) => i.id === 'bk-whopper-fries-meal');
  if (defaultMeal) {
    addToTray(defaultMeal.id);
  }
})();
