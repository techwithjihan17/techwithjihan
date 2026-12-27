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

Phones are driven by `catalog.json` (`phones[]`); the cards already in `index.html`
inside `#grid-mobile` are only the no-JavaScript fallback. Accessories live in the same
file under `accessories[]` and are rendered into `#grid-acc` by `script.js` - there is no
accessory markup in `index.html`, so the catalog is the one place to edit them.

Every rendered card carries `data-price`, `data-storage` and `data-colour` (or `data-cat`
for accessories) - those attributes drive the filters and the sort, so keep them in sync
with the visible text when you edit a card. Prices in the sort use `data-price` as a plain
number (8499, not "8,499").

### Accessory entries

```json
{
  "slug": "nirmax-nm-er64-earphone",   // also the detail URL: index.html#p/<slug>
  "name": "NIRMAX NM-ER64 earphone",
  "category": "earbuds",               // "glass", "earbuds" or "cables" - matches the filter chips
  "spec": "3.5 mm wired · with mic",   // one line on the card
  "condition": "Brand new",            // one line on the card
  "price": 149,
  "mrp": 199,                          // optional: struck-through MRP; % off is computed from it
  "soldOut": false,                    // adds the Sold out badge, CTA asks for something similar
  "intro": "A wired in-ear earphone ...",  // opening line on the detail page
  "details": ["3.5 mm jack ...", "..."],   // bullet list on the detail page
  "image": "assets/nirmax-er64.jpg",   // "" shows the category placeholder
  "imageWidth": 620,
  "imageHeight": 827
}
```

`admin.html` (the admin page) reads and writes this same file: the Accessories section
adds, edits, removes and marks items sold out, and uploads the photo to `assets/` with a
unique name. Saving re-reads `catalog.json` first, so an edit made somewhere else (a
commit, another device) is kept instead of being overwritten.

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
