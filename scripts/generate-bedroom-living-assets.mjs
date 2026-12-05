import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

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

const BASE_DIR = path.resolve(process.cwd(), 'public/assets/models');
for (const sub of ['bedroom', 'living', 'shared']) {
  fs.mkdirSync(path.join(BASE_DIR, sub), { recursive: true });
}

function createSlotMaterials() {
  return {
    metal_primary: new THREE.MeshStandardMaterial({
      name: 'metal_primary',
      color: 0xc8a464,
      metalness: 0.88,
      roughness: 0.22,
    }),
    metal_accent: new THREE.MeshStandardMaterial({
      name: 'metal_accent',
      color: 0x1e2022,
      metalness: 0.72,
      roughness: 0.32,
    }),
    ceramic_body: new THREE.MeshPhysicalMaterial({
      name: 'ceramic_body',
      color: 0xfaf9f6,
      metalness: 0.02,
      roughness: 0.14,
      clearcoat: 0.65,
    }),
    wood_cabinet: new THREE.MeshStandardMaterial({
      name: 'wood_cabinet',
      color: 0x5c402c,
      metalness: 0.04,
      roughness: 0.5,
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
      color: 0xd9e8ee,
      metalness: 0.08,
      roughness: 0.06,
      transparent: true,
      opacity: 0.3,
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
      emissiveIntensity: 1.35,
      roughness: 0.3,
    }),
    fabric_linen: new THREE.MeshStandardMaterial({
      name: 'fabric_linen',
      color: 0xe8e2d8,
      metalness: 0.0,
      roughness: 0.9,
    }),
    fabric_upholstery: new THREE.MeshStandardMaterial({
      name: 'fabric_upholstery',
      color: 0xc8bfb3,
      metalness: 0.0,
      roughness: 0.88,
    }),
    fabric_accent: new THREE.MeshStandardMaterial({
      name: 'fabric_accent',
      color: 0x705d4f,
      metalness: 0.0,
      roughness: 0.86,
    }),
  };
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

function stadiumShape(w, h) {
  const s = new THREE.Shape();
  const r = Math.min(w, h) / 2;
  const hw = w / 2;
  const hh = h / 2;
  const straight = hh - r;
  s.moveTo(-hw, -straight);
  s.lineTo(-hw, straight);
  s.absarc(0, straight, r, Math.PI, 0, true);
  s.lineTo(hw, -straight);
  s.absarc(0, -straight, r, 0, Math.PI, true);
  s.closePath();
  return s;
}

function buildPillow(w, h, d, mat) {
  const geo = new THREE.ExtrudeGeometry(roundedRectShape(w, d, 0.06), {
    depth: h,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 3,
  });
  geo.rotateX(-Math.PI / 2);
  return new THREE.Mesh(geo, mat);
}

// ==================== BEDROOM MODELS ====================

function buildKingBed(mats, darkRoyal = false) {
  const g = new THREE.Group();
  g.name = darkRoyal ? 'bed-king-dark-royal' : 'bed-king-upholstered';

  const W = 2.02;
  const L = 2.18;

  // Recessed dark/brass plinth + upholstered bed base
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.06, L - 0.1), mats.metal_primary);
  plinth.position.set(0, 0.03, L / 2);
  g.add(plinth);

  const baseGeo = new THREE.ExtrudeGeometry(roundedRectShape(W, L, 0.05), {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  baseGeo.rotateX(-Math.PI / 2);
  const base = new THREE.Mesh(baseGeo, darkRoyal ? mats.wood_cabinet : mats.fabric_upholstery);
  base.position.set(0, 0.06, L / 2);
  g.add(base);

  // Luxury mattress
  const matGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.9, 2.04, 0.07), {
    depth: 0.25,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 3,
  });
  matGeo.rotateX(-Math.PI / 2);
  const mattress = new THREE.Mesh(matGeo, mats.fabric_linen);
  mattress.position.set(0, 0.3, L / 2 + 0.02);
  g.add(mattress);

  // Draped duvet & folded runner
  const duvetGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.96, 1.48, 0.08), {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 3,
  });
  duvetGeo.rotateX(-Math.PI / 2);
  const duvet = new THREE.Mesh(duvetGeo, mats.fabric_linen);
  duvet.position.set(0, 0.54, L / 2 + 0.3);
  g.add(duvet);

  const runnerGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.98, 0.58, 0.04), {
    depth: 0.025,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  runnerGeo.rotateX(-Math.PI / 2);
  const runner = new THREE.Mesh(runnerGeo, mats.fabric_accent);
  runner.position.set(0, 0.59, L - 0.36);
  g.add(runner);

  // Tall architectural channeled/tufted headboard (2.9m wide wings for Presidential look)
  const hbW = darkRoyal ? 2.6 : 2.85;
  const hbH = darkRoyal ? 1.55 : 1.42;
  const hbBack = new THREE.Mesh(new THREE.BoxGeometry(hbW, hbH, 0.08), mats.wood_cabinet);
  hbBack.position.set(0, hbH / 2, 0.04);
  g.add(hbBack);

  const panels = 8;
  const pW = (hbW - 0.16) / panels;
  for (let i = 0; i < panels; i++) {
    const px = -hbW / 2 + 0.08 + pW * (i + 0.5);
    const pad = new THREE.Mesh(
      new THREE.ExtrudeGeometry(roundedRectShape(pW - 0.014, hbH - 0.14, 0.025), {
        depth: 0.055,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.012,
        bevelSegments: 3,
      }),
      mats.fabric_upholstery
    );
    pad.position.set(px, hbH / 2 + 0.02, 0.08);
    g.add(pad);
  }

  // Brass headboard trim & warm LED halo
  const trim = new THREE.Mesh(new THREE.BoxGeometry(hbW + 0.02, 0.022, 0.095), mats.metal_primary);
  trim.position.set(0, hbH + 0.01, 0.045);
  g.add(trim);

  const halo = new THREE.Mesh(new THREE.BoxGeometry(hbW - 0.12, 0.018, 0.018), mats.led_emissive);
  halo.position.set(0, hbH - 0.04, 0.01);
  g.add(halo);

  // Layered pillows
  for (const px of [-0.46, 0.46]) {
    const p1 = buildPillow(0.72, 0.13, 0.44, mats.fabric_linen);
    p1.position.set(px, 0.57, 0.34);
    p1.rotation.x = 0.28;
    g.add(p1);

    const p2 = buildPillow(0.56, 0.11, 0.36, mats.fabric_accent);
    p2.position.set(px, 0.6, 0.48);
    p2.rotation.x = 0.42;
    g.add(p2);
  }

  return g;
}

