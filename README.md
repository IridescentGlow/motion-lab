# Motion Lab

Small, finished versions of the web effects clients ask for, each on its own page:

| Demo | What it shows | Built with |
| --- | --- | --- |
| [Coffee origins](demos/coffee-origins/) | A pinned section that scrolls sideways through four panels, with contour lines that draw themselves | GSAP ScrollTrigger (`containerAnimation`), Lenis, SVG |
| [Pour-over in 3D](demos/pour-over/) | A product model that turns, tips and swings round with the scroll, with a note at each angle | three.js (`LatheGeometry`, `RoomEnvironment`), GSAP ScrollTrigger |
| [Festival poster](demos/festival-type/) | Variable-font type whose width and weight follow the scroll, and a ticker that leans into scroll speed | GSAP SplitText and ScrollTrigger, Bricolage Grotesque (variable) |

Every demo:

- works on phones (checked at 390 px wide) as well as desktop;
- respects `prefers-reduced-motion` with a still, readable layout;
- uses no paid plugins or licensed assets (the 3D model is built in code, the font is open source).

The brands on the demo pages (Buna Street Roasters, Tula Ceramics, Shega Sound Week) are fictional.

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
