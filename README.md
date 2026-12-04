# Term-Project
Our mission is to create a website that sells space oranges. Oranges. From Space. Two years ago, an asteroid crashed into Earth's core. Our team of researchers discovered the asteroid first and decided to harvest the seeds for our own space oranges. Our space oranges may be the key to saving the world.

As our team has worked together, the mission behind our cause has developed. We originally started out selling strictly space oranges, but our products have expanded to juices and tinctures. Some say the space oranges have healing properties, we have a lot of customer who use our products for holistic health purposes.
Visual Language(css color tokens): background, font family, radius, etc. Only five or six colors. 

## Running the site

The site now runs on an Express web server instead of opening the HTML files
by hand.

```
npm install
npm start
```

Then open http://localhost:3000

Express renders the Pug templates in `views/` on every request, so a change to
a template shows up as soon as you refresh. `npm run build` still works and
writes the plain HTML files into `public/` if you want them.

## Folders

```
server.js          Express routes and the 404 handler
build.js           compiles the Pug templates into public/ as plain HTML
views/             Pug templates
  layout.pug       the shell every page extends
  products/        one template per product page
public/            everything the browser loads directly
  css/style.css    all of the CSS
  images/          product and hero artwork (SVG)
```

## Pages

| URL | Page |
| --- | --- |
| `/` | Home |
| `/shop.html` | The Collection |
| `/products/*.html` | The five product pages |
| `/origin.html` | Origin and nutrition |
| `/login.html` | Member sign in |
| `/register.html` | Request membership |
| `/profile.html` | Collector profile |
| `/crate.html` | Crate and order summary |
| anything else | 404 page |

## Notes

The artwork in `public/images/` is drawn as SVG so it stays sharp at any size
and the files stay small. Nothing is saved yet, the forms link to pages instead
of a database, and the crate contents are written into the templates.