function buildQueenBed(mats) {
  const g = buildKingBed(mats, false);
  g.name = 'bed-queen-minimalist';
  g.scale.set(0.84, 0.96, 0.96);
  return g;
}

function buildBedsideTable(mats) {
  const g = new THREE.Group();
  g.name = 'bedside-table-luxury';

  const W = 0.58;
  const D = 0.46;
  const H = 0.54;

  // Brass base frame
  for (const [lx, lz] of [[-0.24, -0.18], [0.24, -0.18], [-0.24, 0.18], [0.24, 0.18]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.01, 0.14, 14), mats.metal_primary);
    leg.position.set(lx, 0.07, lz);
    g.add(leg);
  }

  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H - 0.18, D), mats.wood_cabinet);
  body.position.set(0, 0.14 + (H - 0.18) / 2, 0);
  g.add(body);

  // Fluted drawer fronts + brass pulls
  for (const dy of [0.24, 0.4]) {
    const pull = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.018), mats.metal_primary);
    pull.position.set(0, dy, D / 2 + 0.01);
    g.add(pull);
  }

  const topGeo = new THREE.ExtrudeGeometry(roundedRectShape(W + 0.02, D + 0.02, 0.015), {
    depth: 0.03,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  topGeo.rotateX(-Math.PI / 2);
  const top = new THREE.Mesh(topGeo, mats.stone_counter);
  top.position.set(0, H - 0.03, 0);
  g.add(top);

  return g;
}

function buildBedsideLamp(mats) {
  const g = new THREE.Group();
  g.name = 'bedside-lamp-designer';

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.02, 24), mats.metal_primary);
  base.position.y = 0.01;
  g.add(base);

  const pts = [
    new THREE.Vector2(0.04, 0.02),
    new THREE.Vector2(0.068, 0.12),
    new THREE.Vector2(0.055, 0.24),
    new THREE.Vector2(0.022, 0.31),
  ];
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 28), mats.ceramic_body));

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.08, 16), mats.metal_primary);
  stem.position.y = 0.35;
  g.add(stem);

  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.22, 32, 1, true), mats.fabric_linen);
  shade.position.y = 0.47;
  g.add(shade);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 16), mats.led_emissive);
  bulb.position.y = 0.44;
  g.add(bulb);

  return g;
}

