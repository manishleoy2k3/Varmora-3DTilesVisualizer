import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

// Polyfill FileReader for Node.js so GLTFExporter({ binary: true }) works cleanly
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buf) => {
        this.result = buf;
        if (typeof this.onloadend === 'function') this.onloadend({ target: this });
        if (typeof this.onload === 'function') this.onload({ target: this });
      });
    }
    readAsDataURL(blob) {
      blob.arrayBuffer().then((buf) => {
        const base64 = Buffer.from(buf).toString('base64');
        this.result = `data:${blob.type || 'application/octet-stream'};base64,${base64}`;
        if (typeof this.onloadend === 'function') this.onloadend({ target: this });
        if (typeof this.onload === 'function') this.onload({ target: this });
      });
    }
  };
}

const OUT_DIR = path.resolve(process.cwd(), 'public/assets/models/bathroom');
fs.mkdirSync(OUT_DIR, { recursive: true });

// Shared named materials so every GLB has clean material slots for runtime variant swapping
function createSlotMaterials() {
  return {
    metal_primary: new THREE.MeshStandardMaterial({
      name: 'metal_primary',
      color: 0xc8a464, // Brushed Gold default
      metalness: 0.88,
      roughness: 0.22,
    }),
    metal_accent: new THREE.MeshStandardMaterial({
      name: 'metal_accent',
      color: 0x1e2022, // Matte Black accent
      metalness: 0.72,
      roughness: 0.32,
    }),
    ceramic_body: new THREE.MeshPhysicalMaterial({
      name: 'ceramic_body',
      color: 0xfaf9f6,
      metalness: 0.02,
      roughness: 0.1,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08,
    }),
    wood_cabinet: new THREE.MeshStandardMaterial({
      name: 'wood_cabinet',
      color: 0x5c402c, // Rich Walnut
      metalness: 0.04,
      roughness: 0.52,
    }),
    stone_counter: new THREE.MeshPhysicalMaterial({
      name: 'stone_counter',
      color: 0xf3f0ea,
      metalness: 0.02,
      roughness: 0.16,
      clearcoat: 0.55,
    }),
    glass_clear: new THREE.MeshPhysicalMaterial({
      name: 'glass_clear',
      color: 0xdff2f5,
      metalness: 0.05,
      roughness: 0.05,
      transparent: true,
      opacity: 0.26,
    }),
    mirror_surface: new THREE.MeshPhysicalMaterial({
      name: 'mirror_surface',
      color: 0xe6edf5,
      metalness: 0.96,
      roughness: 0.03,
      clearcoat: 1.0,
    }),
    led_emissive: new THREE.MeshStandardMaterial({
      name: 'led_emissive',
      color: 0xffe6ba,
      emissive: 0xffd28a,
      emissiveIntensity: 1.4,
      roughness: 0.3,
    }),
    fabric_linen: new THREE.MeshStandardMaterial({
      name: 'fabric_linen',
      color: 0xe8e2d8,
      metalness: 0.0,
      roughness: 0.92,
    }),
    accent_amber: new THREE.MeshPhysicalMaterial({
      name: 'accent_amber',
      color: 0x6b3b18,
      metalness: 0.05,
      roughness: 0.12,
      transparent: true,
      opacity: 0.86,
      clearcoat: 0.9,
    }),
  };
}

function stadiumShape(w, h) {
  const s = new THREE.Shape();
  const r = Math.min(w, h) / 2;
  const hw = w / 2;
  const hh = h / 2;
  if (h >= w) {
    const straight = hh - r;
    s.moveTo(-hw, -straight);
    s.lineTo(-hw, straight);
    s.absarc(0, straight, r, Math.PI, 0, true);
    s.lineTo(hw, -straight);
    s.absarc(0, -straight, r, 0, Math.PI, true);
  } else {
    const straight = hw - r;
    s.moveTo(-straight, -hh);
    s.absarc(-straight, 0, r, -Math.PI / 2, Math.PI / 2, true);
    s.lineTo(straight, hh);
    s.absarc(straight, 0, r, Math.PI / 2, -Math.PI / 2, true);
  }
  s.closePath();
  return s;
}

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const rad = Math.min(r, hw * 0.9, hh * 0.9);
  s.moveTo(-hw + rad, -hh);
  s.lineTo(hw - rad, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rad);
  s.lineTo(hw, hh - rad);
  s.quadraticCurveTo(hw, hh, hw - rad, hh);
  s.lineTo(-hw + rad, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rad);
  s.lineTo(-hw, -hh + rad);
  s.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
  s.closePath();
  return s;
}

