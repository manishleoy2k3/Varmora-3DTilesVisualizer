'use client';

import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Center, Environment, Lightformer, OrbitControls, useGLTF } from '@react-three/drei';

function PreviewModel({ url }: { url: string }) {
  const gltf = useGLTF(url);
  return (
    <Center>
      <primitive object={gltf.scene.clone(true)} />
    </Center>
  );
}

export function AssetPreview3D({ assetUrl }: { assetUrl: string }) {
  if (!assetUrl) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-xs text-zinc-500">
        Select or upload a GLB asset to preview in 3D
      </div>
    );
  }

  return (
    <div className="h-full w-full overflow-hidden rounded-xl border border-zinc-800 bg-[#14161a]">
      <Canvas shadows camera={{ position: [2.2, 1.5, 2.4], fov: 45 }}>
        <color attach="background" args={['#14161a']} />
        <Environment resolution={128}>
          <Lightformer form="rect" intensity={2.2} color="#fff7eb" scale={[5, 4, 1]} position={[0, 4, 2]} />
          <Lightformer form="rect" intensity={1.2} color="#dbeafe" scale={[4, 3, 1]} position={[-4, 2, -2]} />
        </Environment>
        <ambientLight intensity={0.6} />
        <directionalLight position={[3, 5, 3]} intensity={1.5} castShadow />
        <gridHelper args={[6, 12, '#33363f', '#22242a']} position={[0, -0.8, 0]} />
        <Suspense fallback={null}>
          <PreviewModel url={assetUrl} />
        </Suspense>
        <OrbitControls makeDefault enableDamping dampingFactor={0.08} />
      </Canvas>
    </div>
  );
}
