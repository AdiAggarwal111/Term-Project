const fs = require('fs');
const path = require('path');
const pug = require('pug');

const viewsDir = path.join(__dirname, 'views');
const publicDir = path.join(__dirname, 'public');

const pages = [
  'index.pug',
  'origin.pug',
  'shop.pug',
  'login.pug',
  'register.pug',
  'profile.pug',
  'crate.pug',
  '404.pug',
  'products/meteorite-orange.pug',
  'products/cold-pressed-juice.pug',
  'products/collector-case.pug',
  'products/estate-crate.pug',
  'products/monthly-vault.pug'
];

for (const file of pages) {
  const html = pug.renderFile(path.join(viewsDir, file), { pretty: true });
  const outPath = path.join(publicDir, file.replace('.pug', '.html'));
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html, 'utf-8');
}

console.log('Compiled', pages.length, 'Pug templates into /public.');
