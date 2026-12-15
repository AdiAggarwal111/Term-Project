const fs = require('fs');
const path = require('path');
const pug = require('pug');
const nextLaunchWindow = require('./data/launch-window');
const store = require('./db/database');

const viewsDir = path.join(__dirname, 'views');
const publicDir = path.join(__dirname, 'public');

function money(cents) {
  return '$' + (cents / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function moneyShort(cents) {
  return '$' + Math.round(cents / 100).toLocaleString('en-US');
}

// Profile and crate are left out. Both need a signed in user now.
const pages = [
  'index.pug',
  'origin.pug',
  'shop.pug',
  'login.pug',
  'register.pug',
  '404.pug',
  'products/meteorite-orange.pug',
  'products/cold-pressed-juice.pug',
  'products/collector-case.pug',
  'products/estate-crate.pug',
  'products/monthly-vault.pug'
];

// What a visitor who is not signed in would see.
const base = {
  pretty: true,
  currentUser: null,
  cartCount: 0,
  notice: null,
  formError: null,
  money,
  moneyShort,
  products: store.allProducts(),
  ...nextLaunchWindow()
};

for (const file of pages) {
  const slug = path.basename(file, '.pug');
  const locals = { ...base, product: store.findProductBySlug(slug) };

  const html = pug.renderFile(path.join(viewsDir, file), locals);
  const outPath = path.join(publicDir, file.replace('.pug', '.html'));
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html, 'utf-8');
}

// Clear the old placeholder copies so nothing stale gets served.
for (const stale of ['profile.html', 'crate.html']) {
  const target = path.join(publicDir, stale);
  if (fs.existsSync(target)) {
    fs.unlinkSync(target);
  }
}

console.log('Compiled', pages.length, 'Pug templates into /public.');
