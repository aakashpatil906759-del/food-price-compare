import path from 'node:path';
import { chromium } from 'playwright';
import Fuse from 'fuse.js';

const BROWSER_PROFILE_DIR = path.resolve(process.cwd(), 'browser-profile');

/**
 * Extract candidate { name, price } items recursively from arbitrary intercepted JSON payloads
 * returned by Burger King Direct, Swiggy, or Zomato APIs.
 */
function extractMenuCandidates(node, results = [], depth = 0) {
  if (!node || depth > 8 || results.length > 250) return results;

  if (Array.isArray(node)) {
    for (const entry of node) {
      extractMenuCandidates(entry, results, depth + 1);
    }
    return results;
  }

  if (typeof node === 'object') {
    // Common shapes in Swiggy (card.info), Zomato (item), and Burger King (productName/price)
    const name =
      node.name ||
      node.productName ||
      node.item_name ||
      node.title ||
      node.dishName;

    const rawPrice =
      node.price ??
      node.finalPrice ??
      node.defaultPrice ??
      node.displayPrice ??
      node.sellingPrice ??
      node.mrp;

    if (typeof name === 'string' && name.trim().length > 2 && rawPrice !== undefined) {
      let numericPrice = Number(rawPrice);
      if (Number.isFinite(numericPrice) && numericPrice > 0) {
        // Swiggy often encodes prices in paise (e.g. 19900 for ₹199)
        if (numericPrice >= 2000 && numericPrice % 100 === 0) {
          numericPrice = numericPrice / 100;
        }
        if (numericPrice >= 30 && numericPrice <= 5000) {
          results.push({ name: name.trim(), price: numericPrice });
        }
      }
    }

    for (const val of Object.values(node)) {
      if (val && typeof val === 'object') {
        extractMenuCandidates(val, results, depth + 1);
      }
    }
  }

  return results;
}

/**
 * Match the requested food query against intercepted live JSON items using Fuse.js.
 */
function fuzzyMatchInterceptedItem(candidates, query) {
  if (!candidates.length) return null;
  const fuse = new Fuse(candidates, {
    keys: ['name'],
    threshold: 0.45,
    includeScore: true
  });
  const hit = fuse.search(query)[0];
  return hit ? hit.item : null;
}

const PLATFORM_TARGETS = {
  burgerking: {
    buildUrl: (query) =>
      `https://www.burgerking.in/menu?search=${encodeURIComponent(query)}`,
    apiPattern: /burgerking|api|menu|product|cart/i
  },
  swiggy: {
    buildUrl: (query) =>
      `https://www.swiggy.com/search?query=${encodeURIComponent(query)}`,
    apiPattern: /dapi\/(restaurants|menu|search|cart)|swiggy\.com\/api/i
  },
  zomato: {
    buildUrl: (query) =>
      `https://www.zomato.com/search?q=${encodeURIComponent(query)}`,
    apiPattern: /webroutes|gw\/|api\/v|zomato\.com\/(webroutes|gw)/i
  }
};

/**
 * Fetch live prices across Burger King Direct, Swiggy, and Zomato using a persistent
 * Playwright browser context (./browser-profile) with network JSON interception.
 *
 * Never attempts to bypass CAPTCHAs or bot challenges; if a platform blocks or lacks
 * a saved location, returns { live: false, reason } so the caller can fall back cleanly.
 *
 * @param {string} query
 * @param {{ timeoutMs?: number, headless?: boolean }} [options]
 */
export async function fetchLivePricesWithPlaywright(query, options = {}) {
  const timeoutMs = options.timeoutMs ?? 9000;
  const headless = options.headless ?? true;

  let context = null;
  const results = {};

  try {
    context = await chromium.launchPersistentContext(BROWSER_PROFILE_DIR, {
      headless,
      viewport: { width: 1280, height: 800 },
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
    });

    await Promise.all(
      Object.entries(PLATFORM_TARGETS).map(async ([platformId, target]) => {
        const page = await context.newPage();
        const interceptedPayloads = [];

        const onResponse = async (response) => {
          try {
            const url = response.url();
            const contentType = response.headers()['content-type'] || '';
            if (
              response.status() === 200 &&
              contentType.includes('application/json') &&
              target.apiPattern.test(url)
            ) {
              const json = await response.json().catch(() => null);
              if (json) {
                interceptedPayloads.push({ url, json });
              }
            }
          } catch {
            // Ignore response parse errors on streaming/closed responses
          }
        };

        page.on('response', onResponse);

        try {
          await page.goto(target.buildUrl(query), {
            waitUntil: 'domcontentloaded',
            timeout: timeoutMs
          });
          // Allow XHR/fetch menu calls a short window to settle
          await page.waitForTimeout(2500);

          const candidates = [];
          for (const payload of interceptedPayloads) {
            extractMenuCandidates(payload.json, candidates);
          }

          const matched = fuzzyMatchInterceptedItem(candidates, query);
          if (matched) {
            results[platformId] = {
              live: true,
              matchedItemName: matched.name,
              itemPrice: matched.price,
              interceptedEndpoints: interceptedPayloads.length,
              url: target.buildUrl(query)
            };
          } else {
            results[platformId] = {
              live: false,
              interceptedEndpoints: interceptedPayloads.length,
              reason:
                interceptedPayloads.length > 0
                  ? 'No matching item in intercepted JSON; using estimated baseline'
                  : 'Location/login required or blocked by site; using estimated baseline',
              url: target.buildUrl(query)
            };
          }
        } catch (err) {
          results[platformId] = {
            live: false,
            interceptedEndpoints: interceptedPayloads.length,
            reason: `Live fetch timed out or unavailable (${err.message.slice(0, 80)})`,
            url: target.buildUrl(query)
          };
        } finally {
          page.off('response', onResponse);
          await page.close().catch(() => {});
        }
      })
    );
  } catch (err) {
    for (const platformId of Object.keys(PLATFORM_TARGETS)) {
      results[platformId] = {
        live: false,
        interceptedEndpoints: 0,
        reason: `Playwright context unavailable: ${err.message.slice(0, 80)}`,
        url: PLATFORM_TARGETS[platformId].buildUrl(query)
      };
    }
  } finally {
    if (context) {
      await context.close().catch(() => {});
    }
  }

  return results;
}

/**
 * Open a headful persistent browser session pointing to ./browser-profile so the user
 * can set their delivery address or sign in to Burger King, Swiggy, and Zomato.
 */
export async function openBrowserProfileSetup() {
  const context = await chromium.launchPersistentContext(BROWSER_PROFILE_DIR, {
    headless: false,
    viewport: { width: 1280, height: 800 }
  });
  const pages = await Promise.all([
    context.newPage(),
    context.newPage(),
    context.newPage()
  ]);
  await Promise.allSettled([
    pages[0].goto('https://www.burgerking.in/', { timeout: 15000 }),
    pages[1].goto('https://www.swiggy.com/', { timeout: 15000 }),
    pages[2].goto('https://www.zomato.com/', { timeout: 15000 })
  ]);
  // Leave context open for user interaction; it closes when user closes the window
  return { launched: true, profileDir: BROWSER_PROFILE_DIR };
}
