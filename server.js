import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  FOOD_CATALOG,
  searchCatalog,
  findBestCatalogMatch
} from './src/catalog.js';
import {
  calculatePlatformBill,
  summarizeComparison,
  round2
} from './src/calculator.js';
import {
  fetchLivePricesWithPlaywright,
  openBrowserProfileSetup
} from './src/scraper.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/items', (req, res) => {
  const query = req.query.q ? String(req.query.q) : '';
  const items = searchCatalog(query);
  res.json({ items, total: items.length });
});

/**
 * Compare prices for one or more selected food items across Burger King Direct, Swiggy, and Zomato.
 * Body: { items: [{ id?: string, name: string, quantity?: number }], useLivePlaywright?: boolean }
 */
app.post('/api/compare', async (req, res) => {
  try {
    const requestedItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const useLivePlaywright = req.body?.useLivePlaywright !== false;

    if (requestedItems.length === 0) {
      return res.status(400).json({ error: 'Please select or search at least one food item.' });
    }

    // Resolve each item against catalog via Fuse.js
    const resolvedItems = requestedItems.map((entry) => {
      const qty = Math.max(1, Math.min(20, Number(entry.quantity) || 1));
      const catalogItem =
        FOOD_CATALOG.find((c) => c.id === entry.id) ||
        findBestCatalogMatch(entry.name || '');
      return { catalogItem, quantity: qty, requestedName: entry.name || catalogItem.name };
    });

    const primaryQuery = resolvedItems
      .map((r) => r.requestedName)
      .join(' + ');

    // Run Playwright persistent-context network JSON interception for the primary item
    let liveResults = {};
    if (useLivePlaywright) {
      liveResults = await fetchLivePricesWithPlaywright(
        resolvedItems[0].requestedName,
        { timeoutMs: 8000, headless: true }
      );
    }

    const platformIds = ['burgerking', 'swiggy', 'zomato'];
    const bills = platformIds.map((platformId) => {
      // Sum item prices across all selected items
      let totalItemPrice = 0;
      let maxDelivery = 0;
      let totalPackaging = 0;
      let maxPlatformFee = 0;
      let bestCoupon = null;
      let redirectUrl = '';

      for (const { catalogItem, quantity } of resolvedItems) {
        const pData = catalogItem.platforms[platformId];
        totalItemPrice += pData.itemPrice * quantity;
        maxDelivery = Math.max(maxDelivery, pData.deliveryFee);
        totalPackaging += pData.packagingFee * quantity;
        maxPlatformFee = Math.max(maxPlatformFee, pData.platformFee);
        if (!bestCoupon || (pData.coupon?.discount || 0) > bestCoupon.discount) {
          bestCoupon = pData.coupon;
        }
        if (!redirectUrl) {
          redirectUrl = pData.url;
        }
      }

      // Apply live intercepted price for the primary item if Playwright caught it
      const liveInfo = liveResults[platformId];
      let source = 'estimated';
      let note = liveInfo?.reason || 'Estimated baseline prices';
      let matchedItemName = resolvedItems.map((r) => `${r.quantity}x ${r.catalogItem.name}`).join(', ');

      if (liveInfo?.live && Number.isFinite(liveInfo.itemPrice)) {
        const firstQty = resolvedItems[0].quantity;
        const restPrice = totalItemPrice - resolvedItems[0].catalogItem.platforms[platformId].itemPrice * firstQty;
        totalItemPrice = round2(liveInfo.itemPrice * firstQty + restPrice);
        source = 'live';
        note = `Live JSON intercepted (${liveInfo.interceptedEndpoints} API responses)`;
        matchedItemName = liveInfo.matchedItemName;
        if (liveInfo.url) redirectUrl = liveInfo.url;
      }

      return calculatePlatformBill({
        platformId,
        itemPrice: totalItemPrice,
        deliveryFee: maxDelivery,
        packagingFee: totalPackaging,
        platformFee: maxPlatformFee,
        coupon: bestCoupon,
        url: redirectUrl,
        source,
        note,
        matchedItemName
      });
    });

    const summary = summarizeComparison(bills);

    res.json({
      query: primaryQuery,
      items: resolvedItems.map((r) => ({
        id: r.catalogItem.id,
        name: r.catalogItem.name,
        quantity: r.quantity
      })),
      summary,
      checkedAt: new Date().toISOString()
    });
  } catch (err) {
    console.error('Comparison error:', err);
    res.status(500).json({ error: 'Failed to compare food prices.', details: err.message });
  }
});

app.post('/api/browser/setup', async (_req, res) => {
  try {
    const info = await openBrowserProfileSetup();
    res.json({
      message: 'Browser profile window opened. Set your location/login on each tab, then close the window.',
      ...info
    });
  } catch (err) {
    res.status(500).json({ error: 'Could not launch headful browser setup.', details: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Food Price Compare running at http://localhost:${PORT}`);
});
