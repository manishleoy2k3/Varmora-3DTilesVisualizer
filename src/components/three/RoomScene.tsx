'use client';

import React from 'react';
import * as THREE from 'three';
import { getFurnitureForTemplate } from '@/data/bedroomLivingTemplates';
import { getEffectiveRoomDimensions, getRoomTemplateById } from '@/data/rooms';
import { SceneConfig, SurfaceId, TileProduct } from '@/types/scene';
import { AssetModel } from './AssetModel';
import { BathroomRoom } from './BathroomRoom';
import { TiledSurface } from './TiledSurface';

interface RoomSceneProps {
  scene: SceneConfig;
  selectedSurface: SurfaceId | null;
  onSelectSurface?: (surfaceId: SurfaceId) => void;
  selectedAssetInstanceId?: string | null;
  onSelectAsset?: (instanceId: string) => void;
  customTiles?: TileProduct[];
}

function RoomShell({
  scene,
  selectedSurface,
  onSelectSurface,
  customTiles,
  W,
  D,
  H,
  featureWidth,
  featureX,
}: RoomSceneProps & {
  W: number;
  D: number;
  H: number;
  featureWidth: number;
  featureX: number;
}) {
  return (
    <group>
      <TiledSurface
        surfaceId="floor"
        position={[0, 0, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        widthM={W}
        heightM={D}
        config={scene.surfaces.floor}
        isSelected={selectedSurface === 'floor'}
        onSelect={onSelectSurface}
        customTiles={customTiles}
      />
      <TiledSurface
        surfaceId="back_wall"
        position={[0, H / 2, -D / 2]}
        rotation={[0, 0, 0]}
        widthM={W}
        heightM={H}
        config={scene.surfaces.back_wall}
        isSelected={selectedSurface === 'back_wall'}
        onSelect={onSelectSurface}
        customTiles={customTiles}
      />
      <TiledSurface
        surfaceId="shower_wall"
        position={[featureX, H / 2, -D / 2 + 0.005]}
        rotation={[0, 0, 0]}
        widthM={featureWidth}
        heightM={H}
        config={scene.surfaces.shower_wall}
        isSelected={selectedSurface === 'shower_wall'}
        onSelect={onSelectSurface}
        customTiles={customTiles}
      />
      <TiledSurface
        surfaceId="left_wall"
        position={[-W / 2, H / 2, 0]}
        rotation={[0, Math.PI / 2, 0]}
        widthM={D}
        heightM={H}
        config={scene.surfaces.left_wall}
        isSelected={selectedSurface === 'left_wall'}
        onSelect={onSelectSurface}
        customTiles={customTiles}
      />
      <TiledSurface
        surfaceId="right_wall"
        position={[W / 2, H / 2, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        widthM={D}
        heightM={H}
        config={scene.surfaces.right_wall}
        isSelected={selectedSurface === 'right_wall'}
        onSelect={onSelectSurface}
        customTiles={customTiles}
      />
      <TiledSurface
        surfaceId="front_wall"
        position={[0, H / 2, D / 2]}
        rotation={[0, Math.PI, 0]}
        widthM={W}
        heightM={H}
        config={scene.surfaces.front_wall}
        isSelected={selectedSurface === 'front_wall'}
        onSelect={onSelectSurface}
        customTiles={customTiles}
      />

      {/* Architectural Ceiling */}
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial color="#f2f0ec" roughness={0.9} side={THREE.FrontSide} />
      </mesh>

      {/* Recessed Ceiling Downlights */}
      {[
        [-W * 0.26, H - 0.01, -D * 0.26],
        [W * 0.26, H - 0.01, -D * 0.26],
        [-W * 0.26, H - 0.01, D * 0.26],
        [W * 0.26, H - 0.01, D * 0.26],
      ].map(([lx, ly, lz], idx) => (
        <mesh key={idx} position={[lx, ly, lz]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.045, 0.07, 24]} />
          <meshStandardMaterial color="#27272a" metalness={0.6} roughness={0.3} />
        </mesh>
      ))}

      {/* Left Wall Window */}
      <group position={[-W / 2 + 0.025, H * 0.56, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.05, 1.4, 1.5]} />
          <meshStandardMaterial color="#232528" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0.015, 0, 0]}>
          <boxGeometry args={[0.02, 1.3, 1.4]} />
          <meshPhysicalMaterial
            color="#e2edf8"
            roughness={0.18}
            transmission={0.55}
            transparent
            opacity={0.85}
          />
        </mesh>
      </group>

      {/* Right Wall Architectural Door */}
      <group position={[W / 2 - 0.025, 1.05, D * 0.22]}>
        <mesh castShadow>
          <boxGeometry args={[0.05, 2.1, 0.92]} />
          <meshStandardMaterial color="#2a2420" roughness={0.5} />
        </mesh>
        <mesh position={[-0.015, 0, 0]}>
          <boxGeometry args={[0.04, 2.02, 0.84]} />
          <meshStandardMaterial color="#5b4331" roughness={0.55} />
        </mesh>
        <mesh position={[-0.045, -0.05, -0.32]}>
          <boxGeometry args={[0.02, 0.025, 0.12]} />
          <meshStandardMaterial color="#c9a55a" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>
    </group>
  );
}

function SpaBathroomFurniture({ D }: { D: number }) {
  return (
    <group>
      {/* Freestanding oval soaking tub */}
      <group position={[-0.35, 0.3, -D / 2 + 0.65]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.48, 0.42, 0.56, 32]} />
          <meshPhysicalMaterial color="#f6f5f2" roughness={0.18} clearcoat={0.5} />
        </mesh>
        <mesh position={[0, 0.26, 0]}>
          <cylinderGeometry args={[0.42, 0.42, 0.04, 32]} />
          <meshPhysicalMaterial color="#cbe3ee" roughness={0.08} transmission={0.4} transparent opacity={0.8} />
        </mesh>
      </group>
      {/* Teak spa bench */}
      <mesh position={[0.95, 0.22, -D / 2 + 0.55]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 0.06, 0.4]} />
        <meshStandardMaterial color="#8b5e3c" roughness={0.6} />
      </mesh>
      {[0.58, 1.32].map((lx, i) => (
        <mesh key={i} position={[lx, 0.1, -D / 2 + 0.55]} castShadow>
          <boxGeometry args={[0.06, 0.2, 0.36]} />
          <meshStandardMaterial color="#27272a" roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

function LivingRoomFurniture({ D }: { D: number }) {
  return (
    <group>
      {/* Sofa facing TV back wall */}
      <group position={[0, 0, D * 0.18]}>
        <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 0.38, 0.92]} />
          <meshStandardMaterial color="#d4cfc7" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.52, 0.36]} castShadow>
          <boxGeometry args={[2.5, 0.44, 0.2]} />
          <meshStandardMaterial color="#c9c3ba" roughness={0.85} />
        </mesh>
        {/* Armrests */}
        {[-1.16, 1.16].map((ax, i) => (
          <mesh key={i} position={[ax, 0.38, 0]} castShadow>
            <boxGeometry args={[0.18, 0.36, 0.92]} />
            <meshStandardMaterial color="#c9c3ba" roughness={0.85} />
          </mesh>
        ))}
      </group>
      {/* Low coffee table */}
      <mesh position={[0, 0.2, -0.35]} castShadow receiveShadow>
        <boxGeometry args={[1.25, 0.05, 0.7]} />
        <meshStandardMaterial color="#4a3728" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.1, -0.35]} castShadow>
        <boxGeometry args={[0.9, 0.18, 0.45]} />
        <meshStandardMaterial color="#1f2023" metalness={0.4} roughness={0.5} />
      </mesh>
      {/* Floating TV media console & 65" display */}
      <mesh position={[0, 0.32, -D / 2 + 0.24]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 0.34, 0.42]} />
        <meshStandardMaterial color="#3c2f24" roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.32, -D / 2 + 0.05]} castShadow>
        <boxGeometry args={[1.65, 0.95, 0.04]} />
        <meshPhysicalMaterial color="#111215" roughness={0.12} clearcoat={0.8} />
      </mesh>
    </group>
  );
}

