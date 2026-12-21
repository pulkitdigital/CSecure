# CSecure Website

Product showcase site for **CSecure** (a brand of MKAYY Private Limited) with an admin panel to
manage products, categories and enquiries. Design comes from `csecure-home.html` (black and gold).
The admin flow follows the older TensoCraft project.

**Stack:** React 19 + Vite, React Router. Data in **Firebase Firestore**, images on **Cloudinary**.
Until those accounts exist, the site runs in **local mode** (see below).

> Showcase only: no cart, checkout or payments. Customers send an enquiry instead.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
```

- Website: `/`, `/products`, `/products/:slug`, `/about`, `/contact`
- Admin: `/admin` (login details are in `.env`: `VITE_ADMIN_EMAIL` / `VITE_ADMIN_PASSWORD`)

## Local mode (current setup)

With the Firebase keys in `.env` left empty, all data is saved in **this browser only** (IndexedDB):

- On first load the catalogue from `src/data/seed.json` (4 categories, 13 products) is added automatically.
- Uploaded images are resized in the browser and stored with the data.
- Enquiries from the contact form show up in Admin → Enquiries.
- Other browsers or computers do **not** see these changes. Clearing site data wipes them.
  Use **Admin → Import / Export → Download backup** to keep a copy.

The admin header shows a **LOCAL MODE** badge while this is active.

## Admin panel

| Tab | What it does |
|---|---|
| **Products** | List with search and filters (category, status, needs image). Add / edit / delete, one-click publish/draft and featured star. |
| **Add / edit product** | Name, slug (auto from name), SKU / model code, category (or "+ Add new category"), display order, selling price, MRP (shows % off), warranty, short and full description, main image, gallery images, key features, key highlights (heading + one line), colours, specifications, Published, Featured. A product needs a main image to be published. |
| **Categories** | Add / edit / delete, cover image, description, order, show on home page. A category that still has products can't be deleted. Slug is locked after creation. |
| **Enquiries** | Contact-form requests with New / Read / Closed status, filters, call/email buttons, delete. Unread count shows on the tab. |
| **Import / Export** | Bulk import of categories + products from JSON (add new only, or add and update), backup download, and "Load CSecure sample catalogue". |

Prices are optional: leave them empty and the price is hidden on the site.

## Firebase + Cloudinary (live mode)

`.env` has the Firebase and Cloudinary keys, so the site runs in **Firebase mode**: products,
categories and enquiries (form leads) are stored in Cloud Firestore, images on Cloudinary.

**Firestore layout:**

```
products/
  <category-slug>                 one document per category
    categoryName: "Induction Cooktops"
    categorySlug: "induction-cooktops"
    <product-slug>: { title, price, specs, ... }   one field per product
  uncategorized                   products without a category
categories/<category-slug>        category details (name, cover, order, ...)
enquiries/<id>                    form leads
```

`src/lib/store/firebase.js` maps this layout; the rest of the code just asks for "products".
Changing a product's category in the admin moves it to the new category's document. Products saved
by older layouts (`products/<slug>` or `products/<category>/items/<slug>`) are moved automatically
when the admin signs in. A Firestore document holds up to 1 MB, roughly a few hundred products
per category.

**CSV import:** admin → Import / Export → **Download sample CSV**, fill one product per row in
Excel or Google Sheets, save as CSV, upload. **Download products CSV** gives the whole catalogue in
the same format, to edit many products at once. Columns are explained on that page and in
`src/lib/csv.js`.

**Cloudinary folders** (new admin uploads use the same layout):

```
CSecure/
  _categories/<category-slug>              category cover images
  <category-slug>/<product-slug>/main      product main image
  <category-slug>/<product-slug>/...       gallery images
