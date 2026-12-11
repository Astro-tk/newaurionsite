# Aurion Creative website

Live site: https://aurioncreative.com (GitHub Pages from `main`, custom domain via `CNAME`).

Aurion Creative is an engineering-led AI and software studio in Pretoria. This is a static
Bootstrap 5 site (jQuery, AOS, Owl Carousel, Iconify). Pages live at the repository root,
assets in `assets/`, and `html/` holds redirect stubs only.

The site was rebuilt for the studio positioning on 24 Nov 2026 (branch `studio-rebuild`,
merged into `main`).

---

## Rollback

The last commit before the rebuild is tagged `pre-studio-rebuild` (pushed to GitHub).

- Undo the rebuild with a new commit (safe, keeps history):
  `git revert -m 1 <merge-commit>` then `git push origin main`
- Or put `main` back exactly as it was (rewrites history, needs a force push):
  `git reset --hard pre-studio-rebuild` then `git push --force-with-lease origin main`

GitHub Pages redeploys from `main` within a couple of minutes either way.

---

## Pages

| Page | What it is |
|---|---|
| `index.html` | Homepage, sections 01 to 10 (Studio, What we build, Products, How we work, Selected work, Testimonials, Pricing, FAQ, Resources, Contact) |
| `ai-systems.html` | AI systems and chatbots in depth, with pricing and FAQs |
| `project-command.html` | Project Command product page |
| `beelevel.html` | BeeLevel product page (carries the required disclaimer) |
| `projects.html` | Work: products first, then client work |
| `work-glc-website.html`, `work-career-guide-chatbot.html`, `work-horizon-estates.html`, `work-aurion-assistant.html` | Case studies |
| `about-us.html`, `contact.html` | Studio story and method; contact form |
| `blog.html`, `blog-detail-1..3.html` | Resources |
| `links.html` | Bio links page for every social profile, at **aurioncreative.com/links** (GitHub Pages serves it without .html). Retro terminal design, standalone (no shared header or footer). Views and clicks are counted, cookieless, in Aurion Desk > Bio links. Use one link per platform: `?via=ig`, `?via=li`, `?via=fb`, `?via=yt`, `?via=tt`, `?via=wa`, `?via=email`, `?via=qr`. Icon: `assets/images/logos/aurion-icon.png`. Full guide (editing buttons, privacy, troubleshooting): `docs/BIO-LINKS.md` in the aurion-desk repository |
| `thank-you.html`, `404.html` | Utility pages (noindex). `404.html` uses `<base href="/">` so it renders at any depth |
| `privacy.html` | Privacy notice (POPIA): what the site, website chat and WhatsApp collect, the processors, retention and rights. Linked from the footer and the chat widget |
| `test-chat.html` | Hidden copy of the homepage for testing the chat widget: noindex, nofollow, not in the sitemap or any menu, linked from nowhere. It always loads the widget, even when `CHAT_LIVE` is off |

Header menu: Home, AI systems, Products (`index.html#products`), Work, About, Pricing
(`index.html#pricing`), Contact. `#quote` still works as an alias of `#pricing`.

### Redirects

| Old URL | Now goes to |
|---|---|
| `projects-detail-1.html` to `projects-detail-6.html` (concept pieces) | `projects.html` |
| `projects-detail-7.html` (old BOQ Automation Platform page) | `project-command.html` |
| `blog-detail.html` (template leftover) | `blog.html` |
| `html/*.html` (pre-July 2026 URLs, unchanged) | the root page of the same name |

Each stub is a meta refresh plus a canonical tag. Do not delete them.

### Shared header and footer

The header and footer are copied into every page. They must stay byte-identical; check
with:

```
python scripts/check_partials.py
```

Because the header is identical everywhere, `assets/js/custom.js` sets the active menu
link and the footer year at runtime.

---

## Forms

Both go to Formspree only. **EmailJS was removed** in the rebuild (it sent customers a
fake "invoice" with old prices).

| File | Form ID | Powers |
|---|---|---|
| `index.html` | `mgojjrbe` | Pricing enquiry form (service, firm size for Project Command, indicative price, details) and the homepage contact form |
| `contact.html` | `xjgqqjdo` | Contact page form |

The contact page form, the homepage contact form and the homepage pricing enquiry form ask one
question at a time
(`assets/js/step-form.js`, styles at the end of `assets/css/styles.css`). "Where can we
contact you?" takes an email address or a phone number and fills the hidden `email` or
`phone` field, so Formspree and the Desk copy get the same fields as before; the raw answer
is also sent as `contact`. Without JavaScript every question shows at once.

Manage them at https://formspree.io/forms. Each form has a honeypot (`_gotcha`), a spinner,
an error state and a WhatsApp fallback.

Prices in the enquiry form live in the `OFFERS` and `PROJECT_COMMAND` objects in the
script at the bottom of `index.html`. If prices change, update them there, in the pricing
cards on `index.html`, `ai-systems.html` and `project-command.html`, in the BeeLevel page,
in the JSON-LD, and in the assistant's `knowledge/prices.json` (see below).

### Copy to Aurion Desk (branch desk-forms)

All three forms also send a background copy to Aurion Desk at
`https://desk.aurioncreative.com/api/ingest/form` through `assets/js/desk-ingest.js`.
Formspree stays the primary destination: the page waits only for Formspree, so if Desk is
down the visitor sees nothing different and the lead is still in Formspree.