function octagonShape(w, h, chamfer = 0.16) {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const cx = hw * chamfer;
  const cy = hh * chamfer;
  s.moveTo(-hw + cx, -hh);
  s.lineTo(hw - cx, -hh);
  s.lineTo(hw, -hh + cy);
  s.lineTo(hw, hh - cy);
  s.lineTo(hw - cx, hh);
  s.lineTo(-hw + cx, hh);
  s.lineTo(-hw, hh - cy);
  s.lineTo(-hw, -hh + cy);
  s.closePath();
  return s;
}

// 1. Freestanding Oval Soaking Bathtub (1.72m x 0.82m x 0.58m)
function buildOvalBathtub(mats) {
  const g = new THREE.Group();
  g.name = 'bath-tub-oval-freestanding';

  // Sculpted double-wall profile revolved via LatheGeometry, then stretched into oval
  const pts = [
    new THREE.Vector2(0.0, 0.02),
    new THREE.Vector2(0.32, 0.02),
    new THREE.Vector2(0.36, 0.08),
    new THREE.Vector2(0.41, 0.28),
    new THREE.Vector2(0.43, 0.54),
    new THREE.Vector2(0.425, 0.575),
    new THREE.Vector2(0.395, 0.585),
    new THREE.Vector2(0.37, 0.565),
    new THREE.Vector2(0.34, 0.34),
    new THREE.Vector2(0.28, 0.13),
    new THREE.Vector2(0.21, 0.09),
    new THREE.Vector2(0.0, 0.09),
  ];
  const tubGeo = new THREE.LatheGeometry(pts, 64);
  tubGeo.scale(1.98, 1.0, 0.96);
  tubGeo.computeVertexNormals();
  const tub = new THREE.Mesh(tubGeo, mats.ceramic_body);
  g.add(tub);

  // Recessed shadow plinth
  const plinthGeo = new THREE.CylinderGeometry(0.33, 0.34, 0.025, 48);
  plinthGeo.scale(1.85, 1, 0.9);
  const plinth = new THREE.Mesh(plinthGeo, mats.metal_accent);
  plinth.position.y = 0.0125;
  g.add(plinth);

  // Pop-up waste drain & overflow slot
  const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.008, 24), mats.metal_primary);
  drain.position.set(0.35, 0.093, 0);
  g.add(drain);

  const overflow = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.014, 0.07), mats.metal_primary);
  overflow.position.set(0.68, 0.44, 0);
  g.add(overflow);

  // Bamboo/walnut bath caddy tray with amber bottle & folded towel
  const caddy = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.86), mats.wood_cabinet);
  caddy.position.set(-0.08, 0.59, 0);
  g.add(caddy);

  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.11, 20), mats.accent_amber);
  bottle.position.set(-0.08, 0.655, 0.14);
  g.add(bottle);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.03, 16), mats.metal_primary);
  neck.position.set(-0.08, 0.72, 0.14);
  g.add(neck);

  const towel = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRectShape(0.18, 0.24, 0.03), { depth: 0.045, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3 }),
    mats.fabric_linen
  );
  towel.rotation.x = -Math.PI / 2;
  towel.position.set(-0.08, 0.6, -0.14);
  g.add(towel);

  return g;
}

// 2. Classic Royal Sculpted Bathtub with Rolled Rim
function buildClawfootBathtub(mats) {
  const g = new THREE.Group();
  g.name = 'bath-tub-clawfoot-royal';

  const pts = [
    new THREE.Vector2(0.0, 0.09),
    new THREE.Vector2(0.30, 0.09),
    new THREE.Vector2(0.36, 0.18),
    new THREE.Vector2(0.41, 0.42),
    new THREE.Vector2(0.44, 0.58),
    new THREE.Vector2(0.46, 0.61),
    new THREE.Vector2(0.42, 0.625),
    new THREE.Vector2(0.38, 0.59),
    new THREE.Vector2(0.34, 0.34),
    new THREE.Vector2(0.26, 0.15),
    new THREE.Vector2(0.0, 0.15),
  ];
  const tubGeo = new THREE.LatheGeometry(pts, 64);
  tubGeo.scale(1.94, 1.0, 0.94);
  tubGeo.computeVertexNormals();
  g.add(new THREE.Mesh(tubGeo, mats.ceramic_body));

  // Four sculpted curved metallic feet
  const footPositions = [
    [-0.55, 0.06, -0.26],
    [0.55, 0.06, -0.26],
    [-0.55, 0.06, 0.26],
    [0.55, 0.06, 0.26],
  ];
  for (const [fx, fy, fz] of footPositions) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(fx * 0.92, fy + 0.07, fz * 0.92),
      new THREE.Vector3(fx, fy + 0.01, fz),
      new THREE.Vector3(fx * 1.04, 0.015, fz * 1.04),
    ]);
    const leg = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.024, 12, false), mats.metal_primary);
    g.add(leg);
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), mats.metal_primary);
    pad.scale.set(1.2, 0.55, 1.2);
    pad.position.set(fx * 1.04, 0.014, fz * 1.04);
    g.add(pad);
  }

  const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.008, 24), mats.metal_primary);
  drain.position.set(0.34, 0.153, 0);
  g.add(drain);

  return g;
}