```

The catalogue images were moved there with `node scripts/upload-images-to-cloudinary.mjs`, which
also rewrote `src/data/seed.json` with the Cloudinary links (the old file is in
`scripts/seed.before-cloudinary.json`). Running it again skips images already on Cloudinary.

**One-time Firebase setup** (in console.firebase.google.com, signed in as the project owner):

1. Build → **Firestore Database** → **Create database** (location: `asia-south1` Mumbai, start in production mode).
2. Build → **Authentication** → **Get started** → enable **Email/Password** → **Users** → **Add user**.
   This email and password is the admin login in Firebase mode (the `.env` admin password is not used).
3. Publish the rules in `firestore.rules`: either paste them in Firestore → **Rules** → **Publish**,
   or run `npx firebase-tools login` then `npx firebase-tools deploy --only firestore:rules`
   (`.firebaserc` already names the project).
4. Open the site, log in at `/admin` → **Import / Export** → **Load CSecure sample catalogue**.
   This writes all categories and products, with their Cloudinary images, to Firestore.

**Leads:** every enquiry form submission is saved in the Firestore `enquiries` collection (admin →
**Enquiries**) and also emailed through Web3Forms. If one of the two fails, the other still happens.

**Security:** in Firebase mode the rules in `firestore.rules` let anyone read products and
categories and submit enquiries, but only the signed-in admin can change the catalogue or read
enquiries. In local mode the admin password is checked in the browser and is visible in the built
JavaScript, which is fine for local testing only.

## Build and deploy

```bash
npm run build        # output in dist/
```

- **Firebase Hosting:** `firebase deploy --only hosting` (`firebase.json` already rewrites all URLs to `index.html`).
- **Hostinger / Apache:** upload the contents of `dist/`. `public/.htaccess` is copied into `dist/`
  and sends page URLs like `/products/abc` to `index.html`.

`.env` values are baked in at build time, so rebuild after changing them.

## Project structure

```
src/
  App.jsx                    Routes (public + admin, admin code is lazy-loaded)
  lib/
    config.js                Mode detection (local / firebase), contact details
    api.js                   Products, categories, enquiries, import/export (all business rules)
    store/local.js           Local mode storage (IndexedDB)
    store/firebase.js        Firestore storage + Firebase Auth
    upload.js                Cloudinary upload, or in-browser resize in local mode
  data/seed.json             Starting catalogue (from csecure-home.html)
  context/AuthContext.jsx    Admin login
  components/                SiteLayout, ProductCard, EnquiryForm, Sections, admin/*
  pages/                     Home, Products, ProductDetail, About, Contact, admin/*
  components/HeroVideo.jsx   Home hero: cinematic studio-photo loop, or a real video (set VIDEO_SRC)
  components/Icons.jsx       SVG line icons (use these, never emoji or text arrows)
  components/TrustMarquee.jsx  Scrolling strip of brand promises under the hero (edit POINTS)
  styles/site.css            Public site (black & gold theme)
  styles/extra.css           Inner pages (product detail, listing, etc.)
  styles/admin.css           Admin panel
```

## Home hero

`src/components/HeroVideo.jsx` plays the four studio photos (`csecure-studio-*.jpg`) as a slow zooming loop. To use a real video, put the file in `public/` (e.g. `public/hero.mp4`) and set `VIDEO_SRC = "/hero.mp4"`. Add or change photos in `SCENES`.

## Enquiries by email

- The **enquiry form** sends through **Web3Forms** (`sendEnquiryMail` in `src/lib/mail.js`) to the Gmail the access key was made with. It works on any hosting and on `npm run dev` too, no server needed. The key is `WEB3FORMS_KEY` in `src/lib/config.js` (or `VITE_WEB3FORMS_KEY` in `.env`); it is safe in site code because it can only send to that one inbox. To change the receiving Gmail, make a new key at web3forms.com with that address.
- Email subjects start with `[CSecure]`, so in a Gmail shared with other sites a filter on that word can label them.
- If Web3Forms can't be reached, the visitor's own mail app opens with the details filled in.
- The **sticky button** and every **Enquire** button open the visitor's mail app, addressed to `CONTACT.email` in `src/lib/config.js`.
