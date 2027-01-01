# Coffee origins for Shopify

The [coffee origins](https://dagim-motion-lab.vercel.app/demos/coffee-origins/) scroll as a section for Online Store 2.0 themes. Each coffee is a block with a product picked in the theme editor, so its link, price and "Sold out" come from the shop and stay right.

## Add it to a theme

Work on a copy of the theme (Online Store > Themes > Duplicate), then in Edit code:

1. Copy `sections/coffee-origins.liquid` into the theme's `sections` folder.
2. Put `gsap.min.js` and `ScrollTrigger.min.js` into its `assets` folder. Both come from the [`gsap` package](https://www.npmjs.com/package/gsap), under GSAP's own free licence.
3. In the theme editor, choose Add section > Coffee origins, and pick a product for each coffee.

It takes the theme's own fonts. Every coffee has its own name, region, process, altitude, variety, tasting notes, sentence and three colours. Leave one empty and its label goes too. All the labels can be reworded or translated in the section's settings.

## What it does when

- **On a phone or a desktop:** the section holds still while its coffees slide past, one screen each. The names along the bottom, the Tab key and the theme editor's sidebar all go to the right coffee.
- **In a theme that scrolls a box inside the page**, as Shopify's Horizon themes do on wide screens: it finds that box and follows it, also when the window is resized from one kind to the other.
- **In a right-to-left shop:** it slides the other way, and altitudes and prices keep their own reading direction.
- **With reduced motion, on a very short screen, or if a script doesn't load:** it's a row you swipe, with every word and link in place.

## How it was checked

Shopify's own theme checker finds nothing to report. `node shopify/preview.mjs` renders the section with made-up products inside a plain stand-in theme, and there it was tested by scroll, click and keyboard at three screen sizes, in both reading directions, in a page that scrolls by itself and one that scrolls a box, with the theme editor's events and with axe-core. A version made to order from it has been live in a coffee roaster's shop, on Horizon 4.2, since 1 January 2027. This file itself has not been run in a live shop yet, so try it on a copy of your theme first.
