# Click Fit

A one-page fitness site with a small Node/Express backend. Built with plain
HTML, CSS, Bootstrap 5, jQuery and Owl Carousel on the front end — no build step.

## Running it

You need Node.js (v18+). Then:

```bash
npm install
npm start
```

Open <http://localhost:3000>.

That's the whole setup. The app uses a local SQLite file, so there's no database
server to install or configure.

## What's on the page

- Animated hero, a scrolling marquee, count-up stats and scroll reveals.
- **Live data:** on load the page makes a jQuery AJAX call to
  `https://api.restful-api.dev/objects`, renders the results as cards in a
  carousel, and prints the raw response into the "live API feed" panel beside it.
- **Image upload:** drag a photo onto the drop area (or click to browse). It
  uploads to the Node backend and is saved into the `upload_images/` folder in
  the project root — no cloud storage. Uploaded images show up as thumbnails.
- Only the home page is wired up. The other nav links (Classes, Trainers,
  Pricing, socials) point at pages that don't exist, so they return an error on
  purpose.

## Backend

`server.js` (Express):

- serves the static site from `public/`
- `POST /upload` — accepts one image (field `image`) via multer and writes it to
  `upload_images/`
- `GET /api/uploads` — lists the uploaded images for the thumbnail strip

## Database

The task asked for a MySQL script with a `users` table and an `addUser` stored
procedure. Both are here:

- **`db/users.sql`** — the MySQL script: it creates the `users` table
  (`userId, email, password, type, active`), a stored procedure `addUser`, and
  calls `addUser` to insert a user. Run it against MySQL with
  `mysql -u <user> -p < db/users.sql`.
- **`db/init-sqlite.js`** — so the app runs with zero database setup, the same
  `users` table is created in a local SQLite file at startup, and the equivalent
  of `addUser` seeds one user. SQLite has no stored procedures, so that logic
  lives in the script instead.

## Project layout

```
server.js            Express server (static + upload)
db/
  users.sql          MySQL: users table + addUser procedure + call
  init-sqlite.js     SQLite equivalent, run on startup
public/
  index.html
  css/styles.css
  js/main.js
  assets/            stock photos
upload_images/       uploaded images land here
```
