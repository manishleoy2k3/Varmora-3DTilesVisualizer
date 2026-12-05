'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import {
  Compass,
  Loader2,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  AlertTriangle,
  X,
} from 'lucide-react';
import { createEquirectangularFallbackDataUrl } from '@/lib/three/testPanorama';
import { PanoramaHotspot } from '@/types/scene';

export interface Immersive360ViewerProps {
  /** URL (http, blob, or data URL) of a 2:1 equirectangular panorama image */
  panoramaUrl?: string | null;
  /** Optional hotspots placed in spherical coordinates */
  hotspots?: PanoramaHotspot[];
  /** Optional callback when a hotspot is clicked */
  onHotspotSelect?: (hotspot: PanoramaHotspot) => void;
  /** Optional status badge (e.g. "Outdated Preview" or timestamp) */
  statusBadge?: React.ReactNode;
  /** Optional className for outer container */
  className?: string;
  /** Initial horizontal angle in degrees */
  initialLon?: number;
  /** Initial vertical angle in degrees */
  initialLat?: number;
  /** Default FOV in degrees (recommended 75) */
  defaultFov?: number;
  /** Min FOV in degrees (recommended 35) */
  minFov?: number;
  /** Max FOV in degrees (recommended 100) */
  maxFov?: number;
}

interface CameraState {
  lon: number;
  lat: number;
  targetFov: number;
  velLon: number;
  velLat: number;
  isDragging: boolean;
}

interface DeviceOrientationState {
  enabled: boolean;
  alpha: number;
  beta: number;
  gamma: number;
  screenAngle: number;
}

function sphericalToCartesian(lonDeg: number, latDeg: number, radius: number): [number, number, number] {
  const phi = THREE.MathUtils.degToRad(90 - latDeg);
  const theta = THREE.MathUtils.degToRad(lonDeg);
  return [
    radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  ];
}

interface PanoramaSphereProps {
  texture: THREE.Texture | null;
  cameraStateRef: React.MutableRefObject<CameraState>;
  orientationRef: React.MutableRefObject<DeviceOrientationState>;
  hotspots?: PanoramaHotspot[];
  activeHotspotId: string | null;
  onHotspotClick: (hotspot: PanoramaHotspot) => void;
}

