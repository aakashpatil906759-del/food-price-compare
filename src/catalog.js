import Fuse from 'fuse.js';

/**
 * Curated food catalog with Burger King items (Whopper, Fries, Combos, etc.)
 * and baseline platform pricing used when live network interception is blocked
 * or delivery location is not yet configured in ./browser-profile.
 */
export const FOOD_CATALOG = [
  {
    id: 'bk-veg-whopper',
    name: 'Veg Whopper',
    restaurant: 'Burger King',
    category: 'Burgers',
    description: 'Signature flame-grilled veg patty, fresh lettuce, tomatoes, onions, and creamy mayo.',
    tags: ['burger', 'whopper', 'veg', 'burger king'],
    platforms: {
      burgerking: {
        itemPrice: 179,
        deliveryFee: 25,
        packagingFee: 15,
        platformFee: 0,
        coupon: { code: 'BKDIRECT40', discount: 40, label: 'Flat ₹40 off on BK Direct' },
        url: 'https://www.burgerking.in/product/veg-whopper'
      },
      swiggy: {
        itemPrice: 199,
        deliveryFee: 39,
        packagingFee: 20,
        platformFee: 10,
        coupon: { code: 'SWIGGYIT', discount: 35, label: '₹35 off above ₹159' },
        url: 'https://www.swiggy.com/search?query=Burger%20King%20Veg%20Whopper'
      },
      zomato: {
        itemPrice: 199,
        deliveryFee: 35,
        packagingFee: 22,
        platformFee: 10,
        coupon: { code: 'ZOMBK30', discount: 30, label: '₹30 off with ZOMBK30' },
        url: 'https://www.zomato.com/search?q=Burger%20King%20Veg%20Whopper'
      }
    }
  },
  {
    id: 'bk-chicken-whopper',
    name: 'Crispy Chicken Whopper',
    restaurant: 'Burger King',
    category: 'Burgers',
    description: 'Crispy chicken patty with smoky sauce, crunchy lettuce, tomatoes, and pickles.',
    tags: ['burger', 'whopper', 'chicken', 'non-veg', 'burger king'],
    platforms: {
      burgerking: {
        itemPrice: 219,
        deliveryFee: 25,
        packagingFee: 15,
        platformFee: 0,
        coupon: { code: 'BKDIRECT50', discount: 50, label: 'Flat ₹50 off on BK App/Web' },
        url: 'https://www.burgerking.in/product/chicken-whopper'
      },
      swiggy: {
        itemPrice: 239,
        deliveryFee: 39,
        packagingFee: 20,
        platformFee: 10,
        coupon: { code: 'PARTY40', discount: 40, label: '₹40 off on orders above ₹199' },
        url: 'https://www.swiggy.com/search?query=Burger%20King%20Chicken%20Whopper'
      },
      zomato: {
        itemPrice: 239,
        deliveryFee: 35,
        packagingFee: 25,
        platformFee: 10,
        coupon: { code: 'TRYNEW', discount: 45, label: '₹45 off with TRYNEW' },
        url: 'https://www.zomato.com/search?q=Burger%20King%20Chicken%20Whopper'
      }
    }
  },
  {
    id: 'bk-whopper-fries-meal',
    name: 'Burger King Whopper & Fries Meal',
    restaurant: 'Burger King',
    category: 'Combos',
    description: 'Classic Whopper paired with King Fries (Medium) and a chilled Pepsi.',
    tags: ['whopper', 'fries', 'meal', 'combo', 'burger king'],
    platforms: {
      burgerking: {
        itemPrice: 299,
        deliveryFee: 0,
        packagingFee: 20,
        platformFee: 0,
        coupon: { code: 'KINGMEAL60', discount: 60, label: 'Free delivery + ₹60 off combo' },
        url: 'https://www.burgerking.in/menu/whopper-meals'
      },
      swiggy: {
        itemPrice: 339,
        deliveryFee: 39,
        packagingFee: 25,
        platformFee: 10,
        coupon: { code: 'COMBO50', discount: 50, label: '₹50 off on Burger King combos' },
        url: 'https://www.swiggy.com/search?query=Burger%20King%20Whopper%20Fries%20Meal'
      },
      zomato: {
        itemPrice: 329,
        deliveryFee: 35,
        packagingFee: 28,
        platformFee: 10,
        coupon: { code: 'ZOMMEAL40', discount: 40, label: '₹40 off on meals' },
        url: 'https://www.zomato.com/search?q=Burger%20King%20Whopper%20Fries'
      }
    }
  },
  {
    id: 'bk-king-fries',
    name: 'King Peri Peri Fries (Medium)',
    restaurant: 'Burger King',
    category: 'Sides',
    description: 'Golden crispy potato fries tossed in zesty peri peri spice mix.',
    tags: ['fries', 'peri peri', 'sides', 'snacks', 'burger king'],
    platforms: {
      burgerking: {
        itemPrice: 119,
        deliveryFee: 25,
        packagingFee: 10,
        platformFee: 0,
        coupon: { code: 'BKFRIES15', discount: 15, label: '₹15 off sides' },
        url: 'https://www.burgerking.in/menu/sides'
      },
      swiggy: {
        itemPrice: 135,
        deliveryFee: 39,
        packagingFee: 15,
        platformFee: 10,
        coupon: { code: 'SNACK20', discount: 20, label: '₹20 off snacks' },
        url: 'https://www.swiggy.com/search?query=Burger%20King%20Peri%20Peri%20Fries'
      },
      zomato: {
        itemPrice: 129,
        deliveryFee: 35,
        packagingFee: 18,
        platformFee: 10,
        coupon: { code: 'ZOMFRIES10', discount: 10, label: '₹10 off sides' },
        url: 'https://www.zomato.com/search?q=Burger%20King%20Fries'
      }
    }
  },
  {
    id: 'bk-crispy-veg-double',
    name: 'Crispy Veg Double Patty Burger',
    restaurant: 'Burger King',
    category: 'Burgers',
    description: 'Double crispy vegetable patties with signature sauce and sliced onions.',
    tags: ['burger', 'crispy veg', 'double patty', 'veg', 'burger king'],
    platforms: {
      burgerking: {
        itemPrice: 109,
        deliveryFee: 25,
        packagingFee: 12,
        platformFee: 0,
        coupon: { code: 'BK20', discount: 20, label: '₹20 off on BK Direct' },
        url: 'https://www.burgerking.in/menu/burgers'
      },
      swiggy: {
        itemPrice: 125,
        deliveryFee: 39,
        packagingFee: 15,
        platformFee: 10,
        coupon: { code: 'SWIGGY15', discount: 15, label: '₹15 off' },
        url: 'https://www.swiggy.com/search?query=Burger%20King%20Crispy%20Veg%20Double'
      },
      zomato: {
        itemPrice: 119,
        deliveryFee: 35,
        packagingFee: 16,
        platformFee: 10,
        coupon: { code: 'ZOM20', discount: 20, label: '₹20 off' },
        url: 'https://www.zomato.com/search?q=Burger%20King%20Crispy%20Veg'
      }
    }
  },
  {
    id: 'bk-chocolate-thick-shake',
    name: 'Belgian Chocolate Thick Shake',
    restaurant: 'Burger King',
    category: 'Beverages',
    description: 'Rich and creamy Belgian chocolate shake topped with cocoa drizzle.',
    tags: ['shake', 'chocolate', 'beverage', 'dessert', 'burger king'],
    platforms: {
      burgerking: {
        itemPrice: 149,
        deliveryFee: 25,
        packagingFee: 15,
        platformFee: 0,
        coupon: { code: 'SHAKE25', discount: 25, label: '₹25 off beverages' },
        url: 'https://www.burgerking.in/menu/beverages'
      },
      swiggy: {
        itemPrice: 169,
        deliveryFee: 39,
        packagingFee: 20,
        platformFee: 10,
        coupon: { code: 'SIP20', discount: 20, label: '₹20 off shakes' },
        url: 'https://www.swiggy.com/search?query=Burger%20King%20Chocolate%20Shake'
      },
      zomato: {
        itemPrice: 165,
        deliveryFee: 35,
        packagingFee: 20,
        platformFee: 10,
        coupon: { code: 'ZOMSHAKE20', discount: 20, label: '₹20 off' },
        url: 'https://www.zomato.com/search?q=Burger%20King%20Chocolate%20Shake'
      }
    }
  }
];

const catalogFuse = new Fuse(FOOD_CATALOG, {
  keys: [
    { name: 'name', weight: 0.5 },
    { name: 'tags', weight: 0.3 },
    { name: 'category', weight: 0.1 },
    { name: 'description', weight: 0.1 }
  ],
  threshold: 0.45,
  includeScore: true
});

/**
 * Search the food catalog using Fuse.js fuzzy matching.
 * @param {string} query
 */
export function searchCatalog(query = '') {
  const trimmed = String(query).trim();
  if (!trimmed) {
    return FOOD_CATALOG;
  }
  return catalogFuse.search(trimmed).map((r) => r.item);
}

/**
 * Find the closest catalog item for a custom search string.
 * @param {string} query
 */
export function findBestCatalogMatch(query) {
  const results = searchCatalog(query);
  return results[0] || FOOD_CATALOG[0];
}
