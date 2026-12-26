# Tech With Jihan - static shop site

Single-page static site, no build step, no external requests (no CDN, no fonts, no analytics).
Open `index.html` directly, or upload the whole folder to any static host.

## Files

- `index.html` - the whole site. One page, four views switched by hash.
- `styles.css` - all styling. Mobile first; breakpoints at 560px, 860px, 1240px.
- `script.js` - tab router, listing filters and sort, repair two-step flow, sell wizard.
- `assets/` - product photos, hero, logo, Open Graph image. Every image is under 200 KB
  and carries width/height attributes so nothing shifts while loading.

## Views (hash routing)

| Tab | URL | What it shows |
| --- | --- | --- |
| Mobile | `#mobile` | 5 second-hand iPhones, filter by storage and colour, sort by price |
| Accessories | `#accessories` | 6 accessories, filter by category, sort by price |
| Repair | `#repair` | pick model, then repair type, then send both on WhatsApp (no prices) |
| Sell | `#sell` | two-step form: phone details, then expected price and name, then WhatsApp |

The tab bar sits under the sticky header (shop name + WhatsApp button). With JavaScript
off, only the Mobile view is visible; the other views are plain `hidden` sections.

## Editing content

Product cards live in `index.html` inside `#grid-mobile` and `#grid-acc`. Each card carries
`data-price`, `data-storage` and `data-colour` (or `data-cat` for accessories) - those
attributes drive the filters, so keep them in sync with the visible text when you edit a
card. Prices in the sort use `data-price` as a plain number (8499, not "8,499").

Repair models are `#model-opts .opt` buttons with `data-model`; repair types are
`#type-opts .opt` with `data-type`. The WhatsApp link is built in `script.js` from both.

## WhatsApp

Every call to action opens `https://wa.me/917439096206` with a prefilled message. The
number is set once, in `WHATSAPP` at the top of `script.js`, and used for the header
button, product cards, repair flow and sell form.

## Before going live

- `index.html` head has `og:url`, `og:image` and the JSON-LD `url` pointing at
  `https://techwithjihan.netlify.app`. Change these three to the real domain.
- Check the colour filter values against actual stock - they were read from the
  product photos, since the shop data does not record colours.
