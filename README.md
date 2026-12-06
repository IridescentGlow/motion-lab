# Motion Lab

Small, finished versions of the web effects clients ask for, each on its own page.

**Live:** https://dagim-motion-lab.vercel.app (the front page plays a 12-second recording of each demo)

<a href="https://dagim-motion-lab.vercel.app/demos/coffee-origins/"><img src="public/clips/coffee-origins.webp" width="160" alt="Coffee origins"></a> <a href="https://dagim-motion-lab.vercel.app/demos/pour-over/"><img src="public/clips/pour-over.webp" width="160" alt="Pour-over in 3D"></a> <a href="https://dagim-motion-lab.vercel.app/demos/festival-type/"><img src="public/clips/festival-type.webp" width="160" alt="Festival poster"></a> <a href="https://dagim-motion-lab.vercel.app/demos/page-transitions/"><img src="public/clips/page-transitions.webp" width="160" alt="Page transitions"></a> <a href="https://dagim-motion-lab.vercel.app/demos/magnetic-hero/"><img src="public/clips/magnetic-hero.webp" width="160" alt="Magnetic hero"></a>

| Demo | What it shows | Built with | Code |
| --- | --- | --- | --- |
| [Coffee origins](https://dagim-motion-lab.vercel.app/demos/coffee-origins/) | A pinned section that scrolls sideways through four panels, with contour lines that draw themselves | GSAP ScrollTrigger (`containerAnimation`), Lenis, SVG | [coffee-origins/](demos/coffee-origins/) |
| [Pour-over in 3D](https://dagim-motion-lab.vercel.app/demos/pour-over/) | A product model that turns, tips and swings round with the scroll, with a note at each angle | three.js (`LatheGeometry`, `RoomEnvironment`), GSAP ScrollTrigger | [pour-over/](demos/pour-over/) |
| [Festival poster](https://dagim-motion-lab.vercel.app/demos/festival-type/) | Variable-font type whose width and weight follow the scroll, and a ticker that leans into scroll speed | GSAP SplitText and ScrollTrigger, Bricolage Grotesque (variable) | [festival-type/](demos/festival-type/) |
| [Page transitions](https://dagim-motion-lab.vercel.app/demos/page-transitions/) | A project card whose drawing grows into its own page and shrinks back; back/forward, Escape and shared links all work | GSAP Flip, History API | [page-transitions/](demos/page-transitions/) |
| [Magnetic hero](https://dagim-motion-lab.vercel.app/demos/magnetic-hero/) | A custom cursor, headline letters and buttons that lean toward the pointer, and a record that tilts | GSAP quickTo and SplitText, SVG | [magnetic-hero/](demos/magnetic-hero/) |

Every demo:

- works on phones (checked at 390 px wide) as well as desktop;
- respects `prefers-reduced-motion` with a still, readable layout (and pointer effects only run with a mouse);
- passes an axe-core accessibility check at 1440 and 390 px wide, with no violations;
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

- Email: contactphazotron@gmail.com
- Portfolio: https://s0larisx.vercel.app
- Upwork: https://www.upwork.com/freelancers/~01acc3af874801062a
- Fiverr: https://www.fiverr.com/sellers/solaris_x
- Contra: https://contra.com/dagim_demissie_oygpyjmo
