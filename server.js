const express = require('express');
const path = require('path');
const nextLaunchWindow = require('./data/launch-window');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'views'));

// Work out the launch window dates fresh on every request so they never
// fall into the past. Every template can read them.
app.use((req, res, next) => {
  Object.assign(res.locals, nextLaunchWindow());
  next();
});

// Every page on the site. build.js uses this same list.
const pages = [
  'index',
  'origin',
  'shop',
  'login',
  'register',
  'profile',
  'crate',
  'products/meteorite-orange',
  'products/cold-pressed-juice',
  'products/collector-case',
  'products/estate-crate',
  'products/monthly-vault'
];

// Render straight from the Pug templates, so a change in views/ shows up on refresh
// instead of waiting for a rebuild. Each template sets its own title and basePath.
for (const page of pages) {
  app.get('/' + page + '.html', (req, res) => {
    res.render(page);
  });
}

app.get('/', (req, res) => {
  res.render('index');
});

// CSS and images
app.use(express.static(path.join(__dirname, 'public')));

// Has to stay last so it only runs when nothing above matched
app.use((req, res) => {
  res.status(404).render('404');
});

app.listen(PORT, () => {
  console.log('Orbital Grove running at http://localhost:' + PORT);
});