// 3. Floor-Mounted Bathtub Mixer
function buildFloorTubMixer(mats) {
  const g = new THREE.Group();
  g.name = 'bath-tub-mixer-floor';

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.018, 32), mats.metal_primary);
  base.position.y = 0.009;
  g.add(base);

  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.86, 24), mats.metal_primary);
  column.position.y = 0.44;
  g.add(column);

  // Curved gooseneck spout
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.86, 0),
    new THREE.Vector3(0, 0.98, 0.04),
    new THREE.Vector3(0, 1.01, 0.14),
    new THREE.Vector3(0, 0.93, 0.22),
    new THREE.Vector3(0, 0.87, 0.23),
  ]);
  const spout = new THREE.Mesh(new THREE.TubeGeometry(spoutCurve, 28, 0.013, 16, false), mats.metal_primary);
  g.add(spout);

  // Control lever
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.05, 20), mats.metal_primary);
  hub.rotation.z = Math.PI / 2;
  hub.position.set(0.035, 0.78, 0);
  g.add(hub);

  const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.1, 12), mats.metal_primary);
  lever.position.set(0.055, 0.82, 0);
  g.add(lever);

  // Handheld wand on side cradle
  const cradle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 12), mats.metal_primary);
  cradle.rotation.z = Math.PI / 2;
  cradle.position.set(-0.035, 0.78, 0);
  g.add(cradle);

  const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.01, 0.21, 16), mats.metal_primary);
  wand.position.set(-0.058, 0.82, 0);
  wand.rotation.x = 0.12;
  g.add(wand);

  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.058, 0.71, -0.01),
    new THREE.Vector3(-0.08, 0.42, -0.04),
    new THREE.Vector3(-0.04, 0.28, -0.02),
    new THREE.Vector3(0, 0.62, 0),
  ]);
  const hose = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 24, 0.007, 10, false), mats.metal_primary);
  g.add(hose);

  return g;
}

// 4. Complete Luxury Rainfall Shower System
function buildShowerSystem(mats) {
  const g = new THREE.Group();
  g.name = 'bath-shower-system-rain';

  // Wall arm + escutcheon
  const escutcheon = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 24), mats.metal_primary);
  escutcheon.rotation.x = Math.PI / 2;
  escutcheon.position.set(0, 2.22, 0.006);
  g.add(escutcheon);

  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 2.22, 0.01),
    new THREE.Vector3(0, 2.22, 0.34),
    new THREE.Vector3(0, 2.18, 0.4),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(armCurve, 16, 0.014, 16, false), mats.metal_primary));

  // Ultra-slim rainfall showerhead (0.34m x 0.34m)
  const head = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRectShape(0.34, 0.34, 0.03), { depth: 0.012, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 }),
    mats.metal_primary
  );
  head.rotation.x = Math.PI / 2;
  head.position.set(0, 2.18, 0.4);
  g.add(head);

  // Concealed thermostatic mixer plate + 2 knurled dials
  const plate = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRectShape(0.28, 0.1, 0.02), { depth: 0.012, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2 }),
    mats.metal_primary
  );
  plate.position.set(0, 1.15, 0.006);
  g.add(plate);

  for (const dx of [-0.075, 0.075]) {
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.045, 24), mats.metal_primary);
    dial.rotation.x = Math.PI / 2;
    dial.position.set(dx, 1.15, 0.03);
    g.add(dial);
  }

  // Hand shower slide bar + wand + hose
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.72, 16), mats.metal_primary);
  bar.position.set(0.24, 1.32, 0.055);
  g.add(bar);

  for (const by of [0.98, 1.66]) {
    const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.055, 16), mats.metal_primary);
    bracket.rotation.x = Math.PI / 2;
    bracket.position.set(0.24, by, 0.028);
    g.add(bracket);
  }

  const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.011, 0.22, 16), mats.metal_primary);
  wand.position.set(0.24, 1.42, 0.09);
  wand.rotation.x = -0.22;
  g.add(wand);

  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, 1.31, 0.11),
    new THREE.Vector3(0.28, 0.96, 0.14),
    new THREE.Vector3(0.22, 0.84, 0.11),
    new THREE.Vector3(0.16, 1.05, 0.04),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 24, 0.007, 10, false), mats.metal_primary));

  // Linear stainless floor drain
  const drain = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.008, 0.075), mats.metal_primary);
  drain.position.set(0, 0.004, 0.12);
  g.add(drain);

  return g;
}

