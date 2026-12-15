const path = require('path');
const express = require('express');
const session = require('express-session');
const nextLaunchWindow = require('./data/launch-window');
const store = require('./db/database');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: false }));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'orbital-grove-dev-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, maxAge: 1000 * 60 * 60 * 24 }
  })
);

// Prices are stored in cents, so 240000 comes out as $2,400.00.
function money(cents) {
  return '$' + (cents / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

// No cents, for the card prices on the Collection page.
function moneyShort(cents) {
  return '$' + Math.round(cents / 100).toLocaleString('en-US');
}

// Locals every template needs: launch dates, who is signed in, crate count,
// and any message left behind by a redirect.
app.use((req, res, next) => {
  Object.assign(res.locals, nextLaunchWindow());

  const user = req.session.userId ? store.findUserById(req.session.userId) : null;
  res.locals.currentUser = user;
  res.locals.cartCount = user ? store.cartCount(user.id) : 0;
  res.locals.money = money;
  res.locals.moneyShort = moneyShort;

  res.locals.notice = req.session.notice || null;
  res.locals.formError = req.session.formError || null;
  delete req.session.notice;
  delete req.session.formError;

  next();
});

// Remembers where they were headed so login can send them back.
function requireLogin(req, res, next) {
  if (!req.session.userId) {
    req.session.notice = 'Please sign in to continue.';
    req.session.returnTo = req.originalUrl;
    return res.redirect('/login.html');
  }
  next();
}

// ---------- plain pages ----------

const staticPages = ['index', 'origin'];

for (const page of staticPages) {
  app.get('/' + page + '.html', (req, res) => res.render(page));
}

app.get('/', (req, res) => res.render('index'));

app.get('/shop.html', (req, res) => {
  res.render('shop', { products: store.allProducts() });
});

// ---------- product pages ----------

// One template each, since the copy and specs differ. Price and slug come
// from the database.
const productPages = [
  'meteorite-orange',
  'cold-pressed-juice',
  'collector-case',
  'estate-crate',
  'monthly-vault'
];

for (const slug of productPages) {
  app.get('/products/' + slug + '.html', (req, res) => {
    res.render('products/' + slug, { product: store.findProductBySlug(slug) });
  });
}

// ---------- register ----------

app.get('/register.html', (req, res) => {
  if (req.session.userId) {
    return res.redirect('/profile.html');
  }
  res.render('register');
});

app.post('/register', (req, res) => {
  const first = (req.body.first || '').trim();
  const last = (req.body.last || '').trim();
  const email = (req.body.email || '').trim();
  const password = req.body.password || '';

  if (!first || !last || !email || !password) {
    req.session.formError = 'Please fill in every field.';
    return res.redirect('/register.html');
  }

  if (password.length < 8) {
    req.session.formError = 'Password must be at least 8 characters.';
    return res.redirect('/register.html');
  }

  if (store.findUserByEmail(email)) {
    req.session.formError = 'That email already has an account. Try signing in.';
    return res.redirect('/register.html');
  }

  const user = store.createUser(first, last, email, password);
  req.session.userId = user.id;
  req.session.notice = 'Welcome aboard, ' + user.first_name + '.';
  res.redirect('/profile.html');
});

// ---------- login and logout ----------

app.get('/login.html', (req, res) => {
  if (req.session.userId) {
    return res.redirect('/profile.html');
  }
  res.render('login');
});

app.post('/login', (req, res) => {
  const email = (req.body.email || '').trim();
  const password = req.body.password || '';

  const user = store.verifyLogin(email, password);
  if (!user) {
    req.session.formError = 'That email and password do not match an account.';
    return res.redirect('/login.html');
  }

  const goTo = req.session.returnTo || '/profile.html';
  delete req.session.returnTo;

  req.session.userId = user.id;
  req.session.notice = 'Signed in as ' + user.first_name + '.';
  res.redirect(goTo);
});

app.post('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login.html'));
});

// ---------- profile ----------

app.get('/profile.html', requireLogin, (req, res) => {
  const user = store.findUserById(req.session.userId);
  res.render('profile', {
    user,
    items: store.getCart(user.id),
    totalCents: store.cartTotalCents(user.id)
  });
});

// ---------- crate ----------

app.get('/crate.html', requireLogin, (req, res) => {
  const userId = req.session.userId;
  res.render('crate', {
    items: store.getCart(userId),
    totalCents: store.cartTotalCents(userId)
  });
});

app.post('/cart/add', requireLogin, (req, res) => {
  const product = store.findProductBySlug(req.body.slug);
  if (!product) {
    req.session.notice = 'That product does not exist.';
    return res.redirect('/shop.html');
  }

  const quantity = Math.max(1, parseInt(req.body.quantity, 10) || 1);
  store.addToCart(req.session.userId, product.id, quantity);
  req.session.notice = product.name + ' added to your crate.';
  res.redirect('/crate.html');
});

app.post('/cart/update', requireLogin, (req, res) => {
  const product = store.findProductBySlug(req.body.slug);
  if (product) {
    store.setQuantity(
      req.session.userId,
      product.id,
      parseInt(req.body.quantity, 10) || 0
    );
  }
  res.redirect('/crate.html');
});

app.post('/cart/remove', requireLogin, (req, res) => {
  const product = store.findProductBySlug(req.body.slug);
  if (product) {
    store.removeFromCart(req.session.userId, product.id);
    req.session.notice = product.name + ' removed from your crate.';
  }
  res.redirect('/crate.html');
});

app.post('/cart/clear', requireLogin, (req, res) => {
  store.clearCart(req.session.userId);
  req.session.notice = 'Your crate is empty.';
  res.redirect('/crate.html');
});

// ---------- static files and 404 ----------

// CSS and images. Below the routes so pages render from the templates, not
// from an older copy in public/.
app.use(express.static(path.join(__dirname, 'public')));

app.use((req, res) => {
  res.status(404).render('404');
});

app.listen(PORT, () => {
  console.log('Orbital Grove running at http://localhost:' + PORT);
});
