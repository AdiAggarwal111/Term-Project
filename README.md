# Term-Project

Our mission is to create a website that sells space oranges. Oranges. From Space. Two years ago, an asteroid crashed into Earth's core. Our team of researchers discovered the asteroid first and decided to harvest the seeds for our own space oranges. Our space oranges may be the key to saving the world.

As our team has worked together, the mission behind our cause has developed. We originally started out selling strictly space oranges, but our products have expanded to juices and tinctures. Some say the space oranges have healing properties, we have a lot of customer who use our products for holistic health purposes.

Visual Language(css color tokens): background, font family, radius, etc. Only five or six colors.

## Live site

https://orbital-grove-0q5f.onrender.com

Deployed on Render, which reads `render.yaml` for the build command, the start
command and the session secret, so there is nothing to configure by hand.

Two things about the free plan. The first visit after fifteen idle minutes
takes about a minute while the server wakes up, and the plan has no disk, so
any account or crate made on the live site is cleared whenever the server
restarts. Run the site locally for the sqlite3 checks below, since the hosted
copy has no shell and its database does not stick around.

## Running the site

You need Node.js 22 or newer, which you can check with `node -v`. Nothing else
has to be set up by hand, because the database file builds itself the first
time the server starts.

```
npm install
npm start
```

Then open http://localhost:3000

If port 3000 is already taken, start it somewhere else with
`PORT=3001 npm start`.

Express renders the Pug templates in `views/` on every request, so a change to
a template shows up as soon as you refresh.

### Sharing your own machine instead

To hand somebody a link to the copy running on your laptop, open a tunnel in a
second terminal while `npm start` is running:

```
ngrok http 3000
```

The database stays local that way, so the sqlite3 checks work while somebody
is browsing. The link only works while your machine is awake, the free plan
shows a one time warning page where the visitor clicks **Visit Site**, and the
address changes every time you restart ngrok.

## What the back end does

The site used to be templates only, so signing in always landed on the same
profile and the crate always said $2,400. Both are real now.

- **SQLite database** at `db/orbital-grove.db`, built from `db/schema.sql` the
  first time the server runs. It is not committed, so everyone gets a clean one.
- **Accounts.** Registering writes a row to `users` with the password stored as
  a bcrypt hash, never as plain text. Signing in checks the hash.
- **Sessions.** A signed cookie keeps you logged in. `/profile.html` and
  `/crate.html` redirect to the sign in page when nobody is signed in.
- **A cart per user.** Rows in `cart_items` belong to one user, so two people
  signed in on the same server never see each other's crate.
- **Totals from the database.** Prices are stored in whole cents and every
  subtotal and total is added up from the rows, so nothing is typed into a
  template.

### CRUD on the crate

| Action | Route | SQL |
| --- | --- | --- |
| Create | `POST /cart/add` | `INSERT INTO cart_items ... ON CONFLICT DO UPDATE` |
| Read | `GET /crate.html` | `SELECT` joining `cart_items`, `products`, `users` |
| Update | `POST /cart/update` | `UPDATE cart_items SET quantity = ?` |
| Delete | `POST /cart/remove` | `DELETE FROM cart_items WHERE ...` |

Adding a product that is already in the crate raises its quantity instead of
making a second row, because of the `UNIQUE (user_id, product_id)` constraint.

## Checking the database from the shell

With the server running, open the database in another terminal:

```
sqlite3 db/orbital-grove.db
```

There is a view called `cart_view` that joins the three tables, so one query
shows what any user has in their crate:

```sql
SELECT * FROM cart_view WHERE email = 'nina@example.com';
```

Other queries that are useful during a demo:

```sql
.tables
SELECT id, first_name, last_name, email FROM users;
SELECT slug, name, price_cents FROM products;
SELECT SUM(line_total) FROM cart_view WHERE email = 'nina@example.com';
```

Type `.quit` to leave the shell. Use `.headers on` and `.mode column` if you
want the output lined up.

## Database tables

```
users       id, first_name, last_name, email, password_hash, created_at
products    id, slug, name, category, description, price_cents, image
cart_items  id, user_id, product_id, quantity, added_at
cart_view   a view joining the three above for easy inspection
```

`cart_items.user_id` and `cart_items.product_id` are foreign keys, and
`PRAGMA foreign_keys = ON` is set so deleting a user clears their crate too.

## Folders

```
server.js          Express routes, sessions, and the 404 handler
build.js           compiles the public Pug templates into public/ as plain HTML
db/
  schema.sql       the tables, the index, and the cart view
  database.js      opens the database, seeds the products, all the queries
views/             Pug templates
  layout.pug       the shell every page extends
  products/        one template per product page
public/            everything the browser loads directly
  css/style.css    all of the CSS
  images/          product and hero artwork (SVG)
```

`npm run build` writes the pages that do not need an account into `public/` as
plain HTML. Profile and the crate are left out of that build on purpose, since
both need somebody signed in.

## Pages

| URL | Page | Sign in needed |
| --- | --- | --- |
| `/` | Home | no |
| `/shop.html` | The Collection | no |
| `/products/*.html` | The five product pages | no |
| `/origin.html` | Origin and nutrition | no |
| `/login.html` | Member sign in | no |
| `/register.html` | Request membership | no |
| `/profile.html` | Collector profile | yes |
| `/crate.html` | Crate and order summary | yes |
| anything else | 404 page | no |
