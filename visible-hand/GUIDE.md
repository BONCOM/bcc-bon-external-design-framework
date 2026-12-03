# The Visible Hand look (draft)

How pages for The Visible Hand should look, in plain words. Every rule says where it comes from, so you can check it or change it.

> **This is a draft.** Andrew Bagley has not approved any of it yet. The colours, fonts, logo use and sample copy all need his sign-off before anything made with this look goes out under The Visible Hand's name. The questions to ask him are listed in [Open questions for Andrew](#open-questions-for-andrew).

**Sources used**

| Short name | What it is | Files in the capture folder |
|---|---|---|
| Site | The public course site, [thevisiblehand.co](https://www.thevisiblehand.co/): home, About and Contact, captured on 3 December 2026 at 1440 and 390 pixels wide | `screenshots/home-1440-fold.png`, `screenshots/about-1440-fold.png`, `screenshots/contact-1440-fold.png` and their 390 versions |
| Capture notes | Measured CSS from the same capture: colours, fonts, sizes, buttons, spacing, logo files | `SUMMARY.md`, `site-styles.json` |
| My Story poster | The About page's video poster: yellow field, blue quarter circle, see-through coral bar, black "RADICAL INFLUENCE" box | `images/about-my-story-poster.png` |
| Contact artwork | The Contact page image: peach wedge, yellow corner, faint engraved brain | `images/contact-brain-composite.png` |
| Course images | The home page course cards: the peach homework and quiz collage with blue "RADICAL INFLUENCE" boxes and yellow highlighter bars, and the lesson mockups | `images/course-working-sessions.png`, `images/course-principles.png` |
| About composite | The About page portrait set against a big blue circle off the left edge and a peach block | `images/about-portrait-composite.png`, `screenshots/about-1440-fold.png` (the portrait itself is not used) |
| Course cards | The course's own title and chapter cards ("Radical Influence – Title & Chapter Cards", a 172-page Canva PDF supplied on 3 December 2026). Exact colour fills and font names. | `radical-influence-cards/cards.pdf` |

The capture folder is a local reference archive. It is not part of this repo, and nothing in it was copied here except the two logo files (see [SOURCES.md](../SOURCES.md)). Where the site and the posters differ, this guide says which one it follows and why, in [Where the sources differ](#where-the-sources-differ).

---

## The feeling

- **Two moods.** The site is calm: white pages, navy headings, gray text and muted blue buttons. The posters are loud: a yellow field, huge black capitals, a blue quarter circle, a peach wedge and a see-through coral bar. Use the calm for anything people read, and the loud for openers and calls to action. *(Site, home and About; My Story poster)*
- **One loud moment per view.** A poster hero, a yellow call-to-action band or a label box. Not all three on one screen.
- **The line to use** when a page needs one: "Turning psychology into performance." It is a headline on the home page. *(Site, home)*
- **Talk to the reader.** The site uses plain questions ("So you're interested in behavior change?"), first-person stories and specific outcomes. *(Capture notes, Voice)*

## Logo

- There are two logos, and both are **PNG images taken from the site**. *(Capture notes, Logos and imagery)*
  - **Square mark**: "THE VISIBLE HAND" stacked in black capitals. The home page uses it at 50px in the header and footer.
  - **Hand wordmark**: "THE VISIBLE HAND" in blue over an engraved open hand. The About and Contact headers use it at 200px wide on off-white.
- **Flag: no vector file and no licence.** No SVG, EPS or PDF version was found, and Andrew has not given written permission to reuse the files. They are included as a draft only. Get vectors and a written OK before this look is marked ready.
- **The wordmark has an off-white background baked into the image.** Only put it on off-white `#EFEDE9` (`.surface-offwhite`). On any other colour, a light box shows around it.
- **The square mark** goes on white as the transparent version. On charcoal, use the original file with its own light tile, the way the site's home footer does.
- Don't recolour the logos, crop the hand, stretch them or add effects.
- **Clear space**: the site gives no rule. The framework keeps at least a quarter of the logo's height clear on every side. This needs Andrew's confirmation.

**Files** (in `logos/`; hashes and processing in [SOURCES.md](../SOURCES.md)):

| File | What it is | Used in |
|---|---|---|
| `vh-wordmark-hand.png` | The site's wordmark, byte for byte (1000 × 483) | Master; not used by pages |
| `vh-wordmark-hand-600.png` | The same, resized to 600px wide | Off-white headers and footers |
| `vh-square-mark.png` | The site's square mark, byte for byte (1000 × 1000), light background | Charcoal footer |
| `vh-square-mark-transparent.png` | The square mark with its flat background cleared | Master for the small version |
| `vh-square-mark-transparent-256.png` | The same at 256 × 256 | White headers, browser tab icon |

**How the templates use them.** Pages point straight at the PNG files with a `data-brand-logo` attribute, for example:

```html
<img data-brand-logo src="../logos/vh-wordmark-hand-600.png" alt="The Visible Hand" width="600" height="290">
```

`data-brand-logo` marks the image as the brand logo so a person or a tool can find and swap it in one place when better files arrive. Keep the `width` and `height` attributes: they stop the page jumping while the image loads. The CSS sets the displayed size.

## Colour

The site uses only a few colours: white, gray text, navy headings, a muted blue for buttons, off-white bands and a charcoal footer. Yellow shows up on About, and the posters add peach and coral. *(Capture notes, Colours)* The course cards confirm the poster colours exactly: yellow, blue, peach, coral and black. *(Course cards)*

The cards come in two kinds. **Title cards** (Welcome, each module, each principle): a white strip on the left with a blue quarter circle and the halftone hand, a coral bar across the hand, a yellow panel with the black "RADICAL INFLUENCE" box and a black capital title, and a peach corner. **Chapter cards** (lessons): steel blue all over, the hand with the white square logo on its palm, a small white "MODULE 1" label and a yellow capital title. *(Course cards)*

| Name | Hex | Token | Where it comes from | Use it for |
|---|---|---|---|---|
| Navy | `#161E2A` | `--vh-navy` | Site CSS: headings and the hero scrim | Headings, dark bands |
| Gray | `#595959` | `--vh-gray` | Site CSS: paragraph text | Body text |
| White | `#FFFFFF` | `--vh-white` | Site CSS | Page background |
| Off-white | `#EFEDE9` | `--vh-offwhite` | Site CSS: About and Contact header, footer and essay band | Quiet bands, headers and footers with the wordmark |
| Charcoal | `#343332` | `--vh-charcoal` | Site CSS: home footer | Dark footer |
| Yellow | `#FFED00` | `--vh-yellow` | Course cards (exact fill); also site CSS and the Contact artwork | Poster fields, call-to-action bands, the highlighter |
| Blue | `#4180A8` | `--vh-blue` | Course cards (exact fill, chapter card background); also site CSS buttons | Quarter circles, big shapes, blue bands with yellow poster titles |
| Peach | `#FDC8BE` | `--vh-peach` | Course cards (exact fill, the corner wedge) | Wedges, warm bands |
| Coral | `#F44744` | `--vh-coral` | Course cards (exact fill of the bar across the hand; it looks see-through because it multiplies over the hand) | The bar, energy bands |

**Colours made for this look.** These are not on the site. Each one is a step of a brand colour, made so text passes WCAG AA.

| Name | Hex | Token | Why it exists |
|---|---|---|---|
| Deep blue | `#2F7097` | `--vh-blue-deep` | The site's blue with white text is only 4.3:1, under the 4.5:1 AA line. Deep blue is the same hue, a step darker, at 5.4:1. Buttons and links use it. |
| Darker blue | `#174763` | `--theme-link-visited` | Visited links and button hover (9.9:1 on white). The site lightens buttons on hover instead. |
| Blue tint | `#C3DBEC` | `--vh-blue-tint` | Soft bands and the "good" status background. Navy text on it is 11.7:1. |
| Coral wash | `#FDE0E0` | `--theme-tint-1` | The "behind" status background only. |

**Contrast rules** (WCAG AA, worked out for these exact colours):

- Body text: gray on white 7.0:1, gray on off-white 6.0:1, navy on white 16.8:1, white on navy 16.8:1, white on charcoal 12.6:1, black on yellow 17.4:1, navy on peach 11.3:1, navy on coral 5.9:1.
- **Yellow on white is 1.2:1.** Yellow is only ever a background, a shape or the highlighter bar behind dark text. Never yellow text on white, and never a yellow chart mark on white.
- **White on coral is 2.8:1**, so text on coral is navy.
- **White on the site blue `#4180A8` is 4.3:1**, so that blue is for shapes only. Buttons and links use deep blue.
- On navy and charcoal, yellow text is fine (13.9:1 and 10.4:1). On the deep blue band it is only 4.47:1, so there it is kept for big type.

**Surfaces.** Put a surface class on a section, panel or card. Text, links, rules, buttons, the highlighter, focus rings and chart colours inside it switch to pairs that pass AA. Don't set text colours by hand. The shared class names from the Boncom look still work, so a template written for either look reads well in both:

| Visible Hand class | Shared names that map onto it | Text | Button |
|---|---|---|---|
| `.surface-white` | — | Gray, navy headings | Deep blue |
| `.surface-offwhite` | `.surface-gray` | Gray, navy headings | Deep blue |
| `.surface-yellow` | `.surface-red` | Black | Black |
| `.surface-navy` | `.surface-black` | White, yellow accents | Yellow, black text |
| `.surface-charcoal` | `.surface-deep-plum` | White, yellow accents | Yellow, black text |
| `.surface-blue` (deep blue) | `.surface-plum`, `.surface-forest` | White | White, blue text |
| `.surface-blue-tint` | `.surface-teal`, `.surface-teal-tint` | Navy | Navy |
| `.surface-peach` | `.surface-forest-tint`, `.surface-pink-tint` | Navy | Navy |
| `.surface-coral` | `.surface-pink` | Navy | Navy |
| `.surface-gradient` | — | White (navy into deep blue) | Yellow, black text |

**Never invent colours.** Every colour in a page should come from `tokens.css`.

## Type

| Role | Framework font | What the source uses | Source |
|---|---|---|---|
| Poster titles (`.display`): heavy, tight capitals ending in a full stop, like "MY STORY." | **Archivo**, weight 850, width 104%, capitals | **Pragmatica Bold**, capitals | Course cards (embedded font); My Story poster |
| Headings (`h2`–`h4`, `.headline`) | Archivo Extra Bold, mixed case | Fira Sans Bold, navy | Capture notes, Typography |
| Labels (`.eyebrow`), like "MODULE 1" | Archivo at 80% width, capitals | **Pragmatica Condensed** Bold (the "RADICAL INFLUENCE" box) and Book ("MODULE 1") | Course cards (embedded font) |
| Body, lede, navigation, buttons | **Open Sans**, 400 for text, 700 for buttons, 18px at desktop and 16px on phones | Open Sans, the same sizes | Capture notes, Typography |
| Quotes | Open Sans italic | Open Sans italic testimonials | Site, home |
| Subhead (`.serif`) | Archivo Extra Bold italic | Fira Sans Bold italic H4 on About | Site, About |

- **The course's own font is Pragmatica**, a commercial typeface from ParaType, in Bold, Condensed Bold and Condensed Book. *(Course cards)* It needs a paid web licence, so it is **not included**. If Andrew holds a web licence, add the files and change `--theme-font-heading` and `--theme-font-condensed` in `tokens.css`.
- **Archivo stands in for Pragmatica.** Like Pragmatica it is a plain grotesque, and its width axis covers both the normal and the condensed cuts. Open Sans is what the site really uses for body text. Both are free, open-licence fonts (SIL OFL 1.1) and ship in `fonts/` with their licences.
- **Fira Sans is the main alternative.** It is what the site's headings really use, and it is open-licence (SIL OFL 1.1). It is not shipped. To switch, add its files and change `--theme-font-heading` in `tokens.css`. It is lighter and narrower than the poster capitals, which is why Archivo is the draft choice.
- **FAIRE Sprig is not included.** It is a commercial serif from Faire Type. It shows up in the course platform's shared stylesheet but was not seen on any captured page. It needs a paid licence, so it is left out. If Andrew wants a serif, Fraunces is the nearest open-licence option; it is not included either.
- **The highlighter** (`.hl`): a yellow bar behind the lower half of one word or phrase per heading, like "Homework" on the course cards. On dark bands it becomes yellow text instead. *(Course images)*
- **The label box** (`.label-box`): white capitals in a black box, as on the posters, or a blue box, as on the course cards. *(My Story poster; course images)*
- There is no serif in this look. `.serif` is kept so shared templates still work, and is drawn as a heavy italic.
- Numbers in tables and KPI tiles use tabular figures so columns line up.

## Layout and shapes

- **Width**: content up to 1340px wide with 40px edges at desktop and 20px on phones. *(Capture notes, Layout)*
- **Corners**: 4px on buttons, cards, tags and fields. Bands run edge to edge with square corners. *(Capture notes, Layout)*
- **Shadows**: cards get `0 4px 20px rgba(0,0,0,.075)`; small lifts get `0 2px 10px rgba(0,0,0,.1)`. *(Capture notes, Layout)*
- **Buttons**: 50px tall, bold Open Sans in sentence case, 4px corners. *(Capture notes, Buttons)*

**Three pieces of its own.** These come from the posters and are not in the Boncom look:

| Class | What it is | Source |
|---|---|---|
| `.label-box` | The black "RADICAL INFLUENCE" block. One per view, above a title. Variants: `--blue` (as on the course cards), `--sm`, `--wide`. It turns white with black text on dark and blue bands. | My Story poster; course images |
| `.vh-shapes` | Flat decorative shapes inside a band: `__circle` (blue quarter circle), `__wedge` (peach triangle), `__block` (yellow block) and `__bar` (see-through coral bar). `--alt` mirrors them; `--edge` puts a big round circle half off the left edge. | My Story poster; Contact artwork; About composite |
| `.hero--poster` | A yellow hero with a white strip on the left that carries the circle and the bar. `.hero--edge` is the quieter About version. | My Story poster; About composite |

Rules for the shapes:

- Put `.vh-shapes` first inside a band and always mark it `aria-hidden="true"`. The band becomes the frame.
- Use two or three shapes per band at most, and keep text clear of them.
- The coral bar sits under the other shapes and is multiplied with the band, so it turns orange where it crosses yellow, as on the poster.
- On phones the bar is hidden in the poster hero and the edge wedge is hidden. Below 1200px wide the yellow block shrinks to a strip along the top, so it never sits behind text.

## Components

Every component is in [components.html](components.html) with its markup. The ones with a source:

| Component | Looks like | Source |
|---|---|---|
| Header | White bar, square mark left, plain links right; the current page gets the yellow highlighter. `--wordmark` is an off-white band with the hand wordmark | Site, home; Site, About and Contact |
| Poster hero | Yellow field, label box, huge black capitals, white strip with the blue circle and coral bar | My Story poster |
| Page header | Full-width yellow or off-white band, label box, title, key facts, a blue quarter circle and a peach wedge on the right | My Story poster; Contact artwork |
| Cards | White, 4px corners, soft shadow, no border | Site, home course cards |
| Numbered list rows | Off-white rows that turn yellow on hover | Judgement, from the About page's off-white band and yellow call-to-action |
| KPI tiles | White tiles with a yellow top edge | Judgement: the yellow edge ties the tiles to the posters |
| Coloured table headers | Yellow, deep blue, blue tint, peach, coral | Poster colours, in poster order |
| Testimonial cards | Open Sans italic, name and role below | Site, home |
| Call-to-action band | Yellow band, label box, black capitals, black button | Site, About call-to-action; My Story poster |
| Footer | Off-white band with the hand wordmark; or charcoal with the square mark on its light tile (`.site-footer--dark`) | Site, About and Contact; Site, home |

**Status** (good, watch, behind, info) always shows a shape and a word as well as a colour: circle, diamond, square, ring. The site has no green, so **good is blue** (blue tint with a dark blue word), watch is yellow and behind is coral. This needs Andrew's OK.

## Charts and data

`charts.js` draws charts from ordinary HTML tables, so the numbers stay readable without the script and for screen readers ("Show data").

- **Chart colours, in this order** (`--chart-1` to `--chart-8`): blue `#297CAE`, coral `#F44744`, teal `#009589`, ochre `#B08505`, violet `#7555A8`, green `#418E47`, pink `#CD568B`, rust `#944E21`.
  - The brand colours can't be used as they are. Yellow and peach are too pale, and the site blue is too gray to tell apart from its neighbours. So the set uses the exact brand coral (3.6:1 on white), keeps the brand hues where it can (a deeper blue, ochre for yellow) and adds steps that pass.
  - **Checked with the dataviz palette validator** (`--mode light --surface #FFFFFF`): all checks pass. Every colour sits in the right lightness band and above the chroma floor, and each is at least 3:1 on white. The worst pair next to each other for colour-blind readers is pink and green, ΔE 8.1 (deutan); for everyone else it is rust and pink, ΔE 17.9.
  - **With `--pairs all` it fails** (teal and green, ΔE 8.6). For charts where every series can sit next to every other (scatter plots, maps), use four series or fewer, or label them directly.
- **Put charts on white or in white cards.** On off-white, the ochre step drops under 3:1.
- **On navy and charcoal** the first five colours switch to a lifted set: `#51A1D5`, `#EE6E67`, `#32AE9B`, `#BA9C13`, `#A67AD6`. Checked the same way with `--mode dark` on both `#161E2A` and `#343332`: all pass, worst colour-blind pair ΔE 9.3, all at least 3:1.
- **The deep blue band is not for charts.** Its chart colours fall back to white, yellow and peach, which is fine for a single highlighted bar but not a real chart.
- **Yellow is never a chart mark on white.**
- Use colours in order and keep a colour with the same thing across a page. A ninth series goes into "Other".
- Mark sample numbers with the `sample-tag` ("Sample data") until they are real.

## Images

- **The framework ships no photos.** No portrait of Andrew, and none of the site's captured images (portraits, course screenshots, video stills, testimonial stars).
- The images in `templates/assets/` are abstract art made for this repo from the brand shapes and colours. They are placeholders. Replace them with approved images.
- **People get initials** in round avatars until there is an approved, consented photo.
- The site's own imagery is engraved anatomy drawings (the hand, a brain), warm editorial portraits and course mockups. *(Capture notes, Logos and imagery)* Ask Andrew for approved versions before using any of them.

## Writing

- The templates are about the course, **Radical Influence**: eight modules, 26 lessons and 50 behavior-change principles, with homework, quizzes and working sessions. These counts come from the home page. *(Site, home)*
- **Everything else is sample content**: module titles, cohort numbers, survey results, names and quotes. Every template says so on the page.
- The About template and the teacher section on the home page hold **sample text** where Andrew's story goes. His public About page tells that story, but the framework doesn't repeat or quote it until he approves the words.
- The site lists brands Andrew worked on and shows a course price. Neither is repeated here.
- Plain words, short sentences, sentence case for headings that aren't poster titles. American spelling ("behavior"), as on the site.

## Motion

- The site barely moves: block transitions take 0.4s and buttons change over 0.2s on hover. *(Capture notes, Motion)* The framework's shared motion is similar, and headings can rise in once on load.
- Everything still works with motion turned off: the framework respects "reduce motion".

## Accessibility checklist

- Text passes WCAG AA contrast (use surfaces; don't hand-pick colours).
- Every page has a skip link, one `h1`, headings in order, visible focus rings, alt text and labelled form fields.
- Charts keep their data table; status is never shown by colour alone.
- Shapes are always `aria-hidden`.
- Pages work at 390px wide without sideways scrolling, and print cleanly.

## Where the sources differ

| What | Site | Posters and artwork | Framework uses |
|---|---|---|---|
| Heading font | Fira Sans Bold, mixed case | Pragmatica Bold capitals (course cards) | Archivo, heavy; capitals for poster titles, mixed case for headings |
| Button colour | `#4180A8` with white text (4.3:1, fails AA) | — | Deep blue `#2F7097` (5.4:1) |
| Button hover | Lighter (brightness 120%) | — | Darker blue `#174763`, so text stays readable |
| Blue | `#4180A8` | `#4180A8` on the course cards; `#4B8BB2` in the compressed My Story poster image | `#4180A8` for shapes. Yellow titles on it are 3.6:1, fine for poster-size type only, so blue bands with smaller text use deep blue `#2F7097` |
| Yellow | `#FFED00` | `#FEEF00` on the My Story poster; `#FFED00` in the Contact artwork | `#FFED00` |
| Coral | — | `#F44744` on the course cards, multiplied over the hand. It looks like `#F77270` in the compressed web poster | `#F44744`. Multiplied over yellow it turns orange, as on the cards |
| About header | Wordmark centred on its own | — | Wordmark left, links right, so all headers work the same way |
| Status colours | No status colours on the site | — | Blue for good, yellow for watch, coral for behind |
| Bands | Full width | Full bleed | Full width with square corners |

## Open questions for Andrew

1. **Colours.** Are the nine colours above right? Is the coral right (it was sampled from a see-through bar)? Is it OK to use the darker blue `#2F7097` for buttons and links, since the site blue doesn't pass with white text?
2. **Fonts.** The course cards use Pragmatica. Is there a web licence for it? If not, is Archivo a fair stand-in, or would he rather use Fira Sans, as the site does?
3. **Logo files and licence.** Can he send vector logos (SVG or PDF), a version of the wordmark without the off-white background, and written permission to use them?
4. **Logo clear space and minimum size.** Is there a rule?
5. **Status colours.** Is blue OK for "good" (there is no green), with yellow for "watch" and coral for "behind"?
6. **Course name and line.** Can pages use the name "Radical Influence" and the line "Turning psychology into performance."?
7. **About copy.** Can he send a short approved bio and one quote for the About and home templates? They hold sample text for now.
8. **The yellow highlighter.** Is the yellow bar behind one word per heading a fair reading of the course cards, and OK to use widely?
9. **Portrait.** Which photo of him, if any, can replace the sample art on the About template?
10. **Module count.** The site home page says eight modules; the course cards run from Module 1 to Module 10. Which is current? The templates use eight as sample content.

## Not included

- **Photos**: Andrew's portrait, the About composite, course screenshots, video stills and the testimonial stars.
- **Pragmatica** (commercial, ParaType): the course cards' font. Archivo stands in.
- **FAIRE Sprig** (commercial), **Fira Sans** and **Fraunces** (open, but not chosen for the draft), and the site's icon and platform fonts (Font Awesome, Inter).
- **The course card PDF itself**, the halftone hand artwork and the photos in it. Only its colour values and font names were used.
- **Prices, checkout and login pages**, and the brand names from Andrew's career story.
- **Real testimonials** from the site. All quotes in the templates are invented samples.