function buildWardrobe(mats, walkInGlass = false) {
  const g = new THREE.Group();
  g.name = walkInGlass ? 'wardrobe-walkin-glass' : 'wardrobe-full-height';

  const W = 2.2;
  const H = 2.55;
  const D = 0.62;

  const carcase = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), mats.wood_cabinet);
  carcase.position.set(0, H / 2, D / 2);
  g.add(carcase);

  const doors = 4;
  const dW = (W - 0.08) / doors;
  for (let i = 0; i < doors; i++) {
    const dx = -W / 2 + 0.04 + dW * (i + 0.5);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(dW - 0.012, H - 0.06, 0.024), mats.metal_accent);
    frame.position.set(dx, H / 2, D + 0.012);
    g.add(frame);

    const panelMat = walkInGlass ? mats.glass_clear : mats.wood_cabinet;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(dW - 0.06, H - 0.12, 0.014), panelMat);
    panel.position.set(dx, H / 2, D + 0.016);
    g.add(panel);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.95, 12), mats.metal_primary);
    handle.position.set(dx + (i % 2 === 0 ? dW * 0.36 : -dW * 0.36), 1.25, D + 0.038);
    g.add(handle);
  }

  if (walkInGlass) {
    for (const sy of [0.65, 1.3, 1.95]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(W - 0.12, 0.012, 0.02), mats.led_emissive);
      strip.position.set(0, sy, D - 0.04);
      g.add(strip);
    }
  }

  return g;
}

function buildDressingTable(mats) {
  const g = new THREE.Group();
  g.name = 'dressing-table-vanity';

  const W = 1.25;
  const D = 0.48;
  const H = 0.76;

  for (const [lx, lz] of [[-0.56, -0.2], [0.56, -0.2], [-0.56, 0.2], [0.56, 0.2]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.01, H - 0.16, 14), mats.metal_primary);
    leg.position.set(lx, (H - 0.16) / 2, lz);
    g.add(leg);
  }

  const drawerBox = new THREE.Mesh(new THREE.BoxGeometry(W, 0.14, D), mats.wood_cabinet);
  drawerBox.position.set(0, H - 0.09, 0);
  g.add(drawerBox);

  const top = new THREE.Mesh(new THREE.BoxGeometry(W + 0.02, 0.028, D + 0.02), mats.stone_counter);
  top.position.set(0, H - 0.01, 0);
  g.add(top);

  // Vanity mirror on top
  const mirrorFrame = new THREE.Mesh(
    new THREE.ExtrudeGeometry(stadiumShape(0.62, 0.85), { depth: 0.02, bevelEnabled: false }),
    mats.metal_primary
  );
  mirrorFrame.position.set(0, H + 0.46, -D / 2 + 0.04);
  g.add(mirrorFrame);

  const mirrorGlass = new THREE.Mesh(
    new THREE.ExtrudeGeometry(stadiumShape(0.58, 0.81), { depth: 0.006, bevelEnabled: false }),
    mats.mirror_surface
  );
  mirrorGlass.position.set(0, H + 0.46, -D / 2 + 0.06);
  g.add(mirrorGlass);

  // Cushioned vanity stool tucked in front
  const stoolLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.36, 24), mats.metal_primary);
  stoolLeg.position.set(0, 0.18, 0.44);
  g.add(stoolLeg);
  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.2, 0.1, 28), mats.fabric_upholstery);
  cushion.position.set(0, 0.41, 0.44);
  g.add(cushion);

  return g;
}

function buildFullLengthMirror(mats) {
  const g = new THREE.Group();
  g.name = 'mirror-full-length';

  const halo = new THREE.Mesh(
    new THREE.ExtrudeGeometry(stadiumShape(0.76, 1.88), { depth: 0.014, bevelEnabled: false }),
    mats.led_emissive
  );
  g.add(halo);

  const frame = new THREE.Mesh(
    new THREE.ExtrudeGeometry(stadiumShape(0.74, 1.86), { depth: 0.022, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }),
    mats.metal_primary
  );
  frame.position.z = 0.015;
  g.add(frame);

  const glass = new THREE.Mesh(
    new THREE.ExtrudeGeometry(stadiumShape(0.7, 1.82), { depth: 0.006, bevelEnabled: false }),
    mats.mirror_surface
  );
  glass.position.z = 0.038;
  g.add(glass);

  return g;
}