// 5. Frameless Glass Shower Enclosure (1.15m deep x 2.2m tall)
function buildShowerEnclosure(mats) {
  const g = new THREE.Group();
  g.name = 'bath-shower-enclosure-frameless';

  // Tempered glass panel
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.014, 2.2, 1.15), mats.glass_clear);
  glass.position.set(0, 1.1, 0.575);
  g.add(glass);

  // Slim architectural wall channel
  const channel = new THREE.Mesh(new THREE.BoxGeometry(0.026, 2.21, 0.028), mats.metal_accent);
  channel.position.set(0, 1.105, 0.014);
  g.add(channel);

  // Floor U-channel
  const floorCh = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.02, 1.15), mats.metal_accent);
  floorCh.position.set(0, 0.01, 0.575);
  g.add(floorCh);

  // Top stabilizer bar & clamp
  const stab = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.72, 16), mats.metal_primary);
  stab.rotation.z = Math.PI / 2;
  stab.position.set(-0.36, 2.15, 1.08);
  g.add(stab);

  const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.04, 0.04), mats.metal_primary);
  clamp.position.set(0, 2.15, 1.08);
  g.add(clamp);

  // Precision glass hinges/clamps
  for (const hy of [0.35, 1.85]) {
    const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.065, 0.055), mats.metal_primary);
    hinge.position.set(0, hy, 0.03);
    g.add(hinge);
  }

  return g;
}

// 6. Double Fluted Floating Vanity (1.80m wide x 0.54m deep x 0.52m tall)
function buildDoubleVanity(mats) {
  const g = new THREE.Group();
  g.name = 'bath-vanity-double-fluted';

  const W = 1.8;
  const D = 0.52;
  const H = 0.44;

  // Main cabinet carcase
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D - 0.02), mats.wood_cabinet);
  body.position.set(0, 0, -0.01);
  g.add(body);

  // Fluted vertical slats across front (48 slats for crisp architectural relief)
  const slatCount = 48;
  const slatW = (W - 0.04) / slatCount;
  const slatGeo = new THREE.CylinderGeometry(slatW * 0.42, slatW * 0.42, H - 0.02, 10);
  for (let i = 0; i < slatCount; i++) {
    const sx = -W / 2 + 0.02 + slatW * (i + 0.5);
    const slat = new THREE.Mesh(slatGeo, mats.wood_cabinet);
    slat.position.set(sx, 0, D / 2 - 0.005);
    g.add(slat);
  }

  // Center drawer reveal line & slim metallic pulls
  const reveal = new THREE.Mesh(new THREE.BoxGeometry(W + 0.002, 0.008, 0.02), mats.metal_accent);
  reveal.position.set(0, 0, D / 2 + 0.002);
  g.add(reveal);

  for (const px of [-0.45, 0.45]) {
    const pull = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.012, 0.018), mats.metal_primary);
    pull.position.set(px, H / 2 - 0.04, D / 2 + 0.012);
    g.add(pull);
  }

  // Beveled stone/marble countertop slab
  const counterGeo = new THREE.ExtrudeGeometry(roundedRectShape(W + 0.04, D + 0.04, 0.015), {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  counterGeo.rotateX(-Math.PI / 2);
  const counter = new THREE.Mesh(counterGeo, mats.stone_counter);
  counter.position.set(0, H / 2, 0.01);
  g.add(counter);

  // Under-cabinet warm LED cove strip
  const led = new THREE.Mesh(new THREE.BoxGeometry(W - 0.12, 0.01, 0.025), mats.led_emissive);
  led.position.set(0, -H / 2 - 0.005, D / 2 - 0.08);
  g.add(led);

  return g;
}

// 7. Single Floating Vanity (1.05m wide)
function buildSingleVanity(mats) {
  const g = new THREE.Group();
  g.name = 'bath-vanity-single-floating';

  const W = 1.05;
  const D = 0.5;
  const H = 0.44;

  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D - 0.02), mats.wood_cabinet);
  body.position.set(0, 0, -0.01);
  g.add(body);

  const slatCount = 28;
  const slatW = (W - 0.04) / slatCount;
  const slatGeo = new THREE.CylinderGeometry(slatW * 0.42, slatW * 0.42, H - 0.02, 10);
  for (let i = 0; i < slatCount; i++) {
    const sx = -W / 2 + 0.02 + slatW * (i + 0.5);
    const slat = new THREE.Mesh(slatGeo, mats.wood_cabinet);
    slat.position.set(sx, 0, D / 2 - 0.005);
    g.add(slat);
  }

  const counterGeo = new THREE.ExtrudeGeometry(roundedRectShape(W + 0.04, D + 0.04, 0.015), {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  counterGeo.rotateX(-Math.PI / 2);
  const counter = new THREE.Mesh(counterGeo, mats.stone_counter);
  counter.position.set(0, H / 2, 0.01);
  g.add(counter);

  const led = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.01, 0.025), mats.led_emissive);
  led.position.set(0, -H / 2 - 0.005, D / 2 - 0.08);
  g.add(led);

  return g;
}

