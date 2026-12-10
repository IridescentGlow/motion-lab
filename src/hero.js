import { gsap } from "gsap";

// The ዳግም hero. Ge'ez writes each syllable as one of seven "orders" of a base letter, so every
// letter of the name sits in a row of keyframes: ደ ዱ ዲ ዳ ዴ ድ ዶ. Each letter is drawn on the GPU
// from a signed distance field (built by tools/build-geez-sdf.py) and blending two fields melts one
// order into the next like ink. On load every letter runs through its whole row and lands back on
// the name; afterwards the pointer wakes whichever letter it passes, and scrolling away fuses them.

const VERTEX = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uAtlas;
uniform vec2 uSize;      // canvas, CSS px
uniform float uDpr;
uniform vec4 uWin;       // the em-space box each tile covers: x, y (y down from the baseline), w, h
uniform float uSpread;   // em
uniform vec3 uSlot[3];   // pen x, baseline y, em size, all CSS px
uniform vec4 uGlyph[3];  // row, order a, order b, blend
uniform float uWake[3];  // how lively each letter's edge is right now
uniform vec2 uPointer;   // CSS px
uniform float uPull;     // 0..1: the ink leans toward the pointer
uniform float uFuse;     // 0..1: the letters run together as the hero leaves
uniform float uTime;
uniform vec3 uGround;
uniform vec3 uInk;
out vec4 outColor;

