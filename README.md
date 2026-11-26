# Motion Lab

Small, finished versions of the web effects clients ask for, each on its own page:

| Demo | What it shows | Built with |
| --- | --- | --- |
| [Coffee origins](demos/coffee-origins/) | A pinned section that scrolls sideways through four panels, with contour lines that draw themselves | GSAP ScrollTrigger (`containerAnimation`), Lenis, SVG |
| [Pour-over in 3D](demos/pour-over/) | A product model that turns, tips and swings round with the scroll, with a note at each angle | three.js (`LatheGeometry`, `RoomEnvironment`), GSAP ScrollTrigger |
| [Festival poster](demos/festival-type/) | Variable-font type whose width and weight follow the scroll, and a ticker that leans into scroll speed | GSAP SplitText and ScrollTrigger, Bricolage Grotesque (variable) |
| [Page transitions](demos/page-transitions/) | A project card whose drawing grows into its own page and shrinks back; back/forward, Escape and shared links all work | GSAP Flip, History API |
| [Magnetic hero](demos/magnetic-hero/) | A custom cursor, headline letters and buttons that lean toward the pointer, and a record that tilts | GSAP quickTo and SplitText, SVG |

Every demo:

- works on phones (checked at 390 px wide) as well as desktop;
- respects `prefers-reduced-motion` with a still, readable layout (and pointer effects only run with a mouse);
- uses no paid plugins or licensed assets (the 3D model is built in code, the font is open source).

The brands on the demo pages (Buna Street Roasters, Tula Ceramics, Shega Sound Week, Gojo Architects, Kuru Records) are fictional.

## Run it

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # static output in dist/
```

## Hire me

I'm Dagim Kassa, a front-end developer in Ethiopia (UTC+3). I build sections like these for studios and site owners, part-time, and invoice through PayPal.

- Portfolio: https://s0larisx.vercel.app
- Upwork: https://www.upwork.com/freelancers/~01acc3af874801062a
- Fiverr: https://www.fiverr.com/sellers/solaris_x
- Contra: https://contra.com/dagim_demissie_oygpyjmo