// 8. Sculpted Oval Ceramic Vessel Washbasin
function buildOvalBasin(mats) {
  const g = new THREE.Group();
  g.name = 'bath-basin-vessel-oval';

  const pts = [
    new THREE.Vector2(0.0, 0.004),
    new THREE.Vector2(0.11, 0.004),
    new THREE.Vector2(0.17, 0.03),
    new THREE.Vector2(0.205, 0.09),
    new THREE.Vector2(0.215, 0.135),
    new THREE.Vector2(0.202, 0.142),
    new THREE.Vector2(0.192, 0.134),
    new THREE.Vector2(0.175, 0.065),
    new THREE.Vector2(0.11, 0.028),
    new THREE.Vector2(0.0, 0.022),
  ];
  const geo = new THREE.LatheGeometry(pts, 48);
  geo.scale(1.32, 1.0, 0.92);
  geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, mats.ceramic_body));

  const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.008, 20), mats.metal_primary);
  drain.position.y = 0.025;
  g.add(drain);

  return g;
}

// 9. Modern Rounded Rectangular Washbasin
function buildRectBasin(mats) {
  const g = new THREE.Group();
  g.name = 'bath-basin-rect-modern';

  const outer = roundedRectShape(0.54, 0.38, 0.08);
  const inner = roundedRectShape(0.49, 0.33, 0.065);
  outer.holes.push(inner);

  const walls = new THREE.Mesh(
    new THREE.ExtrudeGeometry(outer, { depth: 0.13, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3 }),
    mats.ceramic_body
  );
  walls.rotation.x = -Math.PI / 2;
  walls.position.y = 0.015;
  g.add(walls);

  const floor = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRectShape(0.5, 0.34, 0.065), { depth: 0.022, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }),
    mats.ceramic_body
  );
  floor.rotation.x = -Math.PI / 2;
  g.add(floor);

  const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.006, 20), mats.metal_primary);
  drain.position.y = 0.026;
  g.add(drain);

  return g;
}

// 10. Wall-Mounted Concealed Basin Faucet
function buildWallFaucet(mats) {
  const g = new THREE.Group();
  g.name = 'bath-faucet-wall-mounted';

  // Spout backplate
  const plate1 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.01, 24), mats.metal_primary);
  plate1.rotation.x = Math.PI / 2;
  plate1.position.set(-0.04, 0, 0.005);
  g.add(plate1);

  // Curved spout
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.04, 0, 0.008),
    new THREE.Vector3(-0.04, 0.005, 0.14),
    new THREE.Vector3(-0.04, -0.02, 0.19),
    new THREE.Vector3(-0.04, -0.045, 0.195),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.011, 14, false), mats.metal_primary));

  // Mixer handle backplate + lever
  const plate2 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.01, 24), mats.metal_primary);
  plate2.rotation.x = Math.PI / 2;
  plate2.position.set(0.06, 0, 0.005);
  g.add(plate2);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.04, 20), mats.metal_primary);
  stem.rotation.x = Math.PI / 2;
  stem.position.set(0.06, 0, 0.025);
  g.add(stem);

  const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.006, 0.065, 12), mats.metal_primary);
  lever.position.set(0.06, 0.032, 0.04);
  g.add(lever);

  return g;
}

// 11. Deck-Mounted Tall Basin Faucet
function buildDeckFaucet(mats) {
  const g = new THREE.Group();
  g.name = 'bath-faucet-deck-tall';

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.012, 24), mats.metal_primary);
  base.position.y = 0.006;
  g.add(base);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.01, 0),
    new THREE.Vector3(0, 0.19, 0.01),
    new THREE.Vector3(0, 0.25, 0.07),
    new THREE.Vector3(0, 0.23, 0.135),
    new THREE.Vector3(0, 0.19, 0.145),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.012, 16, false), mats.metal_primary));

  const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.007, 0.075, 12), mats.metal_primary);
  lever.rotation.z = Math.PI / 2;
  lever.position.set(0.04, 0.08, 0);
  g.add(lever);

  return g;
}

// 12. Tall Pill / Stadium Backlit Mirror
function buildPillBacklitMirror(mats) {
  const g = new THREE.Group();
  g.name = 'bath-mirror-pill-backlit';

  // Warm LED halo diffuser recessed behind mirror
  const haloGeo = new THREE.ExtrudeGeometry(stadiumShape(0.76, 1.34), {
    depth: 0.016,
    bevelEnabled: false,
  });
  const halo = new THREE.Mesh(haloGeo, mats.led_emissive);
  halo.position.z = 0.002;
  g.add(halo);

  // Slim metallic edge trim
  const trimGeo = new THREE.ExtrudeGeometry(stadiumShape(0.74, 1.32), {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
  });
  const trim = new THREE.Mesh(trimGeo, mats.metal_primary);
  trim.position.z = 0.018;
  g.add(trim);

  // Mirror glass face
  const mirrorGeo = new THREE.ExtrudeGeometry(stadiumShape(0.72, 1.3), {
    depth: 0.005,
    bevelEnabled: false,
  });
  const mirror = new THREE.Mesh(mirrorGeo, mats.mirror_surface);
  mirror.position.z = 0.038;
  g.add(mirror);

  return g;
}

