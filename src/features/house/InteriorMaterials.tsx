import { createContext, useContext, useMemo, type ReactNode } from "react";
import { RoundedBox, useTexture } from "@react-three/drei";
import { RepeatWrapping, SRGBColorSpace, Vector2 } from "three";
import type { MeshStandardMaterialProps } from "@react-three/fiber";

export type Vec = [number, number, number];
type Surface = "oak" | "stone" | "linen";
const Materials = createContext<Record<Surface, MeshStandardMaterialProps>>({
  oak: {},
  stone: {},
  linen: {},
});

const textureFiles = [
  "/materials/oak-color.jpg",
  "/materials/oak-normal.jpg",
  "/materials/stone-color.jpg",
  "/materials/stone-normal.jpg",
  "/materials/linen-normal.jpg",
] as const;

export function InteriorMaterials({ children }: { children: ReactNode }) {
  const [oakColor, oakNormal, stoneColor, stoneNormal, linenNormal] =
    useTexture([...textureFiles]);
  const maps = useMemo(() => {
    const configured = [
      [oakColor!, 2.45, true],
      [oakNormal!, 2.45, false],
      [stoneColor!, 2.8, true],
      [stoneNormal!, 2.8, false],
      [linenNormal!, 5, false],
    ] as const;
    for (const [texture, repeat, color] of configured) {
      texture.wrapS = texture.wrapT = RepeatWrapping;
      texture.repeat.set(repeat, repeat);
      texture.anisotropy = 4;
      if (color) texture.colorSpace = SRGBColorSpace;
      texture.needsUpdate = true;
    }
    return {
      oak: {
        map: oakColor,
        normalMap: oakNormal,
        normalScale: new Vector2(0.42, 0.42),
        roughness: 0.59,
      },
      stone: {
        map: stoneColor,
        normalMap: stoneNormal,
        normalScale: new Vector2(0.36, 0.36),
        roughness: 0.53,
      },
      linen: {
        normalMap: linenNormal,
        normalScale: new Vector2(0.33, 0.33),
        roughness: 0.91,
      },
    };
  }, [oakColor, oakNormal, stoneColor, stoneNormal, linenNormal]);
  return <Materials.Provider value={maps}>{children}</Materials.Provider>;
}

export function Finish({
  color,
  surface,
  roughness,
  metalness,
}: {
  color: string;
  surface?: Surface;
  roughness?: number;
  metalness?: number;
}) {
  const maps = useContext(Materials);
  return (
    <meshStandardMaterial
      color={color}
      roughness={roughness ?? 0.77}
      metalness={metalness ?? 0}
      {...(surface ? maps[surface] : {})}
    />
  );
}

export function Solid({
  at,
  size,
  color,
  round = 0,
  rotation,
  surface,
  roughness,
  metalness,
  cast = true,
}: {
  at: Vec;
  size: Vec;
  color: string;
  round?: number;
  rotation?: Vec;
  surface?: Surface;
  roughness?: number;
  metalness?: number;
  cast?: boolean;
}) {
  const finish = (
    <Finish
      color={color}
      surface={surface}
      roughness={roughness}
      metalness={metalness}
    />
  );
  return round ? (
    <RoundedBox
      position={at}
      rotation={rotation}
      args={size}
      radius={round}
      smoothness={2}
      castShadow={cast}
      receiveShadow
    >
      {finish}
    </RoundedBox>
  ) : (
    <mesh position={at} rotation={rotation} castShadow={cast} receiveShadow>
      <boxGeometry args={size} />
      {finish}
    </mesh>
  );
}

export function Turned({
  at,
  size,
  color,
  metalness,
  rotation,
}: {
  at: Vec;
  size: Vec;
  color: string;
  metalness?: number;
  rotation?: Vec;
}) {
  return (
    <mesh position={at} rotation={rotation} castShadow receiveShadow>
      <cylinderGeometry args={[...size, 28]} />
      <Finish
        color={color}
        metalness={metalness}
        roughness={metalness ? 0.32 : 0.66}
      />
    </mesh>
  );
}

export function Soft({
  at,
  size,
  color,
  rotation,
  surface,
}: {
  at: Vec;
  size: Vec;
  color: string;
  rotation?: Vec;
  surface?: Surface;
}) {
  return (
    <mesh
      position={at}
      scale={size}
      rotation={rotation}
      castShadow
      receiveShadow
    >
      <sphereGeometry args={[1, 26, 16]} />
      <Finish color={color} surface={surface} />
    </mesh>
  );
}
