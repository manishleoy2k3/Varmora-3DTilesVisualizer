/**
 * Generates a genuine 2:1 equirectangular test/fallback panorama using
 * spherical ray-box intersection so straight lines curve naturally in
 * equirectangular space and appear straight inside the 360° sphere viewer.
 */
export function createEquirectangularFallbackDataUrl(
  width = 2048,
  height = 1024
): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const imgData = ctx.createImageData(width, height);
  const data = imgData.data;

  // Virtual showroom room bounds (meters) around eye-level origin (0, 0, 0)
  const halfW = 2.0; // X: -2..2
  const halfD = 2.0; // Z: -2..2
  const floorY = -1.55;
  const ceilY = 1.25;

  for (let y = 0; y < height; y++) {
    const v = y / (height - 1);
    const phi = v * Math.PI; // 0 (zenith) to PI (nadir)
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);

    for (let x = 0; x < width; x++) {
      const u = x / (width - 1);
      const theta = (u - 0.5) * 2 * Math.PI; // -PI to PI

      const dx = sinPhi * Math.cos(theta);
      const dy = cosPhi;
      const dz = sinPhi * Math.sin(theta);

      // Ray-box intersection to find which room surface is hit
      let tMin = Infinity;
      let hitType: 'floor' | 'ceiling' | 'wall' = 'wall';
      let hx = 0;
      let hy = 0;
      let hz = 0;

      // Floor / Ceiling
      if (dy < -1e-5) {
        const t = floorY / dy;
        if (t > 0 && t < tMin) {
          tMin = t;
          hitType = 'floor';
        }
      } else if (dy > 1e-5) {
        const t = ceilY / dy;
        if (t > 0 && t < tMin) {
          tMin = t;
          hitType = 'ceiling';
        }
      }

      // X walls
      if (Math.abs(dx) > 1e-5) {
        const tx = (dx > 0 ? halfW : -halfW) / dx;
        if (tx > 0 && tx < tMin) {
          tMin = tx;
          hitType = 'wall';
        }
      }

      // Z walls
      if (Math.abs(dz) > 1e-5) {
        const tz = (dz > 0 ? halfD : -halfD) / dz;
        if (tz > 0 && tz < tMin) {
          tMin = tz;
          hitType = 'wall';
        }
      }

      hx = dx * tMin;
      hy = dy * tMin;
      hz = dz * tMin;

      // Distance attenuation for subtle architectural depth
      const distFactor = Math.max(0.65, Math.min(1, 1.18 - tMin * 0.08));

      let r = 220;
      let g = 216;
      let b = 210;

      if (hitType === 'floor') {
        // Warm marble tile grid (0.6m x 0.6m)
        const gx = Math.abs(((hx + halfW) / 0.6) % 1);
        const gz = Math.abs(((hz + halfD) / 0.6) % 1);
        const isGrout = gx < 0.025 || gz < 0.025;
        if (isGrout) {
          r = 165;
          g = 158;
          b = 148;
        } else {
          const checker =
            (Math.floor((hx + halfW) / 0.6) + Math.floor((hz + halfD) / 0.6)) % 2 === 0;
          r = checker ? 226 : 214;
          g = checker ? 218 : 205;
          b = checker ? 204 : 192;
        }
      } else if (hitType === 'ceiling') {
        r = 242;
        g = 240;
        b = 235;
      } else {
        // Wall tile grid (0.6m x 1.2m)
        const wallU = Math.abs(Math.abs(hx) > Math.abs(hz) ? hz : hx);
        const gx = Math.abs(((wallU + 2) / 0.6) % 1);
        const gy = Math.abs(((hy - floorY) / 1.2) % 1);
        const isGrout = gx < 0.02 || gy < 0.015;
        if (isGrout) {
          r = 188;
          g = 185;
          b = 178;
        } else {
          r = 236;
          g = 233;
          b = 227;
        }
      }

      const idx = (y * width + x) * 4;
      data[idx] = Math.round(r * distFactor);
      data[idx + 1] = Math.round(g * distFactor);
      data[idx + 2] = Math.round(b * distFactor);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.88);
}