// 13. Beveled Octagonal Statement Mirror
function buildOctagonalMirror(mats) {
  const g = new THREE.Group();
  g.name = 'bath-mirror-beveled-octagonal';

  const halo = new THREE.Mesh(
    new THREE.ExtrudeGeometry(octagonShape(0.86, 1.24, 0.22), { depth: 0.014, bevelEnabled: false }),
    mats.led_emissive
  );
  halo.position.z = 0.002;
  g.add(halo);

  const frame = new THREE.Mesh(
    new THREE.ExtrudeGeometry(octagonShape(0.84, 1.22, 0.22), { depth: 0.02, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }),
    mats.metal_primary
  );
  frame.position.z = 0.016;
  g.add(frame);

  const mirror = new THREE.Mesh(
    new THREE.ExtrudeGeometry(octagonShape(0.79, 1.17, 0.22), { depth: 0.006, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.008, bevelSegments: 1 }),
    mats.mirror_surface
  );
  mirror.position.z = 0.036;
  g.add(mirror);

  return g;
}

// 14. Sculpted Rimless Wall-Hung Commode + Concealed Flush Plate
function buildWallHungCommode(mats) {
  const g = new THREE.Group();
  g.name = 'bath-commode-wall-hung';

  // Sculpted D-shape ceramic bowl via extruded profile + rounded front lathe
  const bowlProfile = new THREE.Shape();
  bowlProfile.moveTo(-0.185, 0);
  bowlProfile.lineTo(0.185, 0);
  bowlProfile.lineTo(0.185, 0.28);
  bowlProfile.absarc(0, 0.28, 0.185, 0, Math.PI, false);
  bowlProfile.lineTo(-0.185, 0);

  const bowlGeo = new THREE.ExtrudeGeometry(bowlProfile, {
    depth: 0.31,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.015,
    bevelSegments: 4,
  });
  bowlGeo.rotateX(Math.PI / 2);
  const bowl = new THREE.Mesh(bowlGeo, mats.ceramic_body);
  bowl.position.set(0, 0.4, 0.02);
  g.add(bowl);

  // Recessed inner basin shadow
  const innerRim = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRectShape(0.28, 0.34, 0.12), { depth: 0.02, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 }),
    mats.ceramic_body
  );
  innerRim.rotation.x = Math.PI / 2;
  innerRim.position.set(0, 0.425, 0.26);
  g.add(innerRim);

  // Slim soft-close seat & lid
  const lidGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.35, 0.44, 0.14), {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 3,
  });
  lidGeo.rotateX(Math.PI / 2);
  const lid = new THREE.Mesh(lidGeo, mats.ceramic_body);
  lid.position.set(0, 0.445, 0.25);
  g.add(lid);

  // Concealed cistern wall flush plate (at wall height 1.05m)
  const plate = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRectShape(0.24, 0.15, 0.008), { depth: 0.01, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2 }),
    mats.metal_primary
  );
  plate.position.set(0, 1.05, 0.005);
  g.add(plate);

  // Dual flush buttons
  const btnLarge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.006), mats.metal_accent);
  btnLarge.position.set(-0.04, 1.05, 0.016);
  g.add(btnLarge);
  const btnSmall = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.006), mats.metal_accent);
  btnSmall.position.set(0.04, 1.05, 0.016);
  g.add(btnSmall);

  // Toilet paper holder to the side
  const tpArm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 12), mats.metal_primary);
  tpArm.rotation.z = Math.PI / 2;
  tpArm.position.set(-0.34, 0.65, 0.08);
  g.add(tpArm);
  const tpRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.11, 24), mats.fabric_linen);
  tpRoll.rotation.z = Math.PI / 2;
  tpRoll.position.set(-0.34, 0.65, 0.12);
  g.add(tpRoll);

  return g;
}

// 15. Heated Architectural Towel Rack with Draped Linen Towels
function buildTowelRack(mats) {
  const g = new THREE.Group();
  g.name = 'bath-towel-rack-heated';

  const W = 0.56;
  const H = 1.05;
  for (const sx of [-W / 2, W / 2]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, H, 16), mats.metal_primary);
    rail.position.set(sx, 0, 0.07);
    g.add(rail);
    for (const sy of [-H / 2 + 0.08, H / 2 - 0.08]) {
      const standoff = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.07, 12), mats.metal_primary);
      standoff.rotation.x = Math.PI / 2;
      standoff.position.set(sx, sy, 0.035);
      g.add(standoff);
    }
  }

  for (let i = 0; i < 6; i++) {
    const ry = -H / 2 + 0.1 + i * 0.17;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, W, 14), mats.metal_primary);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, ry, 0.07);
    g.add(bar);
  }

  // Draped plush towel
  const towelGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.36, 0.44, 0.03), {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 3,
  });
  const towel = new THREE.Mesh(towelGeo, mats.fabric_linen);
  towel.position.set(0, -0.05, 0.072);
  g.add(towel);

  return g;
}

