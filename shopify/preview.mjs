// Renders the section outside Shopify, with made-up products, to look at it and test it:
//   node shopify/preview.mjs            writes index.html, rtl.html, wrapper.html and others to shopify/.preview
//   npx vite preview --outDir shopify/.preview
// It stands in for the parts of Shopify the section uses. It is not a substitute for a test theme.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { Liquid } from "liquidjs";

const here = import.meta.dirname;
const out = resolve(here, ".preview");
const source = readFileSync(resolve(here, "sections/coffee-origins.liquid"), "utf8");
const inside = (tag) => source.match(new RegExp(`{% ${tag} %}([\\s\\S]*?){% end${tag} %}`))[1];
const schema = JSON.parse(inside("schema"));

const engine = new Liquid();
for (const name of ["schema", "stylesheet", "javascript"]) {
  engine.registerTag(name, {
    parse(token, rest) {
      while (rest.length && rest.shift().name !== `end${name}`);
    },
    render: () => "",
  });
}
engine.registerFilter("asset_url", (file) => `./${file}`);
engine.registerFilter("money", (cents) => `AED ${(cents / 100).toFixed(2)}`);

const product = (title, price, more) => ({
  title,
  url: `/products/${title.toLowerCase()}`,
  available: true,
  price_min: price,
  price_varies: false,
  ...more,
});

const english = [
  [product("Yirgacheffe", 6500, { price_varies: true }), { process: "Washed", altitude: "1,750–2,200 m", variety: "Heirloom", cup: "Jasmine, bergamot, lemon", note: "Small family plots in the Gedeo hills, picked ripe and washed the same day." }],
  [product("Guji", 7200), { process: "Natural", altitude: "1,800–2,300 m", variety: "74110, 74112", cup: "Blueberry, peach, cacao", note: "Cherries dry whole on raised beds for three weeks." }],
  [product("Sidama", 6000, { available: false }), { process: "Washed", altitude: "1,500–2,200 m", cup: "Stone fruit, black tea, brown sugar", note: "Red volcanic soil and long, cool nights." }],
  [null, { altitude: "1,500–2,100 m", cup: "Blueberry, mocha, cardamom", note: "No product picked yet: the panel shows its words and leaves out the link." }],
];

const defaults = (settings) => Object.fromEntries(settings.filter((s) => s.id).map((s) => [s.id, s.default ?? ""]));

function section(id, blocks = schema.presets[0].blocks) {
  return {
    id,
    settings: defaults(schema.settings),
    blocks: blocks.map((block, i) => ({
      id: `block-${i + 1}`,
      type: block.type,
      shopify_attributes: `data-shopify-editor-block="${i + 1}"`,
      settings: { ...defaults(schema.blocks[0].settings), ...block.settings, ...english[i][1], coffee: english[i][0] },
    })),
  };
}

// A stand-in theme: a header that sticks, and heading and list styles of its own, which the section has to live with.
// With `wrapper`, wide screens scroll a box inside the page instead of the page itself, as Shopify's Horizon themes do.
const page = (body, { dir = "ltr", script = true, wrapper = false } = {}) => `<!doctype html>
<html lang="en" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:,">
<title>Coffee origins section, preview</title>
<style>
  body { margin: 0; font: 16px/1.6 Georgia, serif; color: #222; background: #fff; }
  h1, h2 { font-weight: 500; color: #222; }
  p, li { color: #444; }
  .theme { padding: 4rem 2rem; min-height: 70vh; }
  ${wrapper ? "@media (min-width: 990px) { html, body { height: 100%; overflow: hidden; } .page-wrapper { height: 100dvh; overflow-y: auto; } }" : ""}
</style><style>${inside("stylesheet")}</style></head>
<body><div class="page-wrapper"><div class="theme"><h1>The shop's own page above</h1><p>Its usual sections.</p></div>
${body}
<div class="theme"><h2>The shop's own page below</h2><p>More of its usual sections. <a href="#top">Back to the top</a></p></div></div>
${script ? `<script>${inside("javascript")}</script>` : ""}</body></html>`;

mkdirSync(out, { recursive: true });
for (const file of ["gsap.min.js", "ScrollTrigger.min.js"]) cpSync(resolve(here, "../node_modules/gsap/dist", file), resolve(out, file));
const render = async (id, blocks) => `<section id="shopify-section-${id}" class="shopify-section ${schema.class}">${await engine.parseAndRender(source, { section: section(id, blocks) })}</section>`;

const one = await render("one");
const files = {
  "index.html": page(one),
  "rtl.html": page(one, { dir: "rtl" }),
  "wrapper.html": page(one, { wrapper: true }),
  "plain.html": page(one.replace(/<script[^>]*><\/script>/g, ""), { script: false }),
  "two.html": page(one + `<div class="theme"><p>Between two of them.</p></div>` + (await render("two", schema.presets[0].blocks.slice(0, 2)))),
};
for (const [name, html] of Object.entries(files)) writeFileSync(resolve(out, name), html);
console.log(`Wrote ${Object.keys(files).join(", ")} to ${out}`);
