import * as THREE from 'three';
import { getRoomTemplateById } from '@/data/rooms';
import { resolvePlayerCollision } from '../camera/RoomCollision';

export interface WalkthroughKeyframe {
  shotNumber: number;
  title: string;
  subtitle: string;
  position: [number, number, number];
  lookAt: [number, number, number];
  fov?: number;
}

/**
 * Generates an 8-shot cinematic walkthrough sequence tailored to the active room template,
 * with every waypoint validated against room boundaries & obstacle collisions.
 */
export function buildWalkthroughSequence(roomTemplateId: string): WalkthroughKeyframe[] {
  const template = getRoomTemplateById(roomTemplateId);
  const { width: W, depth: D, height: H } = template.dimensionsM;

  const clampWalkPos = (pos: [number, number, number]): [number, number, number] => {
    const [rx, , rz] = resolvePlayerCollision(pos, roomTemplateId, 0.25);
    const ry = THREE.MathUtils.clamp(pos[1], 0.95, H - 0.35);
    return [rx, ry, rz];
  };

  if (roomTemplateId === 'modern-luxury-bathroom') {
    return [
      {
        shotNumber: 1,
        title: 'Room Introduction',
        subtitle: 'Entering the bathroom & overall layout',
        position: clampWalkPos([1.22, 1.65, 0.78]),
        lookAt: [-0.45, 1.25, -0.75],
        fov: 68,
      },
      {
        shotNumber: 2,
        title: 'Floor Reveal',
        subtitle: 'Floor tile pattern, grout lines & scale',
        position: clampWalkPos([0.35, 1.15, 0.65]),
        lookAt: [-0.15, 0.02, -0.25],
        fov: 64,
      },
      {
        shotNumber: 3,
        title: 'Left Wall',
        subtitle: 'Window wall tile finish & daylight',
        position: clampWalkPos([0.25, 1.55, 0.35]),
        lookAt: [-W / 2, 1.45, 0.1],
        fov: 66,
      },
      {
        shotNumber: 4,
        title: 'Feature Wall & Vanity',
        subtitle: 'Marble veining, mirror & floating vanity',
        position: clampWalkPos([0.35, 1.58, 0.25]),
        lookAt: [0.35, 1.4, -D / 2],
        fov: 65,
      },
      {
        shotNumber: 5,
        title: 'Shower Area',
        subtitle: 'Walk-in shower tiles, glass & drainage',
        position: clampWalkPos([-0.88, 1.55, 0.05]),
        lookAt: [-1.05, 1.32, -D / 2],
        fov: 68,
      },
      {
        shotNumber: 6,
        title: 'Right Wall & Fittings',
        subtitle: 'Heated towel rail, door & wall cladding',
        position: clampWalkPos([-0.15, 1.52, -0.05]),
        lookAt: [W / 2, 1.35, 0.05],
        fov: 66,
      },
      {
        shotNumber: 7,
        title: 'Ceiling & Lighting',
        subtitle: 'Recessed downlights & full vertical volume',
        position: clampWalkPos([0.05, 1.45, 0.35]),
        lookAt: [-0.1, H - 0.05, -0.35],
        fov: 72,
      },
      {
        shotNumber: 8,
        title: 'Final Wide Shot',
        subtitle: 'Complete bathroom architectural composition',
        position: clampWalkPos([1.22, 1.65, 1.05]),
        lookAt: [-0.35, 1.15, -0.7],
        fov: 72,
      },
    ];
  }

  // Generic 8-shot cinematic sequence for all other room templates
  return [
    {
      shotNumber: 1,
      title: 'Room Introduction',
      subtitle: 'Smooth entrance into the space',
      position: clampWalkPos([W * 0.32, 1.65, D * 0.32]),
      lookAt: [-W * 0.15, 1.25, -D * 0.2],
      fov: 68,
    },
    {
      shotNumber: 2,
      title: 'Floor Reveal',
      subtitle: 'Floor tile pattern & grout alignment',
      position: clampWalkPos([0.2, 1.18, D * 0.25]),
      lookAt: [0, 0.02, -0.15],
      fov: 64,
    },
    {
      shotNumber: 3,
      title: 'Left Wall',
      subtitle: 'Left wall cladding & architectural window',
      position: clampWalkPos([0.15, 1.55, 0.2]),
      lookAt: [-W / 2, 1.45, 0],
      fov: 66,
    },
    {
      shotNumber: 4,
      title: 'Feature Wall',
      subtitle: 'Primary feature wall & surface finish',
      position: clampWalkPos([0, 1.58, D * 0.18]),
      lookAt: [0, 1.45, -D / 2],
      fov: 65,
    },
    {
      shotNumber: 5,
      title: 'Feature Zone Close-Up',
      subtitle: 'Detailed surface & fixture composition',
      position: clampWalkPos([-W * 0.18, 1.55, 0.0]),
      lookAt: [-W * 0.15, 1.3, -D / 2],
      fov: 66,
    },
    {
      shotNumber: 6,
      title: 'Right Wall',
      subtitle: 'Right wall & entrance architecture',
      position: clampWalkPos([-0.15, 1.52, 0.0]),
      lookAt: [W / 2, 1.35, 0.1],
      fov: 66,
    },
    {
      shotNumber: 7,
      title: 'Ceiling & Lighting',
      subtitle: 'Overhead lighting & room volume',
      position: clampWalkPos([0, 1.45, 0.2]),
      lookAt: [0, H - 0.05, -0.2],
      fov: 72,
    },
    {
      shotNumber: 8,
      title: 'Final Wide Shot',
      subtitle: 'Complete room overview',
      position: clampWalkPos([W * 0.34, 1.65, D * 0.34]),
      lookAt: [-W * 0.1, 1.15, -D * 0.2],
      fov: 72,
    },
  ];
}