function buildBedroomBench(mats) {
  const g = new THREE.Group();
  g.name = 'bedroom-bench-tufted';

  const W = 1.42;
  const D = 0.46;
  const H = 0.45;

  for (const [lx, lz] of [[-0.62, -0.17], [0.62, -0.17], [-0.62, 0.17], [0.62, 0.17]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.012, H - 0.12, 14), mats.metal_primary);
    leg.position.set(lx, (H - 0.12) / 2, lz);
    g.add(leg);
  }

  const seatGeo = new THREE.ExtrudeGeometry(roundedRectShape(W, D, 0.04), {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 3,
  });
  seatGeo.rotateX(-Math.PI / 2);
  const seat = new THREE.Mesh(seatGeo, mats.fabric_upholstery);
  seat.position.set(0, H - 0.12, 0);
  g.add(seat);

  return g;
}

function buildCurtains(mats) {
  const g = new THREE.Group();
  g.name = 'curtains-floor-to-ceiling';

  const W = 2.6;
  const H = 2.82;
  const track = new THREE.Mesh(new THREE.BoxGeometry(W, 0.025, 0.05), mats.metal_accent);
  track.position.set(0, H, 0.025);
  g.add(track);

  // Draped pleated panels on left & right sides
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const px = side * (W / 2 - 0.08 - i * 0.065);
      const pleat = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, H - 0.04, 14), mats.fabric_linen);
      pleat.position.set(px, (H - 0.04) / 2, 0.04 + (i % 2) * 0.018);
      g.add(pleat);
    }
  }

  return g;
}

// ==================== LIVING ROOM MODELS ====================

function buildSectionalSofa(mats) {
  const g = new THREE.Group();
  g.name = 'sofa-sectional-luxury';

  // Main 3-seat section + L-chaise
  const mainBase = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.14, 0.96), mats.wood_cabinet);
  mainBase.position.set(0, 0.11, 0);
  g.add(mainBase);

  const chaiseBase = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.14, 1.75), mats.wood_cabinet);
  chaiseBase.position.set(-0.945, 0.11, 0.395);
  g.add(chaiseBase);

  for (const [lx, lz] of [[-1.35, -0.4], [1.35, -0.4], [1.35, 0.4], [-1.35, 1.2], [-0.52, 1.2]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.06, 12), mats.metal_primary);
    leg.position.set(lx, 0.03, lz);
    g.add(leg);
  }

  // Seat cushions
  for (const [cx, cz, cw, cd] of [
    [-0.94, 0.38, 0.9, 1.66],
    [0.0, -0.02, 0.9, 0.86],
    [0.94, -0.02, 0.9, 0.86],
  ]) {
    const cGeo = new THREE.ExtrudeGeometry(roundedRectShape(cw, cd, 0.06), {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 3,
    });
    cGeo.rotateX(-Math.PI / 2);
    const cushion = new THREE.Mesh(cGeo, mats.fabric_upholstery);
    cushion.position.set(cx, 0.18, cz);
    g.add(cushion);
  }

  // Backrest & armrests
  const backGeo = new THREE.ExtrudeGeometry(roundedRectShape(2.84, 0.2, 0.05), {
    depth: 0.56,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 3,
  });
  backGeo.rotateX(-Math.PI / 2);
  const back = new THREE.Mesh(backGeo, mats.fabric_upholstery);
  back.position.set(0, 0.18, -0.38);
  g.add(back);

  for (const ax of [-1.36, 1.36]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.92), mats.fabric_upholstery);
    arm.position.set(ax, 0.36, 0);
    g.add(arm);
  }

  // Accent throw pillows
  for (const px of [-1.05, -0.1, 0.95]) {
    const p = buildPillow(0.42, 0.14, 0.36, mats.fabric_accent);
    p.position.set(px, 0.44, -0.18);
    p.rotation.x = 0.45;
    g.add(p);
  }

  return g;
}