function KitchenFurniture({ W, D }: { W: number; D: number }) {
  return (
    <group>
      {/* Back counter base cabinets + quartz top */}
      <mesh position={[0, 0.43, -D / 2 + 0.34]} castShadow receiveShadow>
        <boxGeometry args={[W - 0.3, 0.86, 0.64]} />
        <meshStandardMaterial color="#32363d" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.88, -D / 2 + 0.35]} castShadow receiveShadow>
        <boxGeometry args={[W - 0.26, 0.04, 0.68]} />
        <meshPhysicalMaterial color="#f2efe9" roughness={0.12} clearcoat={0.7} />
      </mesh>
      {/* Upper wall cabinets */}
      <mesh position={[-0.95, 2.05, -D / 2 + 0.2]} castShadow>
        <boxGeometry args={[1.2, 0.72, 0.38]} />
        <meshStandardMaterial color="#6e533e" roughness={0.5} />
      </mesh>
      <mesh position={[0.95, 2.05, -D / 2 + 0.2]} castShadow>
        <boxGeometry args={[1.2, 0.72, 0.38]} />
        <meshStandardMaterial color="#6e533e" roughness={0.5} />
      </mesh>
      {/* Chimney hood */}
      <mesh position={[0, 1.9, -D / 2 + 0.24]} castShadow>
        <boxGeometry args={[0.75, 0.45, 0.42]} />
        <meshStandardMaterial color="#27272a" metalness={0.75} roughness={0.28} />
      </mesh>
      {/* Center Island */}
      <mesh position={[0, 0.44, 0.45]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.88, 0.85]} />
        <meshStandardMaterial color="#2b2e35" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.9, 0.45]} castShadow receiveShadow>
        <boxGeometry args={[1.9, 0.05, 0.95]} />
        <meshPhysicalMaterial color="#f5f2ec" roughness={0.12} clearcoat={0.7} />
      </mesh>
    </group>
  );
}