function PanoramaSphere({
  texture,
  cameraStateRef,
  orientationRef,
  hotspots,
  activeHotspotId,
  onHotspotClick,
}: PanoramaSphereProps) {
  const { camera } = useThree();
  const lookTarget = useMemo(() => new THREE.Vector3(), []);

  // Reusable math objects for DeviceOrientation quaternion mapping
  const zee = useMemo(() => new THREE.Vector3(0, 0, 1), []);
  const euler = useMemo(() => new THREE.Euler(), []);
  const q0 = useMemo(() => new THREE.Quaternion(), []);
  const q1 = useMemo(
    () => new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)),
    []
  );

  // Inverted sphere geometry so equirectangular texture is viewed from inside without mirroring
  const sphereGeometry = useMemo(() => {
    const geom = new THREE.SphereGeometry(500, 64, 48);
    geom.scale(-1, 1, 1);
    return geom;
  }, []);

  useEffect(() => {
    return () => {
      sphereGeometry.dispose();
    };
  }, [sphereGeometry]);

  useFrame((_, delta) => {
    const state = cameraStateRef.current;
    const persp = camera as THREE.PerspectiveCamera;

    // Smooth FOV zoom transition
    if (Math.abs(persp.fov - state.targetFov) > 0.05) {
      const fovLerp = Math.min(1, delta * 12);
      persp.fov = THREE.MathUtils.lerp(persp.fov, state.targetFov, fovLerp);
      persp.updateProjectionMatrix();
    }

    const orient = orientationRef.current;
    if (orient.enabled) {
      // Map device orientation (alpha, beta, gamma) + screen orientation to camera quaternion
      const alpha = THREE.MathUtils.degToRad(orient.alpha);
      const beta = THREE.MathUtils.degToRad(orient.beta);
      const gamma = THREE.MathUtils.degToRad(orient.gamma);
      const orientAngle = THREE.MathUtils.degToRad(orient.screenAngle);

      euler.set(beta, alpha, -gamma, 'YXZ');
      persp.quaternion.setFromEuler(euler);
      persp.quaternion.multiply(q1);
      persp.quaternion.multiply(q0.setFromAxisAngle(zee, -orientAngle));

      // Keep cameraState lon/lat synced in case user disables motion view
      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(persp.quaternion);
      state.lat = THREE.MathUtils.clamp(
        THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(dir.y, -1, 1))),
        -85,
        85
      );
      state.lon = THREE.MathUtils.radToDeg(Math.atan2(dir.z, dir.x));
      return;
    }

    // Apply inertia when not actively dragging
    if (!state.isDragging) {
      if (Math.abs(state.velLon) > 0.001 || Math.abs(state.velLat) > 0.001) {
        state.lon += state.velLon;
        state.lat = THREE.MathUtils.clamp(state.lat + state.velLat, -85, 85);
        const damping = Math.exp(-7.5 * delta);
        state.velLon *= damping;
        state.velLat *= damping;
      } else {
        state.velLon = 0;
        state.velLat = 0;
      }
    }

    // Position camera at centre (0, 0, 0) and look outward
    const phi = THREE.MathUtils.degToRad(90 - state.lat);
    const theta = THREE.MathUtils.degToRad(state.lon);
    lookTarget.set(
      Math.sin(phi) * Math.cos(theta),
      Math.cos(phi),
      Math.sin(phi) * Math.sin(theta)
    );
    persp.position.set(0, 0, 0);
    persp.lookAt(lookTarget);
  });

  return (
    <>
      {texture && (
        <mesh geometry={sphereGeometry}>
          <meshBasicMaterial
            key={texture.uuid}
            map={texture}
            toneMapped={false}
            side={THREE.FrontSide}
          />
        </mesh>
      )}

      {/* Future-ready non-intrusive spherical hotspots */}
      {hotspots?.map((hotspot) => {
        const pos = sphericalToCartesian(hotspot.lon, hotspot.lat, 120);
        const isActive = activeHotspotId === hotspot.id;
        return (
          <group key={hotspot.id} position={pos}>
            <Html center distanceFactor={14} zIndexRange={[5, 0]}>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onHotspotClick(hotspot);
                }}
                title={hotspot.title}
                className={`group flex h-7 w-7 items-center justify-center rounded-full border transition shadow-lg cursor-pointer ${
                  isActive
                    ? 'border-blue-300 bg-blue-500 text-white scale-110'
                    : 'border-white/80 bg-zinc-900/75 text-white hover:bg-blue-500 hover:scale-110'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-current" />
              </button>
            </Html>
          </group>
        );
      })}
    </>
  );
}

export function Immersive360Viewer({
  panoramaUrl,
  hotspots,
  onHotspotSelect,
  statusBadge,
  className = '',
  initialLon = -90,
  initialLat = -4,
  defaultFov = 75,
  minFov = 35,
  maxFov = 100,
}: Immersive360ViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeTextureRef = useRef<THREE.Texture | null>(null);

  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [motionSupported, setMotionSupported] = useState<boolean>(false);
  const [motionEnabled, setMotionEnabled] = useState<boolean>(false);
  const [motionNotice, setMotionNotice] = useState<string | null>(null);
  const [activeHotspot, setActiveHotspot] = useState<PanoramaHotspot | null>(null);

  const cameraStateRef = useRef<CameraState>({
    lon: initialLon,
    lat: initialLat,
    targetFov: defaultFov,
    velLon: 0,
    velLat: 0,
    isDragging: false,
  });

  const orientationRef = useRef<DeviceOrientationState>({
    enabled: false,
    alpha: 0,
    beta: 0,
    gamma: 0,
    screenAngle: 0,
  });

  // Pointer & pinch tracking
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const prevPinchDistRef = useRef<number | null>(null);
  const lastSinglePointerRef = useRef<{ x: number; y: number } | null>(null);

  // Detect DeviceOrientation availability on client
  useEffect(() => {
    if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
      setMotionSupported(true);
    }
  }, []);

  // Load equirectangular texture (or fallback) with proper SRGBColorSpace & GPU disposal
  useEffect(() => {
    let cancelled = false;
    const loader = new THREE.TextureLoader();

    const applyLoadedTexture = (tex: THREE.Texture) => {
      if (cancelled) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;

      if (activeTextureRef.current) {
        activeTextureRef.current.dispose();
      }
      activeTextureRef.current = tex;
      setTexture(tex);
      setIsLoading(false);
    };

    setIsLoading(true);
    setLoadError(null);

    const targetUrl = panoramaUrl || createEquirectangularFallbackDataUrl(2048, 1024);

    loader.load(
      targetUrl,
      (tex) => {
        applyLoadedTexture(tex);
      },
      undefined,
      () => {
        if (cancelled) return;
        // Attempt fallback panorama if primary URL failed
        if (panoramaUrl) {
          setLoadError('Failed to load panorama image. Showing fallback view.');
          const fallbackUrl = createEquirectangularFallbackDataUrl(2048, 1024);
          loader.load(
            fallbackUrl,
            (fallbackTex) => applyLoadedTexture(fallbackTex),
            undefined,
            () => {
              if (!cancelled) {
                setIsLoading(false);
                setLoadError('Unable to load panorama.');
              }
            }
          );
        } else {
          setIsLoading(false);
          setLoadError('Unable to generate fallback panorama.');
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [panoramaUrl]);

  // Dispose texture on unmount
  useEffect(() => {
    return () => {
      if (activeTextureRef.current) {
        activeTextureRef.current.dispose();
        activeTextureRef.current = null;
      }
    };
  }, []);

  // Sync fullscreen state with browser Fullscreen API (supports Escape key)
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Wheel zoom with passive: false to prevent page scroll
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const state = cameraStateRef.current;
      const zoomStep = e.deltaY * 0.05;
      state.targetFov = THREE.MathUtils.clamp(
        state.targetFov + zoomStep,
        minFov,
        maxFov
      );
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [minFov, maxFov]);

  // DeviceOrientation listener when Motion View is enabled
  useEffect(() => {
    const orient = orientationRef.current;
    if (!motionEnabled) {
      orient.enabled = false;
      return;
    }

    const updateScreenAngle = () => {
      const angle =
        window.screen?.orientation?.angle ??
        (window as unknown as { orientation?: number }).orientation ??
        0;
      orient.screenAngle = typeof angle === 'number' ? angle : 0;
    };

    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (event.alpha === null || event.beta === null || event.gamma === null) return;
      orient.enabled = true;
      orient.alpha = event.alpha;
      orient.beta = event.beta;
      orient.gamma = event.gamma;
    };

    updateScreenAngle();
    window.addEventListener('deviceorientation', handleOrientation);
    window.addEventListener('orientationchange', updateScreenAngle);
    window.screen?.orientation?.addEventListener?.('change', updateScreenAngle);

    return () => {
      orient.enabled = false;
      window.removeEventListener('deviceorientation', handleOrientation);
      window.removeEventListener('orientationchange', updateScreenAngle);
      window.screen?.orientation?.removeEventListener?.('change', updateScreenAngle);
    };
  }, [motionEnabled]);

  const handleToggleMotion = async () => {
    if (motionEnabled) {
      setMotionEnabled(false);
      setMotionNotice(null);
      return;
    }

    try {
      const DevOrient = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof DevOrient?.requestPermission === 'function') {
        const permission = await DevOrient.requestPermission();
        if (permission !== 'granted') {
          setMotionNotice('Motion permission denied. Use touch drag instead.');
          setTimeout(() => setMotionNotice(null), 3500);
          return;
        }
      }
      setMotionEnabled(true);
      setMotionNotice(null);
    } catch {
      setMotionNotice('Motion sensors unavailable on this device.');
      setTimeout(() => setMotionNotice(null), 3500);
    }
  };

  const handleZoomDelta = useCallback(
    (deltaFov: number) => {
      const state = cameraStateRef.current;
      state.targetFov = THREE.MathUtils.clamp(
        state.targetFov + deltaFov,
        minFov,
        maxFov
      );
    },
    [minFov, maxFov]
  );

  const handleToggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      // Fullscreen may be blocked by browser policy
    }
  };

  // Pointer & Multi-Touch Handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Ignore primary mouse buttons other than left click (e.button === 0)
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unsupported
    }

    if (pointersRef.current.size === 1) {
      lastSinglePointerRef.current = { x: e.clientX, y: e.clientY };
      cameraStateRef.current.isDragging = true;
      cameraStateRef.current.velLon = 0;
      cameraStateRef.current.velLat = 0;
      prevPinchDistRef.current = null;
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      prevPinchDistRef.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      cameraStateRef.current.isDragging = false;
    }
  };

  const handlePointerMove = useCallback(
    (e: PointerEvent | React.PointerEvent<HTMLDivElement>) => {
      if (!pointersRef.current.has(e.pointerId)) return;
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointersRef.current.size === 2) {
        const pts = Array.from(pointersRef.current.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (prevPinchDistRef.current !== null) {
          const delta = prevPinchDistRef.current - dist;
          handleZoomDelta(delta * 0.14);
        }
        prevPinchDistRef.current = dist;
        return;
      }

      if (pointersRef.current.size === 1 && lastSinglePointerRef.current) {
        const dx = e.clientX - lastSinglePointerRef.current.x;
        const dy = e.clientY - lastSinglePointerRef.current.y;
        lastSinglePointerRef.current = { x: e.clientX, y: e.clientY };

        const state = cameraStateRef.current;
        // Scale sensitivity by current FOV so zoomed-in dragging feels precise
        const sensitivity = (state.targetFov / 75) * 0.16;
        const dLon = -dx * sensitivity;
        const dLat = dy * sensitivity;

        state.lon += dLon;
        state.lat = THREE.MathUtils.clamp(state.lat + dLat, -85, 85);
        state.velLon = dLon * 0.65;
        state.velLat = dLat * 0.65;
      }
    },
    [handleZoomDelta]
  );

  const handlePointerUpOrCancel = useCallback(
    (e: PointerEvent | React.PointerEvent<HTMLDivElement>) => {
      if (!pointersRef.current.has(e.pointerId)) return;
      pointersRef.current.delete(e.pointerId);

      const el = containerRef.current;
      try {
        if (el && el.hasPointerCapture(e.pointerId)) {
          el.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }

      if (pointersRef.current.size < 2) {
        prevPinchDistRef.current = null;
      }
      if (pointersRef.current.size === 1) {
        const remaining = Array.from(pointersRef.current.values())[0];
        lastSinglePointerRef.current = { x: remaining.x, y: remaining.y };
        cameraStateRef.current.isDragging = true;
      } else if (pointersRef.current.size === 0) {
        lastSinglePointerRef.current = null;
        cameraStateRef.current.isDragging = false;
      }
    },
    []
  );

  // Attach window-level move/up listeners so dragging continues smoothly even outside container
  useEffect(() => {
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUpOrCancel);
    window.addEventListener('pointercancel', handlePointerUpOrCancel);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUpOrCancel);
      window.removeEventListener('pointercancel', handlePointerUpOrCancel);
    };
  }, [handlePointerMove, handlePointerUpOrCancel]);

  const handleHotspotClick = (hotspot: PanoramaHotspot) => {
    setActiveHotspot((prev) => (prev?.id === hotspot.id ? null : hotspot));
    onHotspotSelect?.(hotspot);
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      style={{ touchAction: 'none' }}
      className={`relative h-full w-full overflow-hidden rounded-xl border border-zinc-800 bg-[#121316] select-none cursor-grab active:cursor-grabbing ${className}`}
    >
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0, 0], fov: defaultFov, near: 0.1, far: 1000 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <PanoramaSphere
          texture={texture}
          cameraStateRef={cameraStateRef}
          orientationRef={orientationRef}
          hotspots={hotspots}
          activeHotspotId={activeHotspot?.id ?? null}
          onHotspotClick={handleHotspotClick}
        />
      </Canvas>

      {/* VisualEz-style Top-Left Minimal Controls: Plus, Minus, Fullscreen */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute top-3.5 left-3.5 z-20 flex flex-col gap-1.5"
      >
        <div className="flex flex-col overflow-hidden rounded-lg border border-zinc-700/80 bg-zinc-950/80 backdrop-blur-md shadow-xl">
          <button
            type="button"
            onClick={() => handleZoomDelta(-10)}
            aria-label="Zoom in"
            title="Zoom in"
            className="flex h-9 w-9 items-center justify-center text-zinc-100 transition hover:bg-zinc-800 cursor-pointer border-b border-zinc-800"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleZoomDelta(10)}
            aria-label="Zoom out"
            title="Zoom out"
            className="flex h-9 w-9 items-center justify-center text-zinc-100 transition hover:bg-zinc-800 cursor-pointer border-b border-zinc-800"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={isFullscreen ? 'Exit fullscreen (Esc)' : 'Fullscreen'}
            className="flex h-9 w-9 items-center justify-center text-zinc-100 transition hover:bg-zinc-800 cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Optional Status Badge (Top-Right) */}
      {statusBadge && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute top-3.5 right-3.5 z-20"
        >
          {statusBadge}
        </div>
      )}

      {/* Mobile Gyroscope / Motion View Control (Bottom-Right) */}
      {motionSupported && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-3.5 right-3.5 z-20 flex flex-col items-end gap-1.5"
        >
          {motionNotice && (
            <div className="rounded-md border border-amber-500/40 bg-zinc-950/90 px-2.5 py-1 text-[11px] text-amber-200 shadow-lg">
              {motionNotice}
            </div>
          )}
          <button
            type="button"
            onClick={handleToggleMotion}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium backdrop-blur-md shadow-lg transition cursor-pointer ${
              motionEnabled
                ? 'border-blue-400/60 bg-blue-600/90 text-white hover:bg-blue-500'
                : 'border-zinc-700/80 bg-zinc-950/80 text-zinc-200 hover:bg-zinc-800'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            {motionEnabled ? 'Disable Motion' : 'Enable Motion View'}
          </button>
        </div>
      )}

      {/* Active Hotspot Info Popup */}
      {activeHotspot && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-3.5 left-3.5 z-20 max-w-xs rounded-xl border border-zinc-700/90 bg-zinc-950/92 p-3 text-xs text-zinc-100 backdrop-blur-md shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-semibold text-blue-300">{activeHotspot.title}</div>
              {activeHotspot.subtitle && (
                <div className="mt-0.5 text-zinc-300">{activeHotspot.subtitle}</div>
              )}
              {activeHotspot.productCode && (
                <div className="mt-1 inline-block rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300">
                  {activeHotspot.productCode}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setActiveHotspot(null)}
              aria-label="Close info"
              className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Loading Indicator */}
      {isLoading && (
        <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-zinc-950/70 backdrop-blur-sm">
          <Loader2 className="h-6 w-6 animate-spin text-blue-400" />
          <span className="text-xs font-medium text-zinc-200">
            Loading 360° Panorama…
          </span>
        </div>
      )}

      {/* Non-fatal Error Banner */}
      {loadError && !isLoading && (
        <div className="pointer-events-none absolute bottom-14 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-lg border border-amber-500/40 bg-zinc-950/90 px-3 py-1.5 text-xs text-amber-200 shadow-lg">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}
    </div>
  );
}
