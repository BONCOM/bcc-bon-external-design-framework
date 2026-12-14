# The Boncom look

How Boncom pages should look, in plain words. Every rule says where it comes from, so you can check it or change it when the brand changes.

**Sources used**

| Short name | What it is |
|---|---|
| Style Guide | Boncom Style Guide 2026 (PDF, seven pages), from the Boncom Brand Hub |
| Brand Hub | The Boncom Brand Hub on Lingo: the Welcome, Logo, Typography, Color, Presentations and Documents pages |
| Website | boncom.com, captured on 3 December 2026 at 1440 and 390 pixels wide |
| Deck | The Brand Hub's PowerPoint Example Deck (theme colours and slide layouts) |

The Brand Hub is the source of truth. Where the website or the deck differ from it, this guide follows the Brand Hub and lists the difference at the end. Every source and licence is listed in [SOURCES.md](../SOURCES.md).

---

## The feeling

- **Clean, confident and approachable.** Curved forms, gradients and movement add energy; the message stays the focal point. *(Style Guide, section 4 "Visual direction")*
- **"We create change for good."** Use it, or "Change behavior for good" from the website, as the big line when a page needs one. *(Brand Hub, Welcome; Website, home)*
- The three values, "Craft worthy of the cause", "Make it better" and "Genuine + generous", are a good test for any page: careful, useful and kind to the reader. *(Brand Hub, Welcome)*
- Let type do the work. Big words, few boxes, small corners, few shadows. *(Website: corners are 4–6px; type, not borders, carries the hierarchy)*

## Logo

- Use the **full logo** (the lowercase "boncom" wordmark) whenever there is room. Use the **brand mark**, the "b" on its own, only when space is tight, for example as the browser tab icon. *(Style Guide, section 1)*
- Keep **clear space** around the logo equal to the **height of its "o"** on every side, at every size. *(Style Guide, section 1)* In the framework: the header logo is 1.3rem tall with at least 1rem of space; the footer logo sits between rules spaced by 0.76 × its height.
- Use the **black logo on light colours** and the **white logo on dark colours**. Files: `logos/logo-on-light.svg` (black) and `logos/logo-on-dark.svg` (white). *(Brand Hub, Logo: black and white files only)*
- Don't recolour, stretch, outline, rotate or add effects to the logo. The Brand Hub supplies only black and white versions, so those are the only ones the framework ships.
- The Brand Hub suggests SVG for digital work that needs to scale. *(Brand Hub, Logo)* All logo files here are SVG.

## Colour

Core colours lead. Secondary colours add hierarchy. Accent colours are used sparingly, each with a lighter tint. *(Style Guide, section 3; Brand Hub, Color)*

| Group | Name | Hex | Token | Use it for |
|---|---|---|---|---|
| Core | Black | `#000000` | `--bc-black` | Text, headers, buttons, hero bands |
| Core | White | `#FFFFFF` | `--bc-white` | Page background, text on dark |
| Core | Gray | `#E4E4E4` | `--bc-gray` | Quiet bands, side panels, tags |
| Secondary | Red | `#FF4037` | `--bc-red` | Call-to-action bands, big type, chart colour 3 |
| Secondary | Deep Plum | `#401320` | `--bc-deep-plum` | Dark bands, page headers |
| Secondary | Plum | `#803E52` | `--bc-plum` | Links and accents on light, chart colour 1 |
| Accent | Teal | `#9EC7C9` | `--bc-teal` | Footer panel, numbered list rows |
| Accent tint | Light Teal | `#C4DDDF` | `--bc-teal-tint` | Soft bands, "good" status |
| Accent | Forest | `#374C45` | `--bc-forest` | Footer text, good-news cards |
| Accent tint | Light Forest | `#B4C0B2` | `--bc-forest-tint` | Calm bands |
| Accent | Pink | `#F77ACE` | `--bc-pink` | Energy bands, highlights |
| Accent tint | Light Pink | `#F79FDA` | `--bc-pink-tint` | Big display type on black (as on the website), "watch" status |

**Contrast rules** (WCAG AA, worked out for these exact colours):

- Body text: black on white (21:1), black on Gray (16.5:1), Plum on white (7.7:1), Deep Plum on white (15.8:1), white on Forest (9.2:1), white on Deep Plum (15.8:1), Deep Plum on Pink (6.5:1), Deep Plum on Light Pink (8.2:1).
- **Red on white is 3.5:1**: fine for large display type and fills, never for body text or small labels. Black on Red is 6.0:1, so text on a Red band is black.
- **Teal on white is 1.8:1** and **Pink on white is 2.4:1**: use them as backgrounds, never as text colours on white.
- Plum on black is only 2.7:1: on black, use white, Light Pink (10.9:1) or Red (6.0:1).

**Surfaces.** Put a class such as `surface-black`, `surface-deep-plum`, `surface-teal`, `surface-red` or `surface-pink-tint` on a section, panel or card. Text, links, rules, buttons, focus rings and chart colours inside it switch to combinations that pass AA. Don't set text colours by hand.