function BedroomFurniture({ D }: { D: number }) {
  return (
    <group>
      {/* King bed frame & mattress */}
      <mesh position={[0, 0.16, -D / 2 + 1.15]} castShadow receiveShadow>
        <boxGeometry args={[1.95, 0.28, 2.15]} />
        <meshStandardMaterial color="#4c3c31" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.38, -D / 2 + 1.15]} castShadow receiveShadow>
        <boxGeometry args={[1.84, 0.22, 2.04]} />
        <meshStandardMaterial color="#f0ede8" roughness={0.85} />
      </mesh>
      {/* Upholstered headboard */}
      <mesh position={[0, 0.72, -D / 2 + 0.08]} castShadow>
        <boxGeometry args={[2.1, 1.15, 0.12]} />
        <meshStandardMaterial color="#7e776f" roughness={0.85} />
      </mesh>
      {/* Pillows */}
      {[-0.46, 0.46].map((px, i) => (
        <mesh key={i} position={[px, 0.54, -D / 2 + 0.34]} castShadow>
          <boxGeometry args={[0.68, 0.14, 0.42]} />
          <meshStandardMaterial color="#faf8f5" roughness={0.9} />
        </mesh>
      ))}
      {/* Nightstands */}
      {[-1.32, 1.32].map((nx, i) => (
        <group key={i} position={[nx, 0.26, -D / 2 + 0.28]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.5, 0.52, 0.44]} />
            <meshStandardMaterial color="#3c2f25" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.38, 0]} castShadow>
            <cylinderGeometry args={[0.11, 0.14, 0.24, 20]} />
            <meshStandardMaterial color="#f5e6cf" emissive="#fbbf24" emissiveIntensity={0.25} roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function CommercialLobbyFurniture({ D }: { D: number }) {
  return (
    <group>
      {/* Stone reception desk */}
      <mesh position={[0, 0.54, -D / 2 + 1.25]} castShadow receiveShadow>
        <boxGeometry args={[2.4, 1.08, 0.72]} />
        <meshPhysicalMaterial color="#23252a" roughness={0.22} clearcoat={0.5} />
      </mesh>
      <mesh position={[0, 1.1, -D / 2 + 1.25]} castShadow>
        <boxGeometry args={[2.48, 0.05, 0.78]} />
        <meshPhysicalMaterial color="#ebe6dc" roughness={0.14} clearcoat={0.7} />
      </mesh>
      {/* Lounge armchairs */}
      {[-1.65, 1.65].map((lx, i) => (
        <group key={i} position={[lx, 0.24, 0.7]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.78, 0.42, 0.78]} />
            <meshStandardMaterial color="#8d6b4f" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.32, 0.3]} castShadow>
            <boxGeometry args={[0.78, 0.36, 0.18]} />
            <meshStandardMaterial color="#8d6b4f" roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function RoomScene({
  scene,
  selectedSurface,
  onSelectSurface,
  selectedAssetInstanceId,
  onSelectAsset,
  customTiles,
}: RoomSceneProps) {
  const template = getRoomTemplateById(scene.roomTemplateId);

  if (template.category === 'bathroom') {
    return (
      <BathroomRoom
        scene={scene}
        selectedSurface={selectedSurface}
        onSelectSurface={onSelectSurface}
        selectedAssetInstanceId={selectedAssetInstanceId}
        onSelectAsset={onSelectAsset}
        customTiles={customTiles}
      />
    );
  }

  const { width: W, depth: D, height: H } = getEffectiveRoomDimensions(scene);
  const featureSurface = template.surfaces.find((s) => s.id === 'shower_wall');
  const featureWidth = Math.min(featureSurface?.widthM ?? 2.2, W * 0.45);
  const featureX = scene.roomTemplateId === 'minimalist-spa-bathroom' ? -0.75 : 0;

  const isLuxuryGLBRoom = template.category === 'bedroom' || template.category === 'living';
  const luxuryFurniture =
    isLuxuryGLBRoom
      ? scene.furniture && scene.furniture.length > 0
        ? scene.furniture
        : getFurnitureForTemplate(scene.roomTemplateId)
      : [];

  return (
    <group>
      <RoomShell
        scene={scene}
        selectedSurface={selectedSurface}
        onSelectSurface={onSelectSurface}
        customTiles={customTiles}
        W={W}
        D={D}
        H={H}
        featureWidth={featureWidth}
        featureX={featureX}
      />
      {isLuxuryGLBRoom && (
        <>
          {/* Warm perimeter ceiling cove lighting */}
          <mesh position={[0, H - 0.035, -(D - 0.55) / 2]}>
            <boxGeometry args={[W - 0.55, 0.015, 0.02]} />
            <meshStandardMaterial color="#ffe4b5" emissive="#ffd18c" emissiveIntensity={1.5} />
          </mesh>
          <mesh position={[0, H - 0.035, (D - 0.55) / 2]}>
            <boxGeometry args={[W - 0.55, 0.015, 0.02]} />
            <meshStandardMaterial color="#ffe4b5" emissive="#ffd18c" emissiveIntensity={1.3} />
          </mesh>
          {luxuryFurniture.map((item) => (
            <AssetModel
              key={item.instanceId}
              item={item}
              isSelected={selectedAssetInstanceId === item.instanceId}
              onSelect={onSelectAsset}
            />
          ))}
        </>
      )}
      {scene.roomTemplateId === 'modern-kitchen' && <KitchenFurniture W={W} D={D} />}
      {scene.roomTemplateId === 'commercial-lobby' && <CommercialLobbyFurniture D={D} />}
    </group>
  );
}