function buildThreeSeaterSofa(mats) {
  const g = new THREE.Group();
  g.name = 'sofa-three-seater-royal';

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.12, 0.92), mats.metal_primary);
  base.position.set(0, 0.1, 0);
  g.add(base);

  for (const [lx, lz] of [[-1.1, -0.38], [1.1, -0.38], [-1.1, 0.38], [1.1, 0.38]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.06, 12), mats.metal_primary);
    leg.position.set(lx, 0.03, lz);
    g.add(leg);
  }

  for (const cx of [-0.72, 0, 0.72]) {
    const cGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.7, 0.82, 0.05), {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.02,
      bevelSegments: 3,
    });
    cGeo.rotateX(-Math.PI / 2);
    const cushion = new THREE.Mesh(cGeo, mats.fabric_upholstery);
    cushion.position.set(cx, 0.16, 0.02);
    g.add(cushion);
  }

  const back = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.54, 0.2), mats.fabric_upholstery);
  back.position.set(0, 0.44, -0.36);
  g.add(back);

  for (const ax of [-1.1, 1.1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.46, 0.9), mats.fabric_upholstery);
    arm.position.set(ax, 0.36, 0);
    g.add(arm);
  }

  for (const px of [-0.8, 0.8]) {
    const p = buildPillow(0.4, 0.13, 0.34, mats.fabric_accent);
    p.position.set(px, 0.42, -0.16);
    p.rotation.x = 0.45;
    g.add(p);
  }

  return g;
}

function buildLoungeArmchair(mats) {
  const g = new THREE.Group();
  g.name = 'armchair-lounge-designer';

  const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.04, 32), mats.metal_primary);
  baseRing.position.y = 0.02;
  g.add(baseRing);

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.18, 20), mats.metal_primary);
  pedestal.position.y = 0.12;
  g.add(pedestal);

  const seatGeo = new THREE.CylinderGeometry(0.38, 0.34, 0.16, 32);
  const seat = new THREE.Mesh(seatGeo, mats.fabric_upholstery);
  seat.position.y = 0.28;
  g.add(seat);

  // Curved barrel backrest
  const backGeo = new THREE.CylinderGeometry(0.4, 0.38, 0.44, 32, 1, false, Math.PI * 0.6, Math.PI * 1.1);
  const back = new THREE.Mesh(backGeo, mats.fabric_upholstery);
  back.position.y = 0.5;
  g.add(back);

  const accent = buildPillow(0.34, 0.11, 0.28, mats.fabric_accent);
  accent.position.set(0, 0.42, -0.1);
  accent.rotation.x = 0.35;
  g.add(accent);

  return g;
}

function buildMarbleCoffeeTable(mats) {
  const g = new THREE.Group();
  g.name = 'coffee-table-marble';

  // Sculptural twin stone plinths + beveled oval/rounded marble top
  for (const px of [-0.36, 0.36]) {
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.34, 28), mats.stone_counter);
    plinth.position.set(px, 0.17, 0);
    g.add(plinth);
  }

  const topGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.28, 0.72, 0.24), {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 3,
  });
  topGeo.rotateX(-Math.PI / 2);
  const top = new THREE.Mesh(topGeo, mats.stone_counter);
  top.position.y = 0.34;
  g.add(top);

  // Coffee table art book + ceramic bowl
  const book = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.032, 0.22), mats.fabric_accent);
  book.position.set(-0.2, 0.405, 0.05);
  book.rotation.y = 0.18;
  g.add(book);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.06, 0.06, 24), mats.metal_primary);
  bowl.position.set(0.22, 0.415, -0.04);
  g.add(bowl);

  return g;
}

function buildSideTableBrass(mats) {
  const g = new THREE.Group();
  g.name = 'side-table-brass';

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.025, 28), mats.metal_primary);
  base.position.y = 0.0125;
  g.add(base);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.5, 20), mats.metal_primary);
  stem.position.y = 0.27;
  g.add(stem);

  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.028, 32), mats.stone_counter);
  top.position.y = 0.53;
  g.add(top);

  return g;
}

