# Vexora Technology website

The company website for Vexora Technology: Home, About, Services (four service pages), Products (three product pages), Projects,
Contact, four legal pages and a custom 404. Built with React 19, TypeScript 7, Vite 8, Tailwind CSS 4, Motion 14 and React Router 7.

A small Node server in `server/` (no extra dependencies) serves the built site, receives the contact form, writes the right SEO
tags into every page and sends the security headers.

Nothing on the site is invented. Details that are not confirmed yet (company email, phone, location, website address, company
social profiles, product links, screenshots, technology lists) are hidden instead of filled with placeholder text. When you add the
real value to the config file, it appears everywhere it belongs. See [Before you launch](#before-you-launch).

## Quick start

You need Node 22.18 or newer (the server runs TypeScript directly and uses Node's built-in SQLite).

```bash
npm install
npm run dev        # http://localhost:5173
```

The development server runs the real contact handler, so the form works while you develop. Inquiries go to
`data/dev-inquiries.sqlite`. Email is sent only if you set up one of the two options in [Email notifications](#email-notifications)
(Web3Forms or Resend). With either one set, a test inquiry sends a real email.

`package-lock.json` was carried over from the footer starter and does not yet list the newer dependencies (React Router, the extra
font packages, the Node type definitions). Run `npm install` (not `npm ci`) once and commit the updated lock file.

**Run `npm run check` once on your machine before anything else.** It type-checks, lints and runs every test. This project was
assembled in an environment where packages could not be installed, so the first full install and build happens on your side
(see [What has and has not been run](#what-has-and-has-not-been-run)).

## Scripts

| Script                | What it does                                                                              |
| --------------------- | ----------------------------------------------------------------------------------------- |
| `npm run dev`         | Vite dev server with the contact API, sitemap, robots.txt and per-page SEO tags           |
| `npm run build`       | Type-check, then build the site into `dist/`                                              |
| `npm start`           | Production server: serves `dist/` and handles `POST /api/contact`                         |
| `npm run preview`     | Vite's static preview of `dist/` (no contact API: use `npm start` to test the whole site) |
| `npm run typecheck`   | `tsc -b`                                                                                  |
| `npm run lint`        | Oxlint (the vendored React Bits files are excluded)                                       |
| `npm test`            | Vitest + Testing Library: validation, SEO, content rules, legal pages, footer             |
| `npm run test:server` | Node's test runner: API, rate limit, headers, SEO, static serving, privacy guards         |
| `npm run check`       | Type-check, lint, `npm test` and `npm run test:server`                                    |

## Pages

| Address                                                              | File                       |
| -------------------------------------------------------------------- | -------------------------- |
| `/`                                                                  | `src/pages/Home.tsx`       |
| `/about`                                                             | `src/pages/About.tsx`      |
| `/services`, `/services/:slug`                                       | `Services.tsx`, `ServiceDetail.tsx` |
| `/products`, `/products/:slug`                                       | `Products.tsx`, `ProductDetail.tsx` |
| `/projects` (category filters)                                       | `src/pages/Projects.tsx`   |
| `/contact` (also `?service=web-development` to preselect a service)  | `src/pages/Contact.tsx`    |
| `/privacy-policy`, `/terms-and-conditions`, `/disclaimer`, `/cookie-policy` | `src/pages/Legal.tsx` |
| anything else (real HTTP 404)                                        | `src/pages/NotFound.tsx`   |

## Changing content

All wording and data live in `src/config/`. Pages read from these files, so you rarely need to touch a component.

| File                      | Controls                                                                                              |
| ------------------------- | ----------------------------------------------------------------------------------------------------- |
| `company.ts`              | Name, tagline, description, **email, website, location, social profiles**, lead developer              |
| `contact.ts`              | Phone number and the response note on the Contact page                                                 |
| `services.ts`             | The four services: text, offerings, process steps, FAQs, technologies                                  |
| `products.ts`             | The three products: status, overview, features, platforms, technologies, links, screenshots           |
| `projects.ts`             | Portfolio entries. Only entries with `approvedForPublicDisplay: true` are shown                        |
| `content.ts`              | Page headings and copy for Home, About, Contact, 404 and shared labels                                 |
| `legal.ts`                | The four legal pages and `legalSettings` (last updated, legal entity name, governing law)              |
| `footer.ts`               | Footer link columns, legal links, call-to-action copy                                                  |
| `navigation.ts`           | Main navigation                                                                                        |
| `src/index.css`           | Colours, fonts and spacing tokens (`@theme`)                                                           |
| `public/`                 | Logo (`brand/`), favicons and the share image (`images/og/vexora-og.png`)                              |

Rules the config files follow, and the tests enforce:

- An empty string means "not configured" and the interface hides it. Do not put placeholder text in a field.
- A product marked `available` needs a real `website` or `downloadUrl`. Until you confirm otherwise, all three show
  **In Development**.
- Screenshots are real screenshots only. Without any, a product page shows a "Screenshots coming soon" panel.
- Add technologies only after they are confirmed for that service or product.
- If you add a page, add it to `src/lib/routes.ts` too, so the sitemap, the 404 status and the page title know about it.

## Environment variables

Copy `.env.example` to `.env`. Both `npm run dev` and `npm start` read it (and `.env.local`, `.env.production` and
`.env.production.local`, the same files Vite reads for a production build), and Vite reads the `VITE_` ones again when it builds.
A variable that is already set in the environment wins over the files, so on a host you can use its environment settings instead.
`.env` is in `.gitignore`: do not commit it.

| Variable                   | Default                     | Purpose                                                                                       |
| -------------------------- | --------------------------- | --------------------------------------------------------------------------------------------- |
| `SITE_URL`                 | empty                       | Public address, e.g. `https://example.com`. Used for canonical links, Open Graph and the sitemap. If empty the server uses each request's own host. |
| `PORT`                     | `3000`                      | Port for `npm start`                                                                          |
| `TRUST_PROXY`              | `false`                     | `false`, `true` (one proxy) or a number from 1 to 5: how many reverse proxies or CDNs sit in front of the server. See [Deploying](#deploying). |
| `CONTACT_DB_PATH`          | `data/inquiries.sqlite`     | SQLite file holding inquiries. Needs persistent, writable storage.                            |
| `VITE_WEB3FORMS_ACCESS_KEY` | empty                      | Optional email notification through Web3Forms: your access key from the Web3Forms dashboard. Read when you run `npm run build`, so set it **before building**, and keep it set when you run `npm start`. It is public by design and visible in the site's JavaScript. Use this **or** Resend, not both. See [Email notifications](#email-notifications). |
| `RESEND_API_KEY`           | empty                       | Optional email notification through Resend. Set all three of these or none.                    |
| `CONTACT_TO_EMAIL`         | empty                       | Where inquiry emails go                                                                       |
| `CONTACT_FROM_EMAIL`       | empty                       | Sender address. Its domain must be verified in your Resend account.                           |
| `CONTACT_RATE_LIMIT`       | `5`                         | Accepted inquiries per address in each window                                                 |
| `CONTACT_RATE_WINDOW_MS`   | `900000` (15 minutes)       | Length of that window                                                                         |
| `VITE_NEWSLETTER_ENDPOINT` | empty                       | Optional. Turns the footer email box into a newsletter sign-up that POSTs `{ "email": string }` there. Leave empty to keep the default (below). Read at build time and visible in the browser: never put a secret in a `VITE_` variable. |

The server checks these at start-up and stops with a clear message if one is wrong (for example, a half-configured mail setup).

**The footer email box.** By default it is not a newsletter. It carries the typed address to the Contact page so visitors do not
retype it, and nothing is sent or stored until they submit that form. If you set `VITE_NEWSLETTER_ENDPOINT`, the box becomes a
sign-up and the privacy policy text changes to match. The endpoint you point it at must do its own rate limiting and consent.

## Email notifications

Every inquiry is saved in the database first. Email is an extra on top, and there are two ways to switch it on. Use one: the server
refuses to start with both, so no inquiry is emailed twice.

### Option A: Web3Forms

1. Put your access key in `.env` as `VITE_WEB3FORMS_ACCESS_KEY=...`, or set that variable in your host's settings. Keep it out
   of chat messages, issues and commits.
2. Run `npm run build`, then `npm start`. The build puts the key into the page. The server reads the same `.env` files so that its
   security policy lets the browser reach `api.web3forms.com`; on a host that keeps build settings and runtime settings apart, set
   the variable in both places. **Build again after you change the key.**
3. Send a test inquiry. The start-up log says `Email notifications: on, sent by the visitor's browser through Web3Forms.` The email
   arrives at the address the key was created for, with the visitor as `Reply-To` and the subject
   `New inquiry from <name> (<service>)`. Check your spam folder the first time.

What to know:

- **The browser sends the email, not the server.** The site's server checks, rate-limits and saves each inquiry first. Only after
  it has answered "saved" does the visitor's browser ask Web3Forms to email the same details. Spam, bots and over-limit submissions
  never reach Web3Forms. This is deliberate: Web3Forms's documentation says a call from a server is refused (`403 This method is
  not allowed`) unless the account is on a paid plan and the server's IP address is on its safelist, and it asks that the API is not
  proxied. So there is no server-side Web3Forms code here. If you would rather have the server send the email, Option B does
  that today.
- **The access key is public by design.** It sits in the site's JavaScript where anyone can read it. Web3Forms says a key can only
  send mail to the address it was created for. Anyone who copies it can still make Web3Forms email you their own text and use up your
  monthly limit, so restrict the key to your domain in the Web3Forms dashboard if your plan has that option. Treat the database, not
  the inbox, as the record of real inquiries: only inquiries that passed this site's checks are in it.
- **Limits.** At the time of writing the free plan allows 250 submissions a month and then stops accepting new ones until the next
  month ([current plans](https://web3forms.com/pricing)). Inquiries keep being saved either way, so none is lost: if emails stop
  arriving, read the database (see below). A visitor never sees an email failure, and the browser console logs a warning.
- **`mail_status` stays `not-configured`.** The server did not send anything in this mode, so the column cannot say whether the
  email arrived.
- **Privacy.** Web3Forms receives what the visitor typed plus their IP address and browser details, as any web request does. The
  request carries no cookies and no referrer. The Privacy Policy and Cookie Policy name Web3Forms automatically while a key is set
  and stop naming it when it is not. Read Web3Forms's own privacy policy and have the legal pages reviewed.
- **Development.** With the key set, `npm run dev` also sends real emails, and they count toward the limit.

### Option B: Resend

Create a Resend account and verify your sending domain, then set `RESEND_API_KEY`, `CONTACT_TO_EMAIL` and `CONTACT_FROM_EMAIL`
(all three). The server sends a plain-text email after it has saved the inquiry and answered the visitor, and records `sent` or
`failed` in `mail_status`. The key stays on the server and never reaches the browser.

## Deploying

```bash
npm install
npm run build
SITE_URL=https://your-domain.example TRUST_PROXY=1 npm start
```

Run it as a Node service (systemd, Docker, Render, Railway, Fly.io or similar) behind an HTTPS reverse proxy or the host's own TLS.
It is not a static-only site: the contact form needs the server.

- **HTTPS.** Terminate TLS in front of the server. HSTS is sent only on HTTPS requests (a TLS connection, or
  `X-Forwarded-Proto: https` from a proxy you declared with `TRUST_PROXY`).
- **`TRUST_PROXY`.** Set it to the real number of proxies between the visitor and this process. Too low and every visitor shares
  the proxy's address, so the rate limit trips for everyone. Too high and a visitor can fake their address. Leave it `false` if
  visitors connect directly.
- **Storage.** Mount a persistent volume where `CONTACT_DB_PATH` points and make sure the server's user can write there. The file
  is created with owner-only permissions where the system allows it. Back up the whole `data/` folder.
- **Email key.** If you use Web3Forms, `VITE_WEB3FORMS_ACCESS_KEY` has to be set when `npm run build` runs and again for the
  running server (see [Email notifications](#email-notifications)). Many hosts apply one set of variables to both; check yours.
- **One instance.** The rate limiter lives in memory, so run a single process. With several copies, each one counts separately.
- **Health check.** `GET /api/health` answers `{"ok":true}`.
- **Start-up warning.** If `dist/index.html` has no SEO markers the server warns that every page would share one title.

### Reading and removing inquiries

Inquiries are rows in the SQLite file. To list the latest twenty (run from the project folder):

```bash
node --disable-warning=ExperimentalWarning -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/inquiries.sqlite',{readOnly:true});console.table(db.prepare('SELECT id, created_at, full_name, email, service_required, mail_status FROM inquiries ORDER BY id DESC LIMIT 20').all())"
```

The privacy policy promises to delete an inquiry on request. To delete one by its `id` (here, 12):

```bash
node --disable-warning=ExperimentalWarning -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/inquiries.sqlite');console.log(db.prepare('DELETE FROM inquiries WHERE id = ?').run(Number(process.argv[1])).changes)" 12
```

`mail_status` is `sent`, `failed` or `not-configured`. An inquiry is saved before any email is attempted, so a mail outage never
loses one: with Resend, check for `failed` rows after an outage. With Web3Forms the status stays `not-configured` (the browser
sends that email, so the server cannot know the result): compare the rows here with your inbox instead.

## How the contact form works

1. The browser checks every field and shows what to fix. Nothing is sent while a field is invalid.
2. It posts JSON to `/api/contact`. The server runs the **same** checks again, because a browser cannot be trusted.
3. Before validation the server refuses anything that looks automated: a filled hidden field, a missing timer, or a form sent in
   under three seconds. Those get one generic error with no hints.
4. Valid submissions are limited per address (default 5 per 15 minutes). Too many gets HTTP 429 with a `Retry-After` header.
5. The inquiry is written to the database first. Only then does the visitor see success. If the write fails they see an error, never
   a false success.
6. If Resend is configured, a plain-text email goes to `CONTACT_TO_EMAIL` with `Reply-To` set to the visitor, after the answer has been sent.
7. If a Web3Forms key is set instead, the visitor's browser sends the same details to Web3Forms once the server has answered
   "saved". It sends no cookies and no referrer, and a failure changes nothing the visitor sees.

What is stored: the seven form fields, a timestamp and the mail status. **Not stored:** IP address, browser details or cookies.
The address used for rate limiting is kept in memory only. Message contents and addresses are never written to the server log.
With Web3Forms, that service receives the details too (see [Email notifications](#email-notifications)).

## Security notes

- **Headers on every response:** a strict Content-Security-Policy (own scripts only, no framing, no plugins, own forms only, and
  connections only to this site plus the Web3Forms or newsletter address when you configure one), `X-Content-Type-Options`,
  `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, and HSTS on HTTPS. Inline styles
  are allowed because React and Motion set style attributes; inline scripts are not.
- **Same-origin only:** the API refuses cross-site requests, anything that is not JSON, and bodies over 32 KB.
- **No cookies, local storage or analytics, and no third-party requests** apart from the optional ones you switch on: the Web3Forms
  email request (off unless you set a key) and the newsletter endpoint. Fonts are self-hosted through npm packages. Tests fail if
  code that would break this is added, including any new web address in the source, so the legal pages stay true.
- **Secrets** (`RESEND_API_KEY`) are read from the server's environment only and never reach the browser bundle. The Web3Forms access
  key is the one deliberate exception: Web3Forms makes it public, so it is in the page and the privacy text says so. It still comes
  from the environment, never from the source, and a test fails if anything shaped like a key is written into the code.
- Hidden files (other than `.well-known`) and anything outside `dist/` cannot be requested.
- No system is perfectly secure. Keep dependencies up to date (`npm audit`, Dependabot or Renovate) and keep Node patched.

## SEO

- Every page gets its own title, description, canonical address, Open Graph and Twitter tags. The server writes them into the HTML
  it sends (so crawlers see them without running scripts) and the app keeps them in step while visitors navigate.
- `sitemap.xml` and `robots.txt` are generated from the same route list as the pages. Unknown addresses return a real 404 and
  `noindex`.
- Keep the `<!--seo:start-->` and `<!--seo:end-->` markers in `index.html`, and no other `<title>` tag.
- Set `SITE_URL` (or `company.website`) so canonical links and the sitemap use your real domain.
- The share image is `public/images/og/vexora-og.png` (1200 × 630). Replace it if the branding changes.

## Accessibility and motion

- Semantic landmarks, one `h1` per page, a skip link, visible focus rings, labelled form fields with errors linked to their field,
  and a live region for form results.
- Motion is kept small: a short page fade, one staggered entrance on the first screen of a page, a circuit line that draws once
  in the hero, a soft light and a slight lift on cards for mouse users, a gentle tilt on the Home logo card, small movements in
  the footer illustration (and sparks when it is clicked), and a pulsing logo while a page loads. Touch screens get none of the
  pointer effects. Everything respects `prefers-reduced-motion`.
- Layouts were checked from 320 px to 1440 px wide with no horizontal scrolling.

## Testing

`npm run check` runs everything. The tests cover:

- **Validation** (shared by the browser and the server), SEO titles and descriptions, route and sitemap rules.
- **Content rules:** no placeholder text, no unverified statistics or awards, every internal link points to a real page, disabled
  footer links point to pages that do not exist, services/products/projects are consistent.
- **Legal pages:** every heading the brief requires is present, and the text makes no claim the code does not back up.
- **Server:** success and every failure path of `POST /api/contact`, bot traps, rate limiting (including proxies and concurrent
  requests), what is and is not stored or logged, email payload, security headers, page titles, 404 status, sitemap, robots,
  static files and path traversal.
- **Web3Forms:** the request the browser sends (fields, headers, no cookies, no referrer), what happens when Web3Forms refuses it,
  the network fails or it takes too long, how the key is read and checked, that the server's security policy opens up only when a
  key is set, how `.env` files are read, and that the privacy and cookie pages name Web3Forms exactly when it is on.
- **Privacy guards:** a test that scans the source for cookies, local storage, analytics, tracking calls and any web address that
  is not on a short list, and that keeps the Web3Forms request inside its own file.

Manual checks worth doing before launch:

1. Contact form: submit it empty, then with a bad email, then correctly. Confirm the row appears and (if configured) the email
   arrives with the right `Reply-To`. Wait three seconds after the page loads, because faster submissions are treated as bots.
2. Send more than the limit and confirm the friendly "wait a little" message appears.
3. Keyboard only: reach every link, the menu, the accordion and the form; focus is always visible.
4. Turn on "reduce motion" in your operating system: no tilt, sparks or fades.
5. `curl -I https://your-domain/` shows the security headers; `/sitemap.xml` and `/robots.txt` use your domain; a made-up
   address returns 404.

### What has and has not been run

Run while building this: the 90 server tests, 140 logic tests (through a small Vitest stand-in), a strict type-check of the
production code and server, and three kinds of browser-level run in Chromium against the real server code and a real SQLite file:

- **75 checks with Resend as the email option** (a stand-in plays Resend): validation, saving, the Resend request, bot traps, rate
  limit, the footer hand-off, no cookies, no console or CSP errors, and no request leaving the site;
- **59 checks with Web3Forms switched on**, using a stand-in for Web3Forms that answers success, a 403 refusal, a dropped
  connection, or nothing at all. They show that the email request is made only after the inquiry is saved, once per inquiry,
  with the right fields and no cookies or referrer; that the visitor still sees success in every failure case; that spam and
  rate-limited submissions never trigger it; and that the privacy pages name Web3Forms;
- **18 checks that start the real `server/index.ts`** with different `.env` files (key read from `.env`, the host's own setting
  winning, both email options refused, a mistyped key refused, no secret ever printed).

Every page was also checked at six widths for horizontal scrolling. The new tests were tried against deliberately broken code to
confirm they fail when they should.

**Not run**, because packages could not be installed in that environment: `npm install`, the real Vite build, Vitest itself (so
the Testing Library component tests such as `Footer.test.tsx` and `subscribe.test.ts` are untested), Oxlint, and the real Motion
and React Router packages (the pages were rendered with stand-ins for those two). React, React Router, Motion, Vite and Vitest
types were checked against stand-in declarations, so prop-level typing against the real packages is unconfirmed. Expect to fix a
small number of issues on the first `npm run check`.

**Web3Forms itself was never contacted.** No real key was available and the network is closed in that environment, so no real
email was sent. The request follows Web3Forms's documentation (a JSON `POST` to `https://api.web3forms.com/submit`), but its real
answers, its CORS behaviour from your domain and the delivery to your inbox are untested. After you set the key, send one real
inquiry and check that the email arrives.

## Design notes and third-party code

- **Look:** near-black ground (`#08090b`), one restrained gold accent, Manrope headings and Inter body text. Boldness is spent on the
  hero's drawn circuit line, taken from the logo; the rest stays quiet. No decorative statistics, stock imagery or invented
  numbers.
- **Footer:** built to match the supplied reference layout (brand and illustration left, link columns, a divided call-to-action
  column, legal bar) in the Vexora colours. The illustration is drawn in SVG for this project.
- **[React Bits](https://github.com/DavidHDev/react-bits):** `ClickSpark` (footer illustration) and `TiltedCard` (Home logo card)
  are copied into `src/components/reactbits/` with their licence (MIT + Commons Clause, `LICENSE.md`). You may use them inside
  this website, but you may not resell or redistribute them as components. The `ring` option of `ClickSpark` is not used.
- **[ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill):** used as a review checklist for accessibility,
  touch targets, focus, motion and responsive behaviour. No code was copied.
- **[Unsloth](https://github.com/unslothai/unsloth):** reviewed for ideas only. Nothing was copied: its Studio UI is AGPL-3.0 and
  its sloth mascot is Unsloth's brand asset.
- Social icons are from [Bootstrap Icons](https://icons.getbootstrap.com) 1.13.2 (MIT).

## Before you launch

These need information only you have. The site is deliberately silent on them until you provide it.

- [ ] **Company email, website and social profiles** in `src/config/company.ts`. Until `company.social.*` is set, the footer shows
      the lead developer's own GitHub and LinkedIn (`developer` in the same file). Replace them with company profiles or remove them.
      Add a phone number in `contact.ts` and a location in `company.ts` if you want them shown.
- [ ] **Products:** confirm each status in `products.ts` (all three say In Development), then add real screenshots under
      `public/images/products/`, confirmed technologies, platforms and, once they exist, `website` or `downloadUrl` links.
- [ ] **Projects:** only the three in-house products are listed. Add client work in `projects.ts` only with the client's approval.
- [ ] **Legal review.** The four legal pages describe what this site actually does and make no compliance or certification claims,
      but they are a starting point, not legal advice. Have a qualified professional review them, and fill in `legalSettings`
      (`entityName`, `governingLaw`, `lastUpdated`) in `legal.ts`. If you later add analytics, accounts, a CRM, a newsletter service or
      cookies, update the pages in the same change.
- [ ] **Email notifications:** pick one. **Web3Forms:** set `VITE_WEB3FORMS_ACCESS_KEY` before `npm run build` and for the running
      server, restrict the key to your domain in its dashboard if your plan allows, send a real test inquiry and check that the email
      arrives (and the privacy page names Web3Forms). **Resend:** verify your sending domain, then set `RESEND_API_KEY`,
      `CONTACT_TO_EMAIL` and `CONTACT_FROM_EMAIL`. See [Email notifications](#email-notifications).
- [ ] **Hosting:** HTTPS, `SITE_URL`, the correct `TRUST_PROXY`, and a persistent, backed-up `data/` volume.
- [ ] **Run `npm run check` and `npm run build`**, fix anything the first real install turns up, and deploy.
