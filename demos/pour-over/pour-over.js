import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { gsap, smoothScroll, reducedMotion, crampedText } from "../../src/smooth.js";
import "../../src/visits.js";

const canvas = document.querySelector(".model");

// Without WebGL (switched off, or a blocklisted GPU) the notes are listed as plain text, as they
// are with reduced motion, instead of waiting invisibly behind an empty stage.
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch {
  document.documentElement.classList.add("no-motion", "no-webgl");
}
if (renderer) start(renderer);

function start(renderer) {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.set(0, 3, 40);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.HemisphereLight(0xdde6ea, 0x3a3f52, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(-6, 10, 8);
  scene.add(key);

  // The dripper is one lathe: a closed profile (centimetres, x = radius, y = height)
  // spun around the y axis. It runs up through the drain hole, out along the foot
  // and flange, up the outside of the cone, over the rim and back down the inside.
  const profile = [
    [0.6, 1.6], [0.6, 0], [2.2, 0], [2.4, 0.2], [2.4, 0.8], [2.1, 1.0],
    [5.0, 1.0], [5.35, 1.15], [5.35, 1.35], [5.0, 1.5], [2.7, 1.6],
    [6.2, 7.6], [6.45, 7.85], [6.35, 8.05], [6.05, 7.95], [1.1, 1.85], [0.6, 1.6],
  ].map(([x, y]) => new THREE.Vector2(x, y));

  const glaze = new THREE.MeshPhysicalMaterial({
    color: 0x2a2c31,
    roughness: 0.6,
    envMapIntensity: 0.45,
    clearcoat: 0.5,
    clearcoatRoughness: 0.25,
    side: THREE.DoubleSide,
  });

  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 96), glaze);

  // A half-ring handle whose two ends meet the sloping wall of the cone
  // (at heights 3.0 and 6.2), so its chord runs parallel to the wall.
  const handle = new THREE.Mesh(new THREE.TorusGeometry(1.83, 0.42, 24, 64, Math.PI), glaze);
  handle.rotation.z = Math.atan2(3.2, 1.78) + Math.PI;
  handle.position.set(4.4, 4.6, 0);

  const dripper = new THREE.Group();
  dripper.add(body, handle);
  dripper.position.y = -4; // pivot the whole piece around its middle

  const pivot = new THREE.Group();
  pivot.add(dripper);
  scene.add(pivot);

  // A soft contact shadow drawn once into a canvas texture.
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = shadowCanvas.height = 128;
  const ctx = shadowCanvas.getContext("2d");
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(28, 33, 64, 0.45)");
  gradient.addColorStop(1, "rgba(28, 33, 64, 0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -4.1;
  scene.add(shadow);

  // How far the piece reaches from its pivot over the whole turn, in scene units at scale 1:
  // up to the rim when the cone tips toward you, down to the far edge of its shadow.
  const REACH_UP = 7.7;
  const REACH_DOWN = 6.1;
  const bar = document.querySelector(".lab-bar");
  const notesList = document.querySelector(".notes");

  // Wide screens: the model sits right of the notes. Narrow screens: above them, as large as the
  // width allows, but also small and low enough that the tipped rim stays clear of the demo bar
  // and the shadow clear of the notes (portrait tablets and near-square windows need both).
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    let scale = 1;
    if (w / h > 1.1) {
      pivot.position.set(5, 0, 0);
    } else {
      const unitsPerPx = (2 * camera.position.length() * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / h;
      const stageTop = canvas.getBoundingClientRect().top;
      const ceiling = (h / 2 - (bar ? bar.getBoundingClientRect().height + 16 : 0)) * unitsPerPx;
      const floor = (h / 2 - (notesList.getBoundingClientRect().top - stageTop - 8)) * unitsPerPx;
      scale = Math.min(1, (w / h) * 1.25, (ceiling - floor) / (REACH_UP + REACH_DOWN));
      pivot.position.set(0, Math.min(2.6, ceiling - REACH_UP * scale), 0);
    }
    shadow.position.x = pivot.position.x;
    shadow.position.y = pivot.position.y - 4.1 * scale; // just under the foot, at any size
    pivot.scale.setScalar(scale);
    shadow.scale.setScalar(scale);
  }

  const render = () => renderer.render(scene, camera);
  // Watch the canvas itself rather than the window: the pinned stage can change size on its own,
  // and a move to a screen with another pixel density resizes nothing, so listen for that too.
  new ResizeObserver(() => {
    resize();
    render();
  }).observe(canvas);
  (function watchDensity() {
    matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener(
      "change",
      () => {
        resize();
        render();
        watchDensity();
      },
      { once: true },
    );
  })();
  resize();

  // Each note owns a third of the scroll; the pose moves between three angles.
  const pose = { spin: -0.5, tilt: 0.12 };
  const notes = [...document.querySelectorAll(".note")];

  function applyPose() {
    pivot.rotation.set(pose.tilt, pose.spin, 0);
    shadow.material.opacity = 1 - pose.tilt * 0.7;
    render();
  }

  // Very large text on a phone held sideways leaves no room beside the model, so the notes are listed
  // under it there too.
  if (reducedMotion || (crampedText && window.innerWidth > window.innerHeight)) {
    document.documentElement.classList.add("no-motion");
    resize();
    pose.spin = 0.6;
    applyPose();
  } else {
    smoothScroll();

    const turn = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: ".stage",
        pin: true,
        scrub: 1,
        end: "+=250%",
        onUpdate: (self) => {
          const current = Math.min(notes.length - 1, Math.floor(self.progress * notes.length));
          notes.forEach((note, i) => note.classList.toggle("is-current", i === current));
        },
      },
      onUpdate: applyPose,
    });

    // A slow turn, then tip the cone toward you to show the hole, then swing round to the handle.
    turn
      .to(pose, { spin: 1.1, duration: 1 })
      .to(pose, { spin: 2.0, tilt: 1.05, duration: 0.6 })
      .to(pose, { spin: 2.5, duration: 0.4 })
      .to(pose, { spin: Math.PI * 2 - 0.25, tilt: 0.08, duration: 1 });

    gsap.to(".hint", {
      opacity: 0,
      scrollTrigger: { trigger: ".stage", start: "top top", end: "+=15%", scrub: true },
    });

    applyPose();
  }
}