// 16. Vanity Spa Accessories Set (Tray + Amber Dispensers + Rolled Towels)
function buildSpaAccessories(mats) {
  const g = new THREE.Group();
  g.name = 'bath-accessories-spa-set';

  const tray = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRectShape(0.28, 0.16, 0.02), { depth: 0.014, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 }),
    mats.stone_counter
  );
  tray.rotation.x = -Math.PI / 2;
  g.add(tray);

  for (const [bx, bh] of [[-0.07, 0.12], [0.01, 0.105]]) {
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, bh, 20), mats.accent_amber);
    bottle.position.set(bx, 0.014 + bh / 2, 0);
    g.add(bottle);
    const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.035, 12), mats.metal_primary);
    pump.position.set(bx, 0.014 + bh + 0.017, 0);
    g.add(pump);
  }

  // Rolled hand towel
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.14, 20), mats.fabric_linen);
  roll.rotation.z = Math.PI / 2;
  roll.position.set(0.08, 0.048, 0.01);
  g.add(roll);

  return g;
}

// 17. Slatted Teak / Walnut Spa Bench
function buildSpaBench(mats) {
  const g = new THREE.Group();
  g.name = 'bath-stool-bench-teak';

  const W = 0.72;
  const D = 0.36;
  const H = 0.44;

  // Tapered legs
  for (const [lx, lz] of [[-0.3, -0.13], [0.3, -0.13], [-0.3, 0.13], [0.3, 0.13]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.013, H - 0.03, 14), mats.wood_cabinet);
    leg.position.set(lx, (H - 0.03) / 2, lz);
    g.add(leg);
  }

  // Slatted seat
  for (let i = 0; i < 6; i++) {
    const sz = -D / 2 + 0.03 + i * ((D - 0.06) / 5);
    const slat = new THREE.Mesh(new THREE.BoxGeometry(W, 0.025, 0.042), mats.wood_cabinet);
    slat.position.set(0, H - 0.015, sz);
    g.add(slat);
  }

  // Folded spa towel on top
  const towel = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRectShape(0.28, 0.24, 0.025), { depth: 0.045, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3 }),
    mats.fabric_linen
  );
  towel.rotation.x = -Math.PI / 2;
  towel.position.set(0.14, H, 0);
  g.add(towel);

  return g;
}

// 18. Wall Robe Hooks + Plush Bathrobe
function buildRobeHooks(mats) {
  const g = new THREE.Group();
  g.name = 'bath-robe-hooks-set';

  for (const hx of [-0.12, 0.12]) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 16), mats.metal_primary);
    plate.rotation.x = Math.PI / 2;
    plate.position.set(hx, 0.45, 0.005);
    g.add(plate);
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.045, 12), mats.metal_primary);
    peg.rotation.x = Math.PI / 2;
    peg.position.set(hx, 0.45, 0.028);
    g.add(peg);
  }

  // Draped bathrobe silhouette
  const robe = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRectShape(0.24, 0.85, 0.08), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 3 }),
    mats.fabric_linen
  );
  robe.position.set(-0.12, -0.02, 0.03);
  g.add(robe);

  return g;
}

// 19. Luxury Cylindrical Brass Pendant Light
function buildBrassPendant(mats) {
  const g = new THREE.Group();
  g.name = 'bath-ceiling-pendant-brass';

  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 24), mats.metal_primary);
  canopy.position.y = 0.85;
  g.add(canopy);

  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.55, 10), mats.metal_accent);
  cord.position.y = 0.57;
  g.add(cord);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 24), mats.metal_primary);
  body.position.y = 0.22;
  g.add(body);

  const diffuser = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.09, 24), mats.led_emissive);
  diffuser.position.y = 0.08;
  g.add(diffuser);

  return g;
}

// 20. Luxury Hotel Wall Sconce
function buildWallSconce(mats) {
  const g = new THREE.Group();
  g.name = 'bath-wall-sconce-luxury';

  const backplate = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRectShape(0.09, 0.22, 0.015), { depth: 0.015, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2 }),
    mats.metal_primary
  );
  g.add(backplate);

  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.036, 0.22, 16), mats.led_emissive);
  shade.position.set(0, 0.02, 0.075);
  g.add(shade);

  return g;
}