function buildTvConsoleFluted(mats) {
  const g = new THREE.Group();
  g.name = 'tv-console-fluted';

  const W = 2.4;
  const H = 0.44;
  const D = 0.46;

  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), mats.wood_cabinet);
  body.position.set(0, 0.12 + H / 2, D / 2);
  g.add(body);

  // Fluted slats
  const count = 52;
  const sw = (W - 0.04) / count;
  const slatGeo = new THREE.CylinderGeometry(sw * 0.4, sw * 0.4, H - 0.02, 8);
  for (let i = 0; i < count; i++) {
    const s = new THREE.Mesh(slatGeo, mats.wood_cabinet);
    s.position.set(-W / 2 + 0.02 + sw * (i + 0.5), 0.12 + H / 2, D + 0.002);
    g.add(s);
  }

  const top = new THREE.Mesh(new THREE.BoxGeometry(W + 0.02, 0.03, D + 0.02), mats.stone_counter);
  top.position.set(0, 0.12 + H + 0.015, D / 2);
  g.add(top);

  // 65" ultra-slim OLED TV mounted above console
  const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.9, 0.026), mats.metal_accent);
  tvFrame.position.set(0, 1.32, 0.03);
  g.add(tvFrame);

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.52, 0.86),
    new THREE.MeshPhysicalMaterial({ color: 0x0c0d10, roughness: 0.08, clearcoat: 0.9 })
  );
  screen.position.set(0, 1.32, 0.044);
  g.add(screen);

  return g;
}

function buildDisplayCabinet(mats) {
  const g = new THREE.Group();
  g.name = 'display-cabinet-illuminated';

  const W = 1.05;
  const H = 2.25;
  const D = 0.42;

  const back = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.03), mats.wood_cabinet);
  back.position.set(0, H / 2, 0.015);
  g.add(back);

  for (const sx of [-W / 2 + 0.02, W / 2 - 0.02]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.03, H, D), mats.metal_primary);
    side.position.set(sx, H / 2, D / 2);
    g.add(side);
  }

  for (let i = 0; i < 5; i++) {
    const sy = 0.12 + i * 0.5;
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(W - 0.05, 0.024, D - 0.02), mats.wood_cabinet);
    shelf.position.set(0, sy, D / 2);
    g.add(shelf);
    if (i > 0 && i < 4) {
      const led = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.01, 0.015), mats.led_emissive);
      led.position.set(0, sy - 0.015, D - 0.04);
      g.add(led);
    }
  }

  const glassDoor = new THREE.Mesh(new THREE.BoxGeometry(W - 0.06, H - 0.08, 0.012), mats.glass_clear);
  glassDoor.position.set(0, H / 2, D);
  g.add(glassDoor);

  return g;
}

function buildLuxuryRug(mats) {
  const g = new THREE.Group();
  g.name = 'rug-luxury-woven';

  const rug = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRectShape(3.2, 2.3, 0.04), { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }),
    mats.fabric_linen
  );
  rug.rotation.x = -Math.PI / 2;
  g.add(rug);

  const border = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRectShape(3.0, 2.1, 0.03), { depth: 0.014, bevelEnabled: false }),
    mats.fabric_upholstery
  );
  border.rotation.x = -Math.PI / 2;
  g.add(border);

  return g;
}

function buildFiddleFigPlant(mats) {
  const g = new THREE.Group();
  g.name = 'plant-fiddle-fig';

  const potPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.16, 0),
    new THREE.Vector2(0.21, 0.25),
    new THREE.Vector2(0.19, 0.42),
    new THREE.Vector2(0.17, 0.42),
  ];
  g.add(new THREE.Mesh(new THREE.LatheGeometry(potPts, 28), mats.ceramic_body));

  const trunkMat = new THREE.MeshStandardMaterial({ name: 'trunk', color: 0x4b3a2b, roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({ name: 'leaf_green', color: 0x355834, roughness: 0.55 });

  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.35, 0),
    new THREE.Vector3(0.03, 0.85, 0.02),
    new THREE.Vector3(-0.02, 1.35, -0.02),
    new THREE.Vector3(0.01, 1.68, 0.01),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 16, 0.022, 10, false), trunkMat));

  for (let i = 0; i < 14; i++) {
    const a = i * 2.399;
    const h = 0.9 + (i / 14) * 0.85;
    const r = 0.14 + (i % 3) * 0.07;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), leafMat);
    leaf.scale.set(1.2, 0.2, 0.85);
    leaf.position.set(Math.cos(a) * r, h, Math.sin(a) * r);
    leaf.rotation.set(0.3, a, 0.2);
    g.add(leaf);
  }

  return g;
}

