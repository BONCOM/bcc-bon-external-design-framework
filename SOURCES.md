# Sources and licences

Every file in this repository either was made for it or comes from a source listed here. Raw downloads and captures are kept outside the repository; only the files listed under "Shipped" are committed.

## Licence summary

| What | Licence |
|---|---|
| Code: CSS, JavaScript, HTML templates and galleries, `tools/` | MIT ([LICENSE](LICENSE)) |
| Sample art in `*/templates/assets/` and the line icons in `components.css` | MIT, made for this framework |
| Fonts | SIL Open Font License 1.1, licence file beside each font |
| Boncom logos (`boncom/logos/`) | © Boncom. Brand artwork for Boncom work only. Not MIT. |
| The Visible Hand logos (`visible-hand/logos/`) | © The Visible Hand (Andrew Bagley). Draft use for Boncom's work with The Visible Hand, pending written confirmation. Not MIT. |

See [NOTICE.md](NOTICE.md) for the brand asset terms.

## Boncom: reference sources (not committed)

| Source | Captured | What was taken | Where it is used |
|---|---|---|---|
| [Boncom Brand Hub on Lingo](https://www.lingoapp.com/105369/s/Welcome-to-the-Boncom-Brand-Hub-djr6Xw?v=0), public sections: Welcome, Logo, Typography, Color, Presentations, Documents | 3 Dec 2026 | Brand rules, colour values, font names, logo files | `boncom/GUIDE.md`, `boncom/tokens.css`, `boncom/logos/` |
| Boncom Style Guide 2026 (seven-page PDF on the Brand Hub Welcome section) | 3 Dec 2026 | Logo clear space and brand mark (section 1), type roles (section 2), colour groups and values (section 3), visual direction (section 4) | `boncom/GUIDE.md`, `boncom/tokens.css` |
| [boncom.com](https://www.boncom.com), 18 public pages at 1440 and 390 | 3 Dec 2026 | Layout patterns, type scale and widths, radii, shadows, motion timings, component shapes | `boncom/components.css`, `boncom/GUIDE.md` |
| Brand Hub Example Deck (PowerPoint, 75 slides) | 3 Dec 2026 | Theme colour slots and fonts, table, process, team and quote slide layouts | `boncom/GUIDE.md`, `boncom/components.css`; tool tests use it only when a local copy is supplied |

Brand Hub items that were **gated** and not used: the font package on Boncom's internal file share, the font archive linked from the Style Guide PDF, and the Google Slides template (needs sign-in).

## Boncom: shipped fonts

All fonts come from their public upstream releases, not from the Brand Hub's internal package.

| File | Family | Version | Upstream | Processing | SHA-256 |
|---|---|---|---|---|---|
| `boncom/fonts/mona-sans-variable.woff2` | Mona Sans | 2.0.27 | [github/mona-sans release v2.0.27](https://github.com/github/mona-sans/releases/tag/v2.0.27), `fonts/webfonts/variable/MonaSansVF[wdth,opsz,wght].woff2` | Copied byte for byte | `875ad1fab0c1f4854927fa8086963fb6ddd4608b04a58b267cddf8a9d78f80d3` |
| `boncom/fonts/mona-sans-variable-italic.woff2` | Mona Sans Italic | 2.0.27 | same release, `MonaSansVF-Italic[wdth,opsz,wght].woff2` | Copied byte for byte | `ec496d04d5eb562acae2a5d60c3168719bb08d7d42b8228d56a28c2f486e3ee8` |
| `boncom/fonts/oswald-variable.woff2` | Oswald | 4.103 | [googlefonts/OswaldFont @ 8979526](https://github.com/googlefonts/OswaldFont/tree/89795261ac9eeb9aa8cd99f43982c4e4b0e53261), `fonts/webfonts/Oswald[wght].woff2` | Copied byte for byte | `1d7901c75959faac4964cf2e2811d8084ecc09dd73cb03be752941fc33c5d3bb` |
| `boncom/fonts/playfair-144pt-bold.woff2` | Playfair 144pt Bold | 2.203 | [clauseggers/Playfair release 2.203](https://github.com/clauseggers/Playfair/releases/tag/2.203), `VF-TTF/PlayfairRomanVF.ttf` | Instanced at opsz 144, wdth 100, wght 700; WOFF2 | `f93a152bcfb9e73335648a6fb5357b09a9749e8427bd25ed7deede503d62a382` |
| `boncom/fonts/playfair-144pt-black.woff2` | Playfair 144pt Black | 2.203 | same release, `PlayfairRomanVF.ttf` | Instanced at opsz 144, wdth 100, wght 900; WOFF2 | `93f4425e332dec0a065c3a95a7a4b1d113c8ecf1357077537ec64e8d0d9cd67a` |
| `boncom/fonts/playfair-144pt-bold-italic.woff2` | Playfair 144pt Bold Italic | 2.203 | same release, `PlayfairItalicVF.ttf` | Instanced at opsz 144, wdth 100, wght 700; WOFF2 | `322cf914b4d991584df87edc7aececccaffa6a5080cfcfe1fa67fc5b35642bb5` |
| `boncom/fonts/playfair-144pt-black-italic.woff2` | Playfair 144pt Black Italic | 2.203 | same release, `PlayfairItalicVF.ttf` | Instanced at opsz 144, wdth 100, wght 900; WOFF2 | `78703b249e7ed2c66ce6274109236b0e4063e6059c273d0bd62eb991f7e4d3fc` |

Licence files, copied verbatim from upstream: `boncom/fonts/OFL-MonaSans.txt`, `OFL-Oswald.txt`, `OFL-Playfair.txt`. Mona Sans reserves the font name "Mona", so its files ship unmodified. Playfair and Oswald reserve no names. The Playfair release has only variable fonts; the four static 144pt cuts are generated from it as the OFL allows. `boncom/fonts/fonts.json` records each file's axes, source and hash.

## Boncom: shipped logos

| File | Source | Processing | SHA-256 |
|---|---|---|---|
| `boncom/logos/logo-on-light.svg`, `boncom-wordmark-black.svg` | Brand Hub, Logo section, black SVG lockup (asset nqpvz5) | Cleaned SVG, tightened viewBox, paths unchanged | `e533fe3161607b932fc61a3ede0876bf10c6dae0fd80c92b4b6c21574a042b0d` |
| `boncom/logos/logo-on-dark.svg`, `boncom-wordmark-white.svg` | Brand Hub, Logo section, white SVG lockup (asset JGJ4yg) | Cleaned SVG, tightened viewBox, paths unchanged | `129879965a41a03a2a64edfa78216da97f13d56f66fe7fcf03a424dcdaa56033` |
| `boncom/logos/boncom-mark-black.svg` | Brand Hub black lockup (asset nqpvz5) | The "b" contours isolated, as the brand mark shown in Style Guide section 1 | `f53da43fb9987567548ad5b18d370545200b7b529733ef424f6fbbcd9bb5e4a4` |
| `boncom/logos/boncom-mark-white.svg` | Brand Hub white lockup (asset JGJ4yg) | The "b" contours isolated | `d1e5b01f263484143ca9d6f97bf584720f57f2b4d4db3a7b7dee227937396fb0` |

## Boncom: sample art

Made for this framework from brand colours. No photos.

| File | SHA-256 |
|---|---|
| `boncom/templates/assets/sample-arcs-plum.svg` | `8743e553dbf79bface4c38b047660caa172d636feabc4ac9c08595d42ebb8a34` |
| `boncom/templates/assets/sample-field.svg` | `00fb734c533ac0415c8fccf82d307bbd7a08ae4153bdb46190ffc4138ec3b9f3` |
| `boncom/templates/assets/sample-glow-bars.svg` | `5aa0b5647ee0553554da56a46e8cf2cfe0fca9b16250545053a7a72a3ec680a0` |
| `boncom/templates/assets/sample-rings-pink.svg` | `1706fa805deb4f032277f702e9f85654560772584d9ff6aa22dd8d4b8bf0b0c5` |
| `boncom/templates/assets/sample-wave-teal.svg` | `3f48886c8639ba1ccafaef96fc90f70e48d7752363b43870c6af3ad85747971e` |

## The Visible Hand: reference sources (not committed)

| Source | Captured | What was taken |
|---|---|---|
| [thevisiblehand.co](https://www.thevisiblehand.co/): home, about and contact pages at 1440 and 390 | 3 Dec 2026 | Colours, type, layout patterns, logo files |
| Radical Influence title and chapter cards (172-page Canva PDF of the course's slide cards, supplied to Boncom) | 3 Dec 2026 | Exact colour fills (yellow `#FFED00`, blue `#4180A8`, peach `#FDC8BE`, coral `#F44744`, black) and the embedded font names (Pragmatica Bold, Condensed Bold, Condensed Book) |

The course cards are set in **Pragmatica**, a commercial typeface from ParaType. It is **not included**; Archivo stands in. The course platform's shared stylesheet also lists FAIRE Sprig, a commercial font from [Faire Type](https://www.fairetype.com/fonts), but no captured page displays it; it is not included either.

## The Visible Hand: shipped fonts

Stand-ins chosen by Boncom until Andrew confirms the type: Archivo for Pragmatica on the course cards, Open Sans as used for body text on the course site. Both are open-licence.

| File | Family | Version | Upstream | Processing | SHA-256 |
|---|---|---|---|---|---|
| `visible-hand/fonts/archivo-variable.woff2` | Archivo | 2.001 | [Omnibus-Type/Archivo @ 2111276](https://github.com/Omnibus-Type/Archivo/tree/211127690e8ff106c36c935f7e5e697114cff103), `fonts/variable/Archivo[wdth,wght].ttf` | Full variable TTF encoded as WOFF2, not subset | `68476ed8cba00e8020e1feaa7d3ac225b947b07c0c7b25c84bfa2ee7721e7db4` |
| `visible-hand/fonts/archivo-variable-italic.woff2` | Archivo Italic | 2.001 | same commit, `Archivo-Italic[wdth,wght].ttf` | Same | `a6ea7eaf7ff7e4823f5795fc4439058b22a80beac4bb98ea3b5808aa024fbbdc` |
| `visible-hand/fonts/open-sans-variable.woff2` | Open Sans | 3.003 | [googlefonts/opensans @ 6cbc400](https://github.com/googlefonts/opensans/tree/6cbc400d4855abee59d85c4ed871d510399bce7b), `fonts/variable/OpenSans[wdth,wght].ttf` | Same | `8dbf3d44655c72437f2a9acc46579058dc7d3f82b2231cfdd82d0d6d61145674` |
| `visible-hand/fonts/open-sans-variable-italic.woff2` | Open Sans Italic | 3.003 | same commit, `OpenSans-Italic[wdth,wght].ttf` | Same | `6670f1b0660c86f673d2d04e3e5b2ce76a1208afd5c0f0916815786e6dbdfad5` |

Licence files, copied verbatim from upstream: `visible-hand/fonts/OFL-Archivo.txt`, `OFL-OpenSans.txt`. Neither reserves a font name.

## The Visible Hand: shipped logos

Downloaded from the public course site. No redistribution licence has been supplied; they are included as a draft for Boncom's work with The Visible Hand and must be confirmed by Andrew Bagley before the look is marked ready.

| File | Processing | SHA-256 |
|---|---|---|
| `visible-hand/logos/vh-square-mark.png` | Copied byte for byte | `4d26b4cf30ca3e42f555702cef7b0d3170662ac73ae405d7d4634972e5568b18` |
| `visible-hand/logos/vh-square-mark-transparent.png` | Flat background cleared | `b3afd6a2a5bb97c9ca539876f655641d5e0259c70d63a7f8886070bc28b94d12` |
| `visible-hand/logos/vh-square-mark-transparent-256.png` | Resized to 256 × 256 | `d63762f6879481ce530696bde87a76d3b9aae2b59d804d7c6c2165e9cfb52ed6` |
| `visible-hand/logos/vh-wordmark-hand.png` | Copied byte for byte | `62e9dcf01e7a3d7f74595f81565f602ce63013b268a58fef514e9e8c15919d15` |
| `visible-hand/logos/vh-wordmark-hand-600.png` | Resized to 600px wide | `16bad534617c7600120f68662ab92ba8779cb2c15c5a9b45c801080a2b4943f6` |

## The Visible Hand: sample art

Made for this framework from the course colours. No photos and no copy of the course's hand artwork.

| File | SHA-256 |
|---|---|
| `visible-hand/templates/assets/sample-coral-bar.svg` | `85bec8d8d8fcb6a5f0ae8d14ae3baa3ed25f0a68d1ffa327b65a0a2e40b021e2` |
| `visible-hand/templates/assets/sample-navy-shapes.svg` | `8d9c25850606331358badae7f0ae14a492f07033ea4511179666ef1f25f4a8d9` |
| `visible-hand/templates/assets/sample-peach-wedge.svg` | `a30d471092a6880e1990a4d490e4494104c19e912e8473698c10a8ce0017be60` |
| `visible-hand/templates/assets/sample-quarter-blue.svg` | `8aaba4d5db71f2a8113f56df4f03a5db28eaf5c3b906312c8e9bc1168250984a` |
| `visible-hand/templates/assets/sample-yellow-field.svg` | `1561058c30a1946b91f5f5140636b84b24e64e7dab355c5d7b484e3147d381ee` |

## Not included, and why

| Item | Why |
|---|---|
| The Brand Hub's PowerPoint, Keynote and Word templates | Brand material for Boncom staff; some document templates carry project details, names or costs. Only their theme colours and layouts were read. |
| Staff photos, client work images, client logos, names and contact details (Brand Hub, boncom.com) | Not for a public repository. Templates use initials, sample names and abstract art. |
| Andrew Bagley's portrait and course imagery (thevisiblehand.co) | Personal photo and course content; not cleared for redistribution. |
| Pragmatica (ParaType) | Commercial font used on the Radical Influence course cards. Named in `visible-hand/GUIDE.md`; Archivo stands in. |
| FAIRE Sprig | Commercial font listed in the course platform's stylesheet. Not used. |
| The Radical Influence card PDF, its halftone hand artwork and the photos in it | Course material owned by The Visible Hand. Only colour values and font names were read from it. |
| Andrew Bagley's story and quotes from his About page | Not approved for reuse yet. The About and home templates hold sample text. |
| Inter | Used for buttons on boncom.com but not a Boncom brand font. |
| The Brand Hub font package link and the Style Guide's font archive link | Internal links; the same open fonts come from their public releases. |

## Tools used to check the work (not shipped)

- Colour contrast: WCAG 2.2 relative-luminance formula, computed for every text and surface pair, then checked in a browser on every template and gallery.
- Chart palettes: a colour-vision validator (OKLab ΔE for normal vision and three kinds of colour blindness, plus contrast against the chart surface).
- Screenshots and layout checks: Chromium through Playwright at 1440 × 900 and 390 × 844.