// 21. Sculptural Ceramic Vase with Botanical Stems
function buildOrchidVase(mats) {
  const g = new THREE.Group();
  g.name = 'bath-plant-orchid-vase';

  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.055, 0),
    new THREE.Vector2(0.075, 0.09),
    new THREE.Vector2(0.06, 0.19),
    new THREE.Vector2(0.038, 0.24),
    new THREE.Vector2(0.042, 0.26),
    new THREE.Vector2(0.032, 0.26),
    new THREE.Vector2(0.03, 0.21),
  ];
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 28), mats.ceramic_body));

  const stemMat = new THREE.MeshStandardMaterial({ name: 'stem_green', color: 0x3b5e3a, roughness: 0.65 });
  for (let i = 0; i < 3; i++) {
    const a = (i - 1) * 0.25;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.2, 0),
      new THREE.Vector3(Math.sin(a) * 0.06, 0.36, Math.cos(a) * 0.03),
      new THREE.Vector3(Math.sin(a) * 0.11, 0.46, Math.cos(a) * 0.06),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.004, 8, false), stemMat));

    const bloom = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.065, 16, 1, true), mats.ceramic_body);
    bloom.position.set(Math.sin(a) * 0.11, 0.47, Math.cos(a) * 0.06);
    bloom.rotation.z = -a;
    bloom.rotation.x = 0.5;
    g.add(bloom);
  }

  return g;
}

// 22. Woven Luxury Bath Mat & Spa Slippers
function buildBathMatSlippers(mats) {
  const g = new THREE.Group();
  g.name = 'bath-mat-slippers';

  const mat = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRectShape(0.82, 0.52, 0.04), { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }),
    mats.fabric_linen
  );
  mat.rotation.x = -Math.PI / 2;
  g.add(mat);

  for (const [sx, rot] of [[-0.065, 0.12], [0.065, -0.08]]) {
    const sole = new THREE.Mesh(
      new THREE.ExtrudeGeometry(stadiumShape(0.095, 0.25), { depth: 0.016, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }),
      mats.fabric_linen
    );
    sole.rotation.x = -Math.PI / 2;
    sole.rotation.z = rot;
    sole.position.set(sx, 0.014, 0.04);
    g.add(sole);

    const strap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.085, 16, 1, false, 0, Math.PI),
      mats.fabric_linen
    );
    strap.rotation.z = Math.PI / 2;
    strap.rotation.y = rot;
    strap.position.set(sx, 0.032, 0.02);
    g.add(strap);
  }

  return g;
}

async function exportGLB(object3D, filename) {
  const exporter = new GLTFExporter();
  const glbBuffer = await new Promise((resolve, reject) => {
    exporter.parse(
      object3D,
      (result) => resolve(result),
      (err) => reject(err),
      { binary: true }
    );
  });
  const outPath = path.join(OUT_DIR, filename);
  fs.writeFileSync(outPath, Buffer.from(glbBuffer));
  console.log(`Generated ${filename} (${(glbBuffer.byteLength / 1024).toFixed(1)} KB)`);
}

async function main() {
  const mats = createSlotMaterials();
  const builders = [
    ['bath-tub-oval-freestanding.glb', buildOvalBathtub],
    ['bath-tub-clawfoot-royal.glb', buildClawfootBathtub],
    ['bath-tub-mixer-floor.glb', buildFloorTubMixer],
    ['bath-shower-system-rain.glb', buildShowerSystem],
    ['bath-shower-enclosure-frameless.glb', buildShowerEnclosure],
    ['bath-vanity-double-fluted.glb', buildDoubleVanity],
    ['bath-vanity-single-floating.glb', buildSingleVanity],
    ['bath-basin-vessel-oval.glb', buildOvalBasin],
    ['bath-basin-rect-modern.glb', buildRectBasin],
    ['bath-faucet-wall-mounted.glb', buildWallFaucet],
    ['bath-faucet-deck-tall.glb', buildDeckFaucet],
    ['bath-mirror-pill-backlit.glb', buildPillBacklitMirror],
    ['bath-mirror-beveled-octagonal.glb', buildOctagonalMirror],
    ['bath-commode-wall-hung.glb', buildWallHungCommode],
    ['bath-towel-rack-heated.glb', buildTowelRack],
    ['bath-accessories-spa-set.glb', buildSpaAccessories],
    ['bath-stool-bench-teak.glb', buildSpaBench],
    ['bath-robe-hooks-set.glb', buildRobeHooks],
    ['bath-ceiling-pendant-brass.glb', buildBrassPendant],
    ['bath-wall-sconce-luxury.glb', buildWallSconce],
    ['bath-plant-orchid-vase.glb', buildOrchidVase],
    ['bath-mat-slippers.glb', buildBathMatSlippers],
  ];

  for (const [filename, fn] of builders) {
    const obj = fn(mats);
    await exportGLB(obj, filename);
  }
  console.log(`Done! ${builders.length} GLB models exported to ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