- Each form has an unticked box: "Aurion may contact me about this enquiry." Desk records
  consent only when it is ticked, together with that exact wording.
- `form_id` tells Desk which form it was: `homepage`, `pricing` or `contact`.
- Desk only accepts posts from `https://aurioncreative.com` and `https://www.aurioncreative.com`.
- `test-chat.html` is unchanged and does not send to Desk.

---

## Chat widget (Aurion Assistant)

Every page loads `assets/js/aurion-chat.js`, Aurion's own chat widget. It talks only to
the Aurion Assistant backend at `https://api.aurioncreative.com` (repo `aurion-assistant`;
setup in its `SETUP.md`). No key or secret is in the website. Its styles are the "Aurion
Assistant chat widget" rules at the end of `assets/css/styles.css`. Botpress was removed
when this went live (the tag `pre-own-chatbot` is the last commit with Botpress).

The assistant's knowledge and prices live in the `aurion-assistant` repo
(`knowledge/aurion.md` and `knowledge/prices.json`), not here. When prices change on the
site, change them there too.

To switch the widget off quickly, set `const CHAT_LIVE = false;` at the top of the script;
it then loads only on `test-chat.html`. `privacy.html` is the privacy notice the widget
links to.

---

## Images to replace

These files are placeholders copied from existing images. Overwrite each one at the same
path (no HTML changes needed):

| File | Size | What to show |
|---|---|---|
| `assets/images/portfolio/beelevel.jpg` | 1200 x 864 (landscape, about 25:18) | BeeLevel screenshot, ideally the beneficiary directory or readiness view, with demo data only |
| `assets/images/backgrounds/beelevel-banner.jpg` | 2400 x 1000 or larger | Wide BeeLevel screenshot or an ESD-related photo; it sits under a 50% dark overlay |
| `assets/images/backgrounds/ai-systems-banner.jpg` | 2400 x 1000 or larger | Document AI in action, for example a review screen with confidence flags |
| `assets/images/backgrounds/blog-detail-3-banner.jpg` | 2400 x 1000 or larger | Something that reads as commissioning or engineering method |

On the homepage, Selected work shows the product logos (`portfolio/project-command-logo.png`,
`portfolio/beelevel-logo.png`, rendered from the marks on projectcommand.co.za and beelevel.co.za).
Project Command uses screenshots of its demo at projectcommand.co.za (`portfolio/portfolio-img-7.jpg`,
`backgrounds/projects-detail-banner-7.jpg` and `project-command/*.jpg`), all fictional demo data. Replace them with newer ones when the product
changes. `assets/images/logos/og-image.png` exists and is used for social previews.

Stock faces (`testimonial/*.jpg`, `profile/*`) are no longer used on any page. Only add
testimonials from clients who have agreed to be named.

---

## Copy rules (keep to these when editing)

- South African English. No em dashes, emojis or exclamation marks.
- Money as `R 1 234 567.89`; dates as `24 Nov 2026`. Aurion is not VAT-registered: pricing
  notes say "Aurion is not VAT-registered, so no VAT is added." Never say VAT is included.
- No unprovable claims, invented testimonials or client logos.
- BeeLevel: never say it calculates B-BBEE points or levels, improves a level, guarantees
  compliance or certifies anything. Say "built with POPIA in mind", never "POPIA
  compliant". Any BeeLevel page carries the disclaimer verbatim.
- AI: never "fully autonomous" or "replaces your staff". The AI Enquiry Desk is always an
  enquiry system, never described as a bare chatbot.
- B-BBEE: Aurion is a Level 1 B-BBEE contributor (EME). It appears as a calm trust line
  under the hero buttons, in the footer, the pricing section, the About page and the
  JSON-LD, with "B-BBEE affidavit available on request". Never the hero headline.
- Project Command: "one record for every project", priced in three tiers by firm size
  (offices and people using it). Never claim it makes a firm compliant; registrations are
  "as declared"; contract defaults are "check against your contract". Horizon Estates is labelled "Concept", not client work.
- Design: reuse existing classes. Small CSS additions go in the "Aurion studio additions"
  block at the end of `assets/css/styles.css`. Mobile-only rules live in
  `assets/css/mobile.css`.

---

## SEO

- Unique title and a 140 to 160 character meta description, canonical, Open Graph and
  Twitter tags on every page.
- JSON-LD: LocalBusiness, three Services and two SoftwareApplications (Project Command,
  BeeLevel) on the homepage; Service on `ai-systems.html`; SoftwareApplication on each
  product page. Price ranges only where published.
- `sitemap.xml` lists live pages only (no redirects, no noindex pages); `robots.txt`
  points to it.
- Google Analytics `G-936RHVHQ8W` on every page.

After deploying, resubmit `sitemap.xml` in Google Search Console and request indexing for
`/`, `ai-systems.html`, `project-command.html` and `beelevel.html`.

## Editing cheat sheet

| Change | Where |
|---|---|
| Title or description | `<head>` of the page (also the matching `og:` and `twitter:` tags) |
| Prices | Pricing cards and `OFFERS` script in `index.html`; `ai-systems.html`; `project-command.html`; `beelevel.html`; JSON-LD; `aurion-assistant` repo |
| FAQ | `#faq` in `index.html`; questions on `ai-systems.html` |
| Header or footer | Every page, identically, then run `python scripts/check_partials.py` |
| WhatsApp number | Search for `wa.me/27655465919` and `+27-65-546-5919` |
| Add a page to search | Add a `<url>` to `sitemap.xml` |