**Never invent colours.** Every colour in a page should come from `tokens.css`. The only extra tones are mixes of brand colours made by the tokens themselves (for example muted text, which is black mixed into its background).

## Type

All three families are free, open-licence fonts and ship in `fonts/`. *(Brand Hub, Typography; Style Guide, section 2)*

| Role | Font | Where it comes from |
|---|---|---|
| Primary headlines, titles, key messages | **Mona Sans Black** | Style Guide, section 2: "the primary headline typeface" |
| Emphasis and supporting headlines | Mona Sans Bold and Extra Bold | Brand Hub, Typography |
| Body copy, captions, long text | **Mona Sans Light** | Style Guide, section 2: "the primary body typeface" |
| Emphasis inside body copy | Other Mona Sans weights | Style Guide, section 2 |
| Big display titles | Mona Sans at **75% width**, capitals, very heavy | Website: hero, page titles and menus use 75% width capitals |
| Bold supporting headlines, labels, tags | **Oswald SemiBold, all capitals**, used selectively | Brand Hub, Typography: "Oswald SemiBold – All Caps" |
| Expressive headlines, pull quotes, one word of emphasis | **Playfair 144** Bold or Black (the 144 cut, not regular Playfair) | Style Guide, section 2: "be sure you're using the 144 version" |