function buildChandelier(mats) {
  const g = new THREE.Group();
  g.name = 'chandelier-hotel-crystal';

  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 24), mats.metal_primary);
  canopy.position.y = 0.55;
  g.add(canopy);

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.38, 12), mats.metal_primary);
  rod.position.y = 0.36;
  g.add(rod);

  // Double-tier architectural brass ring with glowing alabaster diffusers
  for (const [ry, radius, count] of [[0.18, 0.42, 10], [0.04, 0.28, 6]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.012, 12, 48), mats.metal_primary);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    g.add(ring);

    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const orb = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.11, 14), mats.led_emissive);
      orb.position.set(Math.cos(a) * radius, ry - 0.03, Math.sin(a) * radius);
      g.add(orb);
    }
  }

  return g;
}

function buildArcFloorLamp(mats) {
  const g = new THREE.Group();
  g.name = 'floor-lamp-arc';

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.04, 32), mats.stone_counter);
  base.position.y = 0.02;
  g.add(base);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.04, 0),
    new THREE.Vector3(0, 1.35, 0.04),
    new THREE.Vector3(0, 1.98, 0.36),
    new THREE.Vector3(0, 1.88, 0.72),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.012, 12, false), mats.metal_primary));

  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.2, 28), mats.fabric_linen);
  shade.position.set(0, 1.76, 0.72);
  g.add(shade);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 14), mats.led_emissive);
  bulb.position.set(0, 1.72, 0.72);
  g.add(bulb);

  return g;
}

async function exportGLB(object3D, subDir, filename) {
  const exporter = new GLTFExporter();
  const glbBuffer = await new Promise((resolve, reject) => {
    exporter.parse(
      object3D,
      (result) => resolve(result),
      (err) => reject(err),
      { binary: true }
    );
  });
  const outPath = path.join(BASE_DIR, subDir, filename);
  fs.writeFileSync(outPath, Buffer.from(glbBuffer));
  console.log(`Generated ${subDir}/${filename} (${(glbBuffer.byteLength / 1024).toFixed(1)} KB)`);
}

async function main() {
  const mats = createSlotMaterials();
  const jobs = [
    ['bedroom', 'bed-king-upholstered.glb', () => buildKingBed(mats, false)],
    ['bedroom', 'bed-king-dark-royal.glb', () => buildKingBed(mats, true)],
    ['bedroom', 'bed-queen-minimalist.glb', () => buildQueenBed(mats)],
    ['bedroom', 'bedside-table-luxury.glb', () => buildBedsideTable(mats)],
    ['bedroom', 'bedside-lamp-designer.glb', () => buildBedsideLamp(mats)],
    ['bedroom', 'wardrobe-full-height.glb', () => buildWardrobe(mats, false)],
    ['bedroom', 'wardrobe-walkin-glass.glb', () => buildWardrobe(mats, true)],
    ['bedroom', 'dressing-table-vanity.glb', () => buildDressingTable(mats)],
    ['bedroom', 'mirror-full-length.glb', () => buildFullLengthMirror(mats)],
    ['bedroom', 'bedroom-bench-tufted.glb', () => buildBedroomBench(mats)],
    ['bedroom', 'curtains-floor-to-ceiling.glb', () => buildCurtains(mats)],

    ['living', 'sofa-sectional-luxury.glb', () => buildSectionalSofa(mats)],
    ['living', 'sofa-three-seater-royal.glb', () => buildThreeSeaterSofa(mats)],
    ['living', 'armchair-lounge-designer.glb', () => buildLoungeArmchair(mats)],
    ['living', 'coffee-table-marble.glb', () => buildMarbleCoffeeTable(mats)],
    ['living', 'side-table-brass.glb', () => buildSideTableBrass(mats)],
    ['living', 'tv-console-fluted.glb', () => buildTvConsoleFluted(mats)],
    ['living', 'display-cabinet-illuminated.glb', () => buildDisplayCabinet(mats)],

    ['shared', 'rug-luxury-woven.glb', () => buildLuxuryRug(mats)],
    ['shared', 'plant-fiddle-fig.glb', () => buildFiddleFigPlant(mats)],
    ['shared', 'chandelier-hotel-crystal.glb', () => buildChandelier(mats)],
    ['shared', 'floor-lamp-arc.glb', () => buildArcFloorLamp(mats)],
  ];

  for (const [subDir, filename, fn] of jobs) {
    await exportGLB(fn(), subDir, filename);
  }
  console.log(`Done! ${jobs.length} Bedroom/Living/Shared GLB models exported.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