float field(float row, float order, vec2 em) {
  vec2 uv = (em - uWin.xy) / uWin.zw;
  if (uv.x <= 0.0 || uv.y <= 0.0 || uv.x >= 1.0 || uv.y >= 1.0) return uSpread;
  vec2 tile = vec2(1.0 / 7.0, 1.0 / 3.0);
  vec2 texel = 1.0 / vec2(textureSize(uAtlas, 0));
  vec2 st = vec2(order, row) * tile + clamp(uv * tile, texel * 0.5, tile - texel * 0.5);
  return (0.5 - texture(uAtlas, st).r) * 2.0 * uSpread;
}

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / max(k, 1e-4);
  return min(a, b) - h * h * k * 0.25;
}

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  float d = 1e4;
  for (int i = 0; i < 3; i++) {
    float em = uSlot[i].z;
    vec2 e = (p - uSlot[i].xy) / em;
    vec4 g = uGlyph[i];
    float t = g.w * g.w * (3.0 - 2.0 * g.w);
    float di = mix(field(g.x, g.y, e), field(g.x, g.z, e), t);
    di -= 0.016 * sin(3.14159 * g.w);                                   // swell mid-way, so thin strokes don't vanish
    di += (noise(e * 6.0 + vec2(uTime * 0.6, float(i) * 3.1)) - 0.5) * 0.012 * uWake[i];
    di *= em;
    d = i == 0 ? di : smin(d, di, uFuse * 0.16 * em);
  }
  float em0 = uSlot[1].z;
  vec2 r = p - uPointer;
  d -= uPull * 0.05 * em0 * exp(-dot(r, r) / (0.1 * em0 * em0));
  float w = max(fwidth(d), 1e-3) * 0.8;
  float ink = smoothstep(w, -w, d);
  vec3 col = mix(uGround, uInk, ink);
  vec2 q = p / uSize - 0.5;
  col *= 1.0 - 0.22 * dot(q, q);
  col += (hash(floor(p * uDpr) + floor(uTime * 24.0) * 17.0) - 0.5) * 0.045;
  outColor = vec4(col, 1.0);
}`;

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
}

export async function startHero({ hero, canvas, word }) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) return null;

  const [meta, bitmap] = await Promise.all([
    fetch("/hero/geez-sdf.json").then((r) => r.json()),
    fetch("/hero/geez-sdf.png")
      .then((r) => r.blob())
      .then((b) => createImageBitmap(b, { colorSpaceConversion: "none", premultiplyAlpha: "none" })),
    document.fonts.ready,
  ]);

  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);

  // One triangle that covers the whole canvas.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, bitmap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const u = Object.fromEntries(
    ["uAtlas", "uSize", "uDpr", "uWin", "uSpread", "uSlot", "uGlyph", "uWake", "uPointer", "uPull", "uFuse", "uTime", "uGround", "uInk"].map(
      (name) => [name, gl.getUniformLocation(program, name)],
    ),
  );
  const { x, y, w, h } = meta.window;
  gl.uniform1i(u.uAtlas, 0);
  gl.uniform4f(u.uWin, x, y, w, h);
  gl.uniform1f(u.uSpread, meta.spread);
  const style = getComputedStyle(hero);
  gl.uniform3fv(u.uGround, hex(style.getPropertyValue("--cherry").trim()));
  gl.uniform3fv(u.uInk, hex(style.getPropertyValue("--bone").trim()));

  // Each letter: its row in the atlas, the order that spells the name, and where it sits.
  const letters = meta.rest.map((rest, row) => ({ row, rest, phase: rest, wake: 0, settle: null, pen: 0, base: 0, em: 0, advance: 0 }));
  const probe = word.querySelector(".hero-probe");
  const text = word.firstChild;
  const range = document.createRange();
  let size = { w: 1, h: 1 };
  let dpr = 1;

  function measure() {
    const box = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    size = { w: box.width, h: box.height };
    canvas.width = Math.round(box.width * dpr);
    canvas.height = Math.round(box.height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const em = parseFloat(getComputedStyle(word).fontSize);
    const rects = letters.map((_, i) => {
      range.setStart(text, i);
      range.setEnd(text, i + 1);
      return range.getBoundingClientRect();
    });
    // The probe sits on the last letter's baseline; every line box puts its baseline at the same depth.
    const drop = probe.getBoundingClientRect().top - rects[2].top;
    letters.forEach((letter, i) => {
      const r = rects[i];
      Object.assign(letter, { pen: r.left - box.left, base: r.top + drop - box.top, em, advance: r.width });
    });
    draw(gsap.ticker.time);
  }

  // Pointer: where it is, how fast it moves, and whether it's over the hero at all.
  const pointer = { x: -1e4, y: -1e4, speed: 0, inside: 0, pull: 0, lastX: 0, lastY: 0, lastT: 0 };
  hero.addEventListener("pointermove", (e) => {
    const box = canvas.getBoundingClientRect();
    const now = performance.now();
    const px = e.clientX - box.left;
    const py = e.clientY - box.top;
    if (pointer.lastT) {
      const dt = Math.max(now - pointer.lastT, 8) / 1000;
      const v = Math.hypot(px - pointer.lastX, py - pointer.lastY) / dt;
      pointer.speed = Math.max(pointer.speed * 0.6, v);
    }
    Object.assign(pointer, { x: px, y: py, lastX: px, lastY: py, lastT: now, inside: e.pointerType === "mouse" ? 1 : 0 });
  });
  hero.addEventListener("pointerleave", () => Object.assign(pointer, { inside: 0, lastT: 0 }));
  // A tap rolls the nearest letter once through its whole row.
  hero.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") return;
    const box = canvas.getBoundingClientRect();
    const nearest = letters.reduce((a, b) => (distanceTo(b, e.clientX - box.left, e.clientY - box.top) < distanceTo(a, e.clientX - box.left, e.clientY - box.top) ? b : a));
    roll(nearest, 1.2);
  });

  function distanceTo(letter, px, py) {
    return Math.hypot(px - (letter.pen + letter.advance / 2), py - (letter.base - letter.em * 0.38));
  }

  function nextRest(letter) {
    return letter.rest + 7 * Math.ceil((letter.phase - letter.rest) / 7 - 1e-3);
  }

  function roll(letter, duration) {
    letter.settle?.kill();
    letter.settle = gsap.to(letter, {
      phase: nextRest(letter) + 7,
      duration,
      ease: "power2.inOut",
      onComplete: () => {
        letter.phase = letter.rest;
        letter.settle = null;
      },
    });
  }

  let intro = true;
  let fuse = 0;
  let visible = true;
  let lastDraw = 0;

  function draw(time) {
    const centre = letters.reduce((s, l) => s + l.pen + l.advance / 2, 0) / 3;
    const slots = [];
    const glyphs = [];
    const wakes = [];
    letters.forEach((l) => {
      const toward = centre - (l.pen + l.advance / 2);
      const shrink = 1 - 0.12 * fuse;
      slots.push(l.pen + toward * 0.42 * fuse + (l.advance * (1 - shrink)) / 2, l.base - l.em * 0.04 * fuse, l.em * shrink);
      const whole = Math.floor(l.phase);
      const a = ((whole % 7) + 7) % 7;
      glyphs.push(l.row, a, (a + 1) % 7, l.phase - whole);
      wakes.push(Math.min(1, l.wake + Math.sin(Math.PI * (l.phase - whole))));
    });
    gl.uniform2f(u.uSize, size.w, size.h);
    gl.uniform1f(u.uDpr, dpr);
    gl.uniform3fv(u.uSlot, slots);
    gl.uniform4fv(u.uGlyph, glyphs);
    gl.uniform1fv(u.uWake, wakes);
    gl.uniform2f(u.uPointer, pointer.x, pointer.y);
    gl.uniform1f(u.uPull, pointer.pull);
    gl.uniform1f(u.uFuse, fuse);
    gl.uniform1f(u.uTime, time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    lastDraw = time;
  }

  function tick(time, deltaMs) {
    if (!visible) return;
    const dt = Math.min(deltaMs, 50) / 1000;
    pointer.speed *= Math.pow(0.04, dt);
    pointer.pull += (pointer.inside - pointer.pull) * Math.min(1, dt * 4);
    let moving = intro;
    for (const letter of letters) {
      const near = Math.exp(-((distanceTo(letter, pointer.x, pointer.y) / (letter.em * 0.6)) ** 2)) * pointer.inside;
      // Orders per second: moving the pointer half a letter's width past it turns it one order.
      const drive = intro ? 0 : Math.min(10, (near * pointer.speed) / (letter.em * 0.5));
      letter.wake += (near - letter.wake) * Math.min(1, dt * 3);
      if (drive > 0.3) {
        letter.settle?.kill();
        letter.settle = null;
        letter.phase += drive * dt;
        moving = true;
      } else if (!intro && !letter.settle && Math.abs(letter.phase - nextRest(letter)) > 1e-3) {
        const target = nextRest(letter);
        letter.settle = gsap.to(letter, {
          phase: target,
          duration: 0.45 + 0.16 * (target - letter.phase),
          ease: "power3.out",
          onComplete: () => {
            letter.phase = letter.rest;
            letter.settle = null;
          },
        });
      }
      if (letter.settle) moving = true;
    }
    // Between animations only the grain moves, so 24 frames a second is plenty.
    if (moving || pointer.pull > 0.01 || time - lastDraw > 1 / 24) draw(time);
  }

  new ResizeObserver(measure).observe(hero);
  // Dragging the window onto a screen with another pixel density resizes nothing, so the canvas
  // would stay at the old resolution (soft, or needlessly large). Measure again when it changes.
  (function watchDensity() {
    matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener(
      "change",
      () => {
        measure();
        watchDensity();
      },
      { once: true },
    );
  })();
  new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)).observe(hero);
  canvas.addEventListener("webglcontextlost", () => {
    gsap.ticker.remove(tick);
    hero.classList.remove("is-live");
  });

  measure();
  gsap.ticker.add(tick);
  hero.classList.add("is-live");

  // The load moment: each letter runs through its whole row and lands back on the name.
  gsap.to(letters, {
    phase: (i, l) => l.rest + 7,
    duration: 2.6,
    delay: 0.25,
    ease: "power3.inOut",
    stagger: 0.16,
    onComplete: () => {
      letters.forEach((l) => (l.phase = l.rest));
      intro = false;
    },
  });

  return {
    setFuse(value) {
      fuse = value;
      if (visible) draw(gsap.ticker.time);
    },
  };
}
