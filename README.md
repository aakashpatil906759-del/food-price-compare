# FoodPriceCompare

Compare live food prices across **Burger King Direct**, **Swiggy**, and **Zomato** with full bill breakdown and savings calculation.

## Features

- **Fuse.js Fuzzy Search**: Search and select food items (e.g. Burger King Whopper & Fries) or combine multiple items into an order tray.
- **Persistent Playwright Browser Context (`./browser-profile`)**: Launches Chromium with a persistent user profile and intercepts network JSON responses (`page.on('response')`) across Burger King Direct, Swiggy, and Zomato.
- **Full Bill Calculation**: Computes `itemPrice + deliveryFee + packagingFee + platformFee + 5% GST - coupons` for each platform.
- **Winner & Savings Modal**: Pops up a modal highlighting the cheapest platform, exact savings, and direct redirect buttons to each platform.
- **Tailwind CSS Frontend**: Responsive dark-mode UI served by Express.

## Setup

```bash
npm install
npx playwright install chromium
npm start
```

Open `http://localhost:3000` in your browser.
