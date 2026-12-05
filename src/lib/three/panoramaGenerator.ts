import * as THREE from 'three';
import { VARMORA_TILES } from '@/data/tiles';
import { PanoramaHotspot, SceneConfig, SurfaceId } from '@/types/scene';

export interface PanoramaRenderOptions {
  width: number;
  height: number;
  cameraPosition: [number, number, number];
}

export const ROOM_PANORAMA_VIEWPOINTS: Record<string, [number, number, number]> = {
  'modern-master-bathroom': [0.25, 1.55, 0.35],
};

export function getRoomCameraPosition(roomTemplateId: string): [number, number, number] {
  return ROOM_PANORAMA_VIEWPOINTS[roomTemplateId] ?? [0.25, 1.55, 0.35];
}

/**
 * Renders a 360° x 180° equirectangular panorama from a live Three.js Scene
 * using a CubeCamera + equirectangular projection shader pass.
 */
export function renderCubemapToEquirectangular(
  gl: THREE.WebGLRenderer,
  scene: THREE.Scene,
  options: PanoramaRenderOptions
): string {
  const { width, height, cameraPosition } = options;
  const maxCube = gl.capabilities.maxCubemapSize || 2048;
  const cubeSize = Math.min(maxCube, width >= 4096 ? 2048 : 1024);

  const cubeRenderTarget = new THREE.WebGLCubeRenderTarget(cubeSize, {
    type: THREE.HalfFloatType,
    generateMipmaps: false,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  });

  const equirectRT = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.UnsignedByteType,
    format: THREE.RGBAFormat,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    colorSpace: THREE.SRGBColorSpace,
    depthBuffer: false,
    stencilBuffer: false,
  });

  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const quadMat = new THREE.ShaderMaterial({
    uniforms: {
      tCube: { value: cubeRenderTarget.texture },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform samplerCube tCube;
      varying vec2 vUv;
      const float PI = 3.14159265358979323846;

      void main() {
        float phi = vUv.x * 2.0 * PI;
        float theta = (1.0 - vUv.y) * PI;
        vec3 dir = vec3(
          sin(theta) * cos(phi),
          cos(theta),
          sin(theta) * sin(phi)
        );
        vec4 col = textureCube(tCube, dir);
        gl_FragColor = col;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  const quadScene = new THREE.Scene();
  const quadMesh = new THREE.Mesh(quadGeo, quadMat);
  quadScene.add(quadMesh);
  const orthoCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const prevRenderTarget = gl.getRenderTarget();

  try {
    // 1. Capture 6 cubemap faces from the standing viewpoint
    const cubeCamera = new THREE.CubeCamera(0.05, 50, cubeRenderTarget);
    cubeCamera.position.set(cameraPosition[0], cameraPosition[1], cameraPosition[2]);
    cubeCamera.update(gl, scene);

    // 2. Project cubemap to 2:1 equirectangular render target
    gl.setRenderTarget(equirectRT);
    gl.clear();
    gl.render(quadScene, orthoCamera);

    // 3. Read pixels and flip Y onto a 2D canvas to encode JPEG
    const pixels = new Uint8Array(width * height * 4);
    gl.readRenderTargetPixels(equirectRT, 0, 0, width, height, pixels);

    const outCanvas = document.createElement('canvas');
    outCanvas.width = width;
    outCanvas.height = height;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D canvas context for panorama export');
    }

    const imgData = ctx.createImageData(width, height);
    const rowBytes = width * 4;
    for (let y = 0; y < height; y++) {
      const srcOffset = (height - 1 - y) * rowBytes;
      const dstOffset = y * rowBytes;
      imgData.data.set(pixels.subarray(srcOffset, srcOffset + rowBytes), dstOffset);
    }
    ctx.putImageData(imgData, 0, 0);

    return outCanvas.toDataURL('image/jpeg', 0.92);
  } finally {
    gl.setRenderTarget(prevRenderTarget);
    cubeRenderTarget.dispose();
    equirectRT.dispose();
    quadGeo.dispose();
    quadMat.dispose();
  }
}

function directionToLonLat(
  from: [number, number, number],
  to: [number, number, number]
): { lon: number; lat: number } {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dz = to[2] - from[2];
  const dist = Math.hypot(dx, dy, dz) || 1;
  return {
    lon: THREE.MathUtils.radToDeg(Math.atan2(dz, dx)),
    lat: THREE.MathUtils.clamp(
      THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(dy / dist, -1, 1))),
      -80,
      80
    ),
  };
}

/**
 * Generates spherical hotspots for the current bathroom surfaces so customers
 * can inspect applied Varmora tiles without interfering with drag navigation.
 */
export function buildBathroomHotspots(
  scene: SceneConfig,
  cameraPosition: [number, number, number]
): PanoramaHotspot[] {
  const anchors: { id: SurfaceId; label: string; target: [number, number, number] }[] = [
    { id: 'floor', label: 'Floor Tile', target: [0.1, 0.0, -0.35] },
    { id: 'back_wall', label: 'Vanity Wall', target: [0.55, 1.35, -1.5] },
    { id: 'shower_wall', label: 'Shower Feature Wall', target: [-1.05, 1.5, -1.49] },
    { id: 'left_wall', label: 'Window Wall', target: [-1.8, 1.15, -0.25] },
    { id: 'right_wall', label: 'Door Wall', target: [1.8, 1.35, -0.25] },
  ];

  return anchors.map((anchor) => {
    const cfg = scene.surfaces[anchor.id];
    const tile = VARMORA_TILES.find((t) => t.id === cfg.tileId);
    const { lon, lat } = directionToLonLat(cameraPosition, anchor.target);
    return {
      id: `hotspot-${anchor.id}`,
      lon,
      lat,
      title: anchor.label,
      subtitle: tile
        ? `${tile.name} · ${cfg.dimensionsMm.width}×${cfg.dimensionsMm.height}mm`
        : cfg.tileId,
      productCode: tile?.code,
      surfaceId: anchor.id,
      type: 'surface_info',
    };
  });
}