- Mona Sans stays the main typeface. Oswald and Playfair 144 add moments; they never replace it. *(Style Guide, section 2)*
- Use a small capitals label (`.eyebrow`) above a heading only when it adds something: the page type and client in a header, a section number in a long report or dashboard, or the "Sample" tag. Don't label every section; the Brand Hub asks for Oswald capitals "selectively". *(Brand Hub, Typography)*
- Let the words decide the punctuation. A project title or navigation label stands on its own. Keep the period in a complete statement and the question mark in a question, in the same ink as the last word. *(Website, [home](https://www.boncom.com/), [Work](https://www.boncom.com/work/) and [About](https://www.boncom.com/about/), checked 13 December 2026)*
- Lines that warm from white to Light Pink to Red, one per line, are a brand moment for heroes (`.glow-lines`). *(Style Guide, section 4: "We create change for good")*
- Numbers in tables and KPI tiles use tabular figures so columns line up.

## Layout and shapes

- Wide pages: content up to 90rem (1440px) wide, with a small page edge (16–20px) like the website.
- Dark headers and coloured bands sit **inset** from the page edge with 6px corners, the way the website's call-to-action and footer panels do.
- Corners: 4px on buttons, tags and inputs; 6px on cards and panels; round only for avatars and dots. *(Website)*
- Shadows only on the tilted testimonial cards. *(Website: 0 4px 44px rgba(0,0,0,.25))*
- **Curves and gradients** for decoration: the two tall gradient bars with a curved top, fine curved lines on black heroes, curved image edges. *(Style Guide, section 4; Deck, slides 33–34)*

## Components

Every component is in [components.html](components.html) with its markup. The ones with a brand source:

| Component | Looks like | Source |
|---|---|---|
| Header | Black bar, white logo at the website's size (about 104px wide), small links; folds into a Menu button on phones | Website header, simplified: the website floats the logo and menu in see-through chips over the hero |
| Hero | Huge Light Pink capitals on black, set low, fine curved lines | Website home |
| Page header | Inset black or Deep Plum panel, title, short summary, key facts, gradient bars | Website bands + Style Guide, section 4 |
| Numbered list rows | Teal rows with a small number, big capitals and an arrow | Website services list |
| Case-study module | Bold capital label left ("THE INSIGHT"), text right, between rules | Website case studies |
| Testimonial cards | Quote, small round portrait, name, role; slightly turned with a soft shadow | Website About and home |
| Photo plate | Photo on an offset, turned Forest plate | Website About |
| Coloured table headers | Header cells in Red, Teal, Light Teal, Forest, Light Forest | Deck, table slide |
| Chevron steps | Process arrows in the same colour order | Deck, process slide |
| Team | Round portrait, name in capitals, role below | Deck, team slide |
| Pull quote | Playfair 144, one phrase in italic | Deck, quote slide |
| Call-to-action band | Pink inset panel, huge capitals in Deep Plum, gray button with Deep Plum text | Website "Ready to change behavior for good?" (see differences) |
| Footer | Teal inset panel, a capitals statement, link columns, black logo | Website footer (see differences) |

**Buttons**: small capitals, 4px corners, an arrow that slides on hover. One main button per view. *(Website)*

**Status** (good, watch, behind, info) always shows a shape and a word as well as a colour: circle, diamond, square, ring. Status colours are not reused as chart colours.

## Charts and data

`charts.js` draws charts from ordinary HTML tables, so the numbers stay readable without the script and for screen readers ("Show data").

- **Chart colours, in this order** (`--chart-1` to `--chart-8`): Plum `#803E52`, deep Teal `#17999F`, Red `#FF4037`, Forest `#374C45`, deep Pink `#E356A2`, Sage `#63955B`, Deep Plum `#401320`, Gray `#7A7A7A`. Each is at least 3:1 on white. Checked with a colour-vision validator: neighbouring colours stay apart for people with colour-blindness (worst pair ΔE 8.7) and for everyone else (worst pair ΔE 25.6).
  - deep Teal, deep Pink and Sage are darker steps of brand Teal, Pink and Light Forest: the brand tints are too pale to see as thin lines or bars on white (Teal is 1.8:1).
  - Plum, Forest and Deep Plum are exact brand colours. The validator flags them as darker and greyer than an ideal chart palette; that is a deliberate choice to stay on brand.
- **On black or Deep Plum** charts switch automatically to Light Pink, deep Teal, Red, Light Forest and White. Checked the same way (worst colour-blind pair ΔE 11.6, all at least 3:1). Put charts on white, Gray, black or Deep Plum; on other bands, put the chart in a white card.
- Use colours in order and keep a colour with the same thing across a page (`data-color` on the table header). A ninth series goes into "Other".
- One value axis per chart. Thin bars (24px at most) with rounded ends, 2px lines, a legend when there are two or more series, labels in text colours, a light grid.
- Mark sample numbers with the `sample-tag` ("Sample data") until they are real.

## Images

- When the reader needs to understand a connection or repeat a process, show the relationship. In the one-pager, a sprinkler fills a can beside a timer. Its caption tells the reader what to measure. Use the same approach with a different drawing for a different idea. A short list can stand alone when a picture adds nothing. *(Style Guide, section 4, and the framework one-pager)*
- The gallery’s `.media--diagram` example uses an inline SVG with a viewBox and a plain-language caption. Give the complete meaning in text, keep the drawing local, and limit motion to one brief trace of the path. The last frame should make sense in print and when motion is off. *(Style Guide, section 4, and the accessibility checklist below)*

- Every image needs alt text saying what it shows; decorative art gets `alt=""` or `aria-hidden`.
- The framework ships **no photos**: no staff photos, no client work. The images in `templates/assets/` are abstract brand-colour art for placeholders. Replace them with approved photos.
- Use initials in round avatars until you have an approved, consented photo.
- The Brand Hub gives no rules for photography or icons beyond the visual-direction examples. *(Style Guide, section 4)* There is no Boncom icon set, so the framework uses only a few simple line icons (arrows, check, search).

## Writing

- Plain words, short sentences, sentence case for headings that aren't display titles.
- Say what the reader should do next. Name the one action. *(Brand Hub, Welcome: "change how people think, feel, and act")*

## Motion

- Headlines can rise in over 1.2s with a soft ease-out, and hovers take 0.3s. *(Website)* Cards and images settle over 0.8s.
- Everything still works with motion turned off: the framework respects "reduce motion" and stops the reveals.

## Accessibility checklist

- Text passes WCAG AA contrast (use surfaces; don't hand-pick colours).
- Every page has a skip link, one `h1`, headings in order, visible focus rings, alt text and labelled form fields.
- Charts keep their data table; status is never shown by colour alone.
- Pages work at 390px wide without sideways scrolling, and print cleanly.

## Where the sources differ

| What | Brand Hub says | Website / deck does | Framework uses |
|---|---|---|---|
| Black | `#000000` | Website uses `#050505` | `#000000` |
| Deep Plum | `#401320` | Website buttons use `#461B2A`; deck theme `#40131F` | `#401320` |
| Pinks | Pink `#F77ACE`, Light Pink `#F79FDA` | Website also uses `#FF96D4` and `#F7CCCE` | Brand Hub pinks only |
| Pink RGB | Style Guide prints R255 G122 B206 next to `#F77ACE` (which is R247 G122 B206) | — | The hex, `#F77ACE` |
| Button font | Mona Sans for everything | Website buttons use Inter SemiBold | Mona Sans |
| Mona Sans widths | — | Website loads widths 75–100% | Full 75–125% variable font |
| Deck theme colours | Brand hexes | Deck theme is off by 1–2 values (`FE4037`, `9EC8C9`, `C6DEDF`, `364C45`, `B5C1B3`, `FE7ACE`) and its theme fonts are Arial | Brand hexes and fonts |
| Call-to-action band | Pink `#F77ACE` | Website band is `#FF96D4` | Brand Pink with Deep Plum text (6.5:1) |
| Footer logo | Black or white logo only | Website footer runs a giant Forest wordmark edge to edge | Black logo with its clear space |
| Body weight | Mona Sans Light | Website body is Mona Sans 500 | Mona Sans Light (300); tables and controls one step heavier (450) for legibility |

## Not included

- **Staff photos, client work images, client names and contact details** from the Brand Hub or website: not for a public repo.
- **The Boncom font package** on Boncom's internal file share: the framework downloads the same open fonts from their public upstream releases instead (see SOURCES.md).
- **The PowerPoint and Word templates** themselves: the deck's theme colours and layouts were used as reference only.
- **Inter**: used on website buttons but not a brand font.
