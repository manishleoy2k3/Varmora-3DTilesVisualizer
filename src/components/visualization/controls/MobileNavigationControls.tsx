'use client';

import React, { useRef, useState } from 'react';
import { Compass } from 'lucide-react';
import { MobileNavigationInput } from '../camera/FirstPersonController';

interface MobileNavigationControlsProps {
  mobileInputRef: React.MutableRefObject<MobileNavigationInput>;
  gyroEnabled: boolean;
  onToggleGyro: () => void;
  visible: boolean;
}

export function MobileNavigationControls({
  mobileInputRef,
  gyroEnabled,
  onToggleGyro,
  visible,
}: MobileNavigationControlsProps) {
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyPointerIdRef = useRef<number | null>(null);
  const joyCenterRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const lookPointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const prevPinchDistRef = useRef<number | null>(null);
  const lastLookRef = useRef<{ x: number; y: number } | null>(null);

  if (!visible) return null;

  const MAX_JOY_RADIUS = 38;

  const updateJoystick = (clientX: number, clientY: number) => {
    const dx = clientX - joyCenterRef.current.x;
    const dy = clientY - joyCenterRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, MAX_JOY_RADIUS);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clampedDist;
    const ky = Math.sin(angle) * clampedDist;

    setKnobOffset({ x: kx, y: ky });

    const normX = kx / MAX_JOY_RADIUS;
    const normY = -ky / MAX_JOY_RADIUS; // Up on screen = forward (+1)
    mobileInputRef.current.moveX = Math.abs(normX) < 0.08 ? 0 : normX;
    mobileInputRef.current.moveY = Math.abs(normY) < 0.08 ? 0 : normY;
  };

  const resetJoystick = () => {
    joyPointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    mobileInputRef.current.moveX = 0;
    mobileInputRef.current.moveY = 0;
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-end justify-between p-4 md:hidden">
      {/* LEFT SIDE: Virtual Movement Joystick */}
      <div className="pointer-events-auto flex flex-col items-center gap-1.5">
        <div
          role="application"
          aria-label="Virtual movement joystick"
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            const rect = e.currentTarget.getBoundingClientRect();
            joyCenterRef.current = {
              x: rect.left + rect.width / 2,
              y: rect.top + rect.height / 2,
            };
            joyPointerIdRef.current = e.pointerId;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore
            }
            updateJoystick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (joyPointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            updateJoystick(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (joyPointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            resetJoystick();
          }}
          onPointerCancel={resetJoystick}
          style={{ touchAction: 'none' }}
          className="relative flex h-24 w-24 items-center justify-center rounded-full border border-white/25 bg-zinc-950/55 backdrop-blur-md shadow-xl"
        >
          <div
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
            className="h-10 w-10 rounded-full border border-amber-300/70 bg-amber-400/80 shadow-lg transition-transform duration-75"
          />
        </div>
        <span className="rounded bg-zinc-950/70 px-2 py-0.5 text-[10px] font-medium text-zinc-300">
          Move
        </span>
      </div>

      {/* RIGHT SIDE: Touch-Drag Look Pad + Gyroscope Toggle */}
      <div className="pointer-events-auto flex flex-col items-end gap-2">
        <button
          type="button"
          onClick={onToggleGyro}
          className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-medium backdrop-blur-md shadow-lg ${
            gyroEnabled
              ? 'border-blue-400/60 bg-blue-500/80 text-white'
              : 'border-white/20 bg-zinc-950/70 text-zinc-200'
          }`}
        >
          <Compass className="h-3 w-3" />
          {gyroEnabled ? 'Motion On' : 'Gyro'}
        </button>

        <div
          role="application"
          aria-label="Touch-drag camera look pad"
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            lookPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore
            }
            if (lookPointersRef.current.size === 1) {
              lastLookRef.current = { x: e.clientX, y: e.clientY };
              prevPinchDistRef.current = null;
            } else if (lookPointersRef.current.size === 2) {
              const pts = Array.from(lookPointersRef.current.values());
              prevPinchDistRef.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
            }
          }}
          onPointerMove={(e) => {
            if (!lookPointersRef.current.has(e.pointerId)) return;
            e.stopPropagation();
            lookPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

            if (lookPointersRef.current.size === 2) {
              const pts = Array.from(lookPointersRef.current.values());
              const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
              if (prevPinchDistRef.current !== null) {
                mobileInputRef.current.fovDelta += (prevPinchDistRef.current - dist) * 0.12;
              }
              prevPinchDistRef.current = dist;
              return;
            }

            if (lookPointersRef.current.size === 1 && lastLookRef.current) {
              mobileInputRef.current.lookDeltaX += e.clientX - lastLookRef.current.x;
              mobileInputRef.current.lookDeltaY += e.clientY - lastLookRef.current.y;
              lastLookRef.current = { x: e.clientX, y: e.clientY };
            }
          }}
          onPointerUp={(e) => {
            lookPointersRef.current.delete(e.pointerId);
            if (lookPointersRef.current.size < 2) prevPinchDistRef.current = null;
            if (lookPointersRef.current.size === 1) {
              const rem = Array.from(lookPointersRef.current.values())[0];
              lastLookRef.current = { x: rem.x, y: rem.y };
            } else {
              lastLookRef.current = null;
            }
          }}
          onPointerCancel={() => {
            lookPointersRef.current.clear();
            lastLookRef.current = null;
            prevPinchDistRef.current = null;
          }}
          style={{ touchAction: 'none' }}
          className="flex h-24 w-28 items-center justify-center rounded-2xl border border-white/25 bg-zinc-950/55 text-[10px] font-medium text-zinc-300 backdrop-blur-md shadow-xl"
        >
          Swipe to Look
        </div>
      </div>
    </div>
  );
}
