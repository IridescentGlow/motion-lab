# Motion Lab

Small, finished versions of the web effects studios ask for, each on its own page, and a front page built around my name.

**Live:** https://dagim-motion-lab.vercel.app

<a href="https://dagim-motion-lab.vercel.app"><img src="public/og/lab.jpg" width="820" alt="The front page: ዳግም in large Ge'ez letters on a deep cherry red, with the line Dagim means again."></a>

## The front page

ዳግም (dagim) means "again" in Ge'ez, and Ge'ez writes every syllable as one of seven orders of a base letter: ደ ዱ ዲ ዳ ዴ ድ ዶ. The hero treats each row as a set of keyframes. On load every letter of the name runs through its row and lands back on itself; the pointer wakes whichever letter it passes; scrolling away runs the three together.

The letters are drawn in WebGL2 (no library) from signed distance fields. `tools/build-geez-sdf.py` renders the 21 syllables from Noto Serif Ethiopic, turns each into a distance field and packs them into one 88 kB atlas; blending two fields gives clean, ink-like in-between shapes where morphing the outlines tears them. Without WebGL2, or with reduced motion, the same word is plain HTML text in the same place.

Under the name are two clocks for Addis Ababa: the time as most of the world writes it, and the same time on the Ethiopian clock, which counts the hours from dawn, with today's date on the Ethiopian calendar where the browser knows the month names.

The page also follows how it's being viewed. In forced colours (Windows contrast themes) the hero stays HTML text in the system's colours and the grain is off; with `prefers-contrast: more` the quieter text steps up a shade; with Data Saver on, the recordings wait for a click instead of playing themselves. Back from a demo returns to the same place on the page.

## The pieces

<a href="https://dagim-motion-lab.vercel.app/demos/coffee-origins/"><img src="public/clips/coffee-origins.webp" width="160" alt="Coffee origins"></a> <a href="https://dagim-motion-lab.vercel.app/demos/pour-over/"><img src="public/clips/pour-over.webp" width="160" alt="Pour-over in 3D"></a> <a href="https://dagim-motion-lab.vercel.app/demos/festival-type/"><img src="public/clips/festival-type.webp" width="160" alt="Festival poster"></a> <a href="https://dagim-motion-lab.vercel.app/demos/page-transitions/"><img src="public/clips/page-transitions.webp" width="160" alt="Page transitions"></a> <a href="https://dagim-motion-lab.vercel.app/demos/magnetic-hero/"><img src="public/clips/magnetic-hero.webp" width="160" alt="Magnetic hero"></a>

| Demo | What it shows | Built with | Code |
| --- | --- | --- | --- |
| [Coffee origins](https://dagim-motion-lab.vercel.app/demos/coffee-origins/) | A pinned section that scrolls sideways through four panels, with contour lines that draw themselves. Links, the Tab key and shared addresses all reach a region off to the side | GSAP ScrollTrigger (`containerAnimation`), Lenis, SVG | [coffee-origins/](demos/coffee-origins/) |
| [Pour-over in 3D](https://dagim-motion-lab.vercel.app/demos/pour-over/) | A product model that turns, tips and swings round with the scroll, with a note at each angle (without WebGL, the notes read as a list) | three.js (`LatheGeometry`, `RoomEnvironment`), GSAP ScrollTrigger | [pour-over/](demos/pour-over/) |
| [Festival poster](https://dagim-motion-lab.vercel.app/demos/festival-type/) | Variable-font type whose width and weight follow the scroll, and a ticker that leans into scroll speed | GSAP SplitText and ScrollTrigger, Bricolage Grotesque (variable) | [festival-type/](demos/festival-type/) |
| [Page transitions](https://dagim-motion-lab.vercel.app/demos/page-transitions/) | A project card whose drawing grows into its own page and shrinks back; back/forward, Escape and shared links all work | GSAP Flip, History API | [page-transitions/](demos/page-transitions/) |
| [Magnetic hero](https://dagim-motion-lab.vercel.app/demos/magnetic-hero/) | A custom cursor, headline letters and buttons that lean toward the pointer, and a record that tilts | GSAP quickTo and SplitText, SVG | [magnetic-hero/](demos/magnetic-hero/) |

Coffee origins also comes as a [section for Shopify themes](shopify/), where each coffee is a product picked in the theme editor.

Every demo:

- works on phones (checked from 320 px wide, and held sideways) as well as desktop;
- respects `prefers-reduced-motion` with a still, readable layout (and pointer effects only run with a mouse);
- passes an axe-core accessibility check at 1440 and 390 px wide, with no violations;
- shares one thin bar (back to the lab, the next piece, the code, and a way to get in touch) and a page transition from the front page. The bar's text stays readable on every background it passes over, on touch screens each link answers a fingertip-sized area, and it comes first in the keyboard and screen-reader order, as it does on screen;
- uses no paid plugins or licensed assets (the 3D model is built in code, the font is open source).

The brands on the demo pages (Buna Street Roasters, Tula Ceramics, Shega Sound Week, Gojo Architects, Kuru Records) are fictional.

## Run it

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # static output in dist/
```

Rebuilding the hero atlas and the font subsets (only needed if the glyphs or fonts change):

```sh
python3 -m venv .venv && .venv/bin/pip install fonttools brotli numpy scipy pillow
.venv/bin/python tools/build-geez-sdf.py "NotoSerifEthiopic[wdth,wght].ttf" "HostGrotesk[wght].ttf"
git show c686ed5:public/fonts/bricolage-grotesque-latin.woff2 > /tmp/bricolage-latin.woff2
.venv/bin/python tools/subset-bricolage.py /tmp/bricolage-latin.woff2
```

`tools/subset-bricolage.py` cuts the demos' text font to the characters they show (79 kB, all three axes kept) and prints the `unicode-range` for `src/base.css`; run it again if a demo gains a character outside printable ASCII.

Fonts: Host Grotesk, Noto Serif Ethiopic and Bricolage Grotesque, all under the SIL Open Font License (texts in `public/fonts/`).

## Hire me

I'm Dagim Kassa, a front-end developer in Ethiopia (UTC+3). I build sections like these for studios and site owners, part-time, and invoice through PayPal.

- Email: contactphazotron@gmail.com
- Portfolio: https://s0larisx.vercel.app
- Upwork: https://www.upwork.com/freelancers/~01acc3af874801062a
- Fiverr: https://www.fiverr.com/sellers/solaris_x
- Contra: https://contra.com/dagim_demissie_oygpyjmo
