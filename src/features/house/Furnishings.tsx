import { useMemo } from "react";
import { DoubleSide, PlaneGeometry } from "three";
import { Solid as S, Turned as T, Soft, type Vec } from "./InteriorMaterials";

const wood = "#976c47";
const darkWood = "#604733";
const brass = "#ad8455";
const linen = "#e4d8c4";
const dark = "#2e2d29";
const cream = "#eae3d5";
const ceramic = "#e9e8de";

export function Plant({ at, scale = 1 }: { at: Vec; scale?: number }) {
  return (
    <group position={at} scale={scale}>
      <T at={[0, 0.16, 0]} size={[0.21, 0.15, 0.32]} color="#a4644c" />
      <T at={[0, 0.32, 0]} size={[0.18, 0.18, 0.02]} color="#4b3c2c" />
      {Array.from({ length: 9 }, (_, index) => {
        const angle = index * 2.4;
        const height = 0.53 + (index % 4) * 0.09;
        return (
          <group key={index} rotation={[0, angle, 0]}>
            <T
              at={[0, height - 0.1, 0.055]}
              size={[0.009, 0.015, 0.32]}
              rotation={[0.4, 0, 0]}
              color="#59704b"
            />
            <Soft
              at={[0, height, 0.16]}
              size={[0.072, 0.026, 0.19]}
              rotation={[-0.48, 0.1, 0.05]}
              color={index % 2 ? "#6c8152" : "#496b42"}
            />
            <Soft
              at={[0, height + 0.12, 0.095]}
              size={[0.065, 0.024, 0.15]}
              rotation={[0.56, 0.12, 0.05]}
              color="#738c59"
            />
          </group>
        );
      })}
    </group>
  );
}

function Books({
  at,
  colors = ["#a67659", "#d5cbb7", "#737967"],
}: {
  at: Vec;
  colors?: string[];
}) {
  return (
    <group position={at}>
      {colors.map((color, index) => (
        <group
          key={color}
          position={[0, 0.032 + index * 0.045, 0]}
          rotation={[0, 0.15 * index, 0]}
        >
          <S
            at={[0, 0, 0]}
            size={[0.27, 0.049, 0.18]}
            round={0.012}
            color={color}
          />
          <S at={[0, 0, 0.082]} size={[0.24, 0.03, 0.02]} color="#dad0ba" />
        </group>
      ))}
    </group>
  );
}

export function Print({
  at,
  angle = 0,
  variant = 0,
}: {
  at: Vec;
  angle?: number;
  variant?: number;
}) {
  return (
    <group position={at} rotation={[0, angle, 0]}>
      <S
        at={[0, 0, 0]}
        size={[0.47, 0.61, 0.036]}
        color={darkWood}
        round={0.012}
      />
      <S at={[0, 0, 0.02]} size={[0.424, 0.561, 0.014]} color="#e8ddc7" />
      <S
        at={[0, 0, 0.031]}
        size={[0.34, 0.43, 0.008]}
        color={variant ? "#a1a396" : "#c49b7c"}
      />
      <Soft
        at={[0.048, 0.078, 0.037]}
        size={[0.076, 0.105, 0.003]}
        color={variant ? "#ddd3b2" : "#e9d4b5"}
      />
      <S
        at={[-0.027, -0.102, 0.039]}
        size={[0.25, 0.111, 0.004]}
        rotation={[0, 0, 0.24]}
        color={variant ? "#647468" : "#886249"}
      />
      <S
        at={[0.041, -0.12, 0.041]}
        size={[0.235, 0.063, 0.004]}
        rotation={[0, 0, -0.14]}
        color={variant ? "#828877" : "#a67b60"}
      />
    </group>
  );
}

function Chair({
  at,
  angle = 0,
  seat = "#b9a88c",
}: {
  at: Vec;
  angle?: number;
  seat?: string;
}) {
  return (
    <group position={at} rotation={[0, angle, 0]}>
      {[-0.16, 0.16].flatMap((x) =>
        [-0.15, 0.15].map((z) => (
          <T
            key={`${x}-${z}`}
            at={[x, 0.205, z]}
            size={[0.022, 0.016, 0.41]}
            color={wood}
          />
        )),
      )}
      <S
        at={[0, 0.428, 0]}
        size={[0.43, 0.075, 0.42]}
        round={0.036}
        color={seat}
        surface="linen"
      />
      {[-0.17, 0.17].map((x) => (
        <S
          key={x}
          at={[x, 0.6, -0.173]}
          size={[0.036, 0.37, 0.036]}
          round={0.012}
          color={wood}
        />
      ))}
      <S
        at={[0, 0.748, -0.178]}
        size={[0.39, 0.17, 0.062]}
        round={0.028}
        color={seat}
        surface="linen"
      />
    </group>
  );
}

function Cabinet({
  x,
  width,
  darkFront = false,
}: {
  x: number;
  width: number;
  darkFront?: boolean;
}) {
  return (
    <group position={[x, 0, -1.68]}>
      <S
        at={[0, 0.46, 0]}
        size={[width, 0.77, 0.63]}
        color={darkFront ? "#4b5248" : "#9a7955"}
      />
      <S
        at={[0, 0.12, -0.04]}
        size={[width * 0.96, 0.15, 0.55]}
        color="#343832"
      />
      <S
        at={[0, 0.62, 0.321]}
        size={[width - 0.022, 0.2, 0.03]}
        color={darkFront ? "#666f62" : "#ac8961"}
        round={0.012}
      />
      <S
        at={[0, 0.33, 0.321]}
        size={[width - 0.022, 0.36, 0.03]}
        color={darkFront ? "#666f62" : "#aa855d"}
        round={0.012}
      />
      <T
        at={[0, 0.64, 0.352]}
        size={[0.01, 0.01, 0.16]}
        rotation={[0, 0, Math.PI / 2]}
        color={brass}
        metalness={0.7}
      />
      <T
        at={[0, 0.47, 0.352]}
        size={[0.01, 0.01, 0.16]}
        rotation={[0, 0, Math.PI / 2]}
        color={brass}
        metalness={0.7}
      />
    </group>
  );
}

function Faucet({ at, color = brass }: { at: Vec; color?: string }) {
  return (
    <group position={at}>
      <T
        at={[0, 0.127, 0]}
        size={[0.017, 0.024, 0.25]}
        color={color}
        metalness={0.75}
      />
      <T
        at={[0, 0.254, 0.049]}
        size={[0.016, 0.016, 0.11]}
        rotation={[Math.PI / 2, 0, 0]}
        color={color}
        metalness={0.75}
      />
      <T
        at={[0, 0.231, 0.106]}
        size={[0.018, 0.018, 0.047]}
        color={color}
        metalness={0.75}
      />
    </group>
  );
}

function Kitchen() {
  return (
    <>
      {[-1.62, -0.93, -0.24, 0.45, 1.14].map((x, index) => (
        <Cabinet key={x} x={x} width={0.69} darkFront={index < 3} />
      ))}
      <S
        at={[-0.24, 0.87, -1.68]}
        size={[3.51, 0.077, 0.7]}
        round={0.025}
        color="#e2d8c8"
      />
      <S
        at={[-1.19, 0.917, -1.67]}
        size={[0.68, 0.024, 0.49]}
        round={0.018}
        color="#272c2d"
        roughness={0.28}
      />
      {[-1.37, -1.05].flatMap((x) =>
        [-1.8, -1.53].map((z) => (
          <mesh
            key={`${x}-${z}`}
            position={[x, 0.932, z]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[0.103, 0.112, 32]} />
            <meshStandardMaterial color="#808987" roughness={0.5} />
          </mesh>
        )),
      )}
      <S
        at={[0.78, 0.916, -1.64]}
        size={[0.65, 0.024, 0.46]}
        round={0.04}
        color="#777e7a"
        metalness={0.7}
        roughness={0.3}
      />
      <S
        at={[0.78, 0.931, -1.63]}
        size={[0.56, 0.012, 0.365]}
        round={0.055}
        color="#4c5654"
        metalness={0.52}
      />
      <Faucet at={[0.78, 0.915, -1.95]} />
      <S
        at={[1.69, 0.93, -1.62]}
        size={[0.64, 1.86, 0.73]}
        round={0.045}
        color="#a5aaa4"
        metalness={0.44}
        roughness={0.32}
      />
      <S
        at={[1.69, 1.28, -1.239]}
        size={[0.59, 1.03, 0.07]}
        round={0.032}
        color="#acb1aa"
        metalness={0.45}
        roughness={0.34}
      />
      <S
        at={[1.69, 0.384, -1.239]}
        size={[0.59, 0.74, 0.07]}
        round={0.032}
        color="#a3a8a0"
        metalness={0.45}
        roughness={0.34}
      />
      <S
        at={[1.48, 1.27, -1.185]}
        size={[0.038, 0.4, 0.038]}
        round={0.017}
        color="#555d57"
        metalness={0.6}
      />
      <S
        at={[1.69, 0.66, -1.184]}
        size={[0.38, 0.026, 0.04]}
        round={0.012}
        color="#555d57"
        metalness={0.6}
      />
      <S
        at={[-1.36, 1.44, -1.98]}
        size={[1.02, 0.052, 0.25]}
        round={0.016}
        color={wood}
      />
      {[-1.72, -1.49, -1.29].map((x, index) => (
        <T
          key={x}
          at={[x, 1.56, -1.95]}
          size={[0.075, 0.069, 0.19 + index * 0.014]}
          color={index === 1 ? "#aa7955" : cream}
        />
      ))}
      <S
        at={[0.03, 0.71, 0.36]}
        size={[1.62, 0.065, 0.83]}
        round={0.045}
        color="#a27652"
      />
      {[-0.67, 0.72].flatMap((x) =>
        [-0.02, 0.73].map((z) => (
          <T
            key={`${x}-${z}`}
            at={[x, 0.35, z]}
            size={[0.039, 0.027, 0.695]}
            color={darkWood}
          />
        )),
      )}
      <Chair at={[-0.47, 0, 0.93]} angle={Math.PI} />
      <Chair at={[0.43, 0, 0.93]} angle={Math.PI + 0.18} />
      <Chair at={[-0.82, 0, 0.3]} angle={-Math.PI / 2} />
      <T at={[0.27, 0.761, 0.41]} size={[0.21, 0.15, 0.055]} color="#d6c7a8" />
      <Soft
        at={[0.22, 0.82, 0.4]}
        size={[0.066, 0.06, 0.071]}
        color="#b98b4d"
      />
      <Soft
        at={[0.33, 0.816, 0.39]}
        size={[0.068, 0.064, 0.068]}
        color="#89945d"
      />
      <Plant at={[-1.55, 0.91, -1.65]} scale={0.46} />
      <T
        at={[0.04, 2.04, 0.34]}
        size={[0.055, 0.25, 0.23]}
        color="#ba9365"
        metalness={0.18}
      />
      <T at={[0.04, 2.26, 0.34]} size={[0.009, 0.009, 0.3]} color="#6d5b49" />
    </>
  );
}

function Bath() {
  return (
    <>
      <S
        at={[0.95, 0.042, -1.11]}
        size={[1.5, 0.082, 1.56]}
        round={0.02}
        color="#c9c8bc"
      />
      <S
        at={[0.94, 0.091, -1.1]}
        size={[1.38, 0.026, 1.44]}
        round={0.024}
        color="#b7b9ac"
      />
      <T
        at={[0.98, 0.111, -1.37]}
        size={[0.047, 0.047, 0.011]}
        color="#6f7770"
        metalness={0.75}
      />
      <mesh position={[1.66, 0.99, -1.1]}>
        <boxGeometry args={[0.013, 1.85, 1.51]} />
        <meshPhysicalMaterial
          color="#d4e6dc"
          roughness={0.11}
          metalness={0.1}
          transparent
          opacity={0.25}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[1.36, 0.99, -0.348]}>
        <boxGeometry args={[0.61, 1.85, 0.013]} />
        <meshPhysicalMaterial
          color="#d4e6dc"
          roughness={0.11}
          metalness={0.1}
          transparent
          opacity={0.27}
          depthWrite={false}
        />
      </mesh>
      <S at={[1.66, 1.914, -1.1]} size={[0.024, 0.025, 1.51]} color={dark} />
      <S at={[1.36, 1.914, -0.348]} size={[0.61, 0.025, 0.025]} color={dark} />
      <S
        at={[1.04, 1.0, -0.338]}
        size={[0.023, 0.28, 0.023]}
        round={0.01}
        color={dark}
      />
      <T
        at={[0.85, 1.42, -1.94]}
        size={[0.017, 0.017, 1.08]}
        color={brass}
        metalness={0.68}
      />
      <T
        at={[0.85, 1.97, -1.79]}
        size={[0.017, 0.017, 0.3]}
        rotation={[Math.PI / 2, 0, 0]}
        color={brass}
        metalness={0.68}
      />
      <T
        at={[0.85, 1.953, -1.65]}
        size={[0.126, 0.126, 0.026]}
        color={brass}
        metalness={0.68}
      />
      <S
        at={[-1.18, 0.49, -1.67]}
        size={[1.06, 0.55, 0.58]}
        round={0.035}
        color="#8c7862"
      />
      <S
        at={[-1.18, 0.778, -1.67]}
        size={[1.14, 0.075, 0.66]}
        round={0.025}
        color="#dcd6c8"
      />
      <T
        at={[-1.17, 0.86, -1.58]}
        size={[0.259, 0.196, 0.142]}
        color={ceramic}
      />
      <T
        at={[-1.17, 0.933, -1.58]}
        size={[0.223, 0.2, 0.018]}
        color="#c5c9be"
      />
      <Faucet at={[-1.17, 0.81, -1.91]} />
      <T
        at={[-1.16, 1.48, -1.976]}
        size={[0.36, 0.36, 0.035]}
        rotation={[Math.PI / 2, 0, 0]}
        color={brass}
        metalness={0.51}
      />
      <T
        at={[-1.16, 1.48, -1.951]}
        size={[0.333, 0.333, 0.021]}
        rotation={[Math.PI / 2, 0, 0]}
        color="#b9c9c5"
        metalness={0.75}
      />
      <S
        at={[-1.37, 0.47, 0.625]}
        size={[0.49, 0.72, 0.26]}
        round={0.072}
        color={ceramic}
      />
      <Soft
        at={[-1.37, 0.255, 0.904]}
        size={[0.215, 0.245, 0.326]}
        color={ceramic}
      />
      <Soft
        at={[-1.37, 0.479, 0.927]}
        size={[0.236, 0.039, 0.342]}
        color="#deded4"
      />
      <S
        at={[0.46, 0.031, 0.77]}
        size={[0.97, 0.042, 0.63]}
        round={0.07}
        color="#bca894"
        surface="linen"
      />
      <T
        at={[-1.51, 1.28, 0.37]}
        size={[0.016, 0.016, 0.48]}
        rotation={[Math.PI / 2, 0, 0]}
        color={brass}
        metalness={0.64}
      />
      <S
        at={[-1.57, 1.08, 0.37]}
        size={[0.045, 0.37, 0.31]}
        round={0.02}
        color="#d1c0aa"
        surface="linen"
      />
      <Plant at={[1.45, 0, 1.32]} scale={0.58} />
    </>
  );
}

function Duvet() {
  const geometry = useMemo(() => {
    const plane = new PlaneGeometry(1.96, 2.03, 36, 36);
    plane.rotateX(-Math.PI / 2);
    const positions = plane.attributes.position!;
    for (let index = 0; index < positions.count; index++) {
      const x = positions.getX(index);
      const z = positions.getZ(index);
      const wave =
        Math.sin(x * 12 + z * 3) * 0.007 + Math.sin(z * 17 - x * 3) * 0.004;
      const overhang =
        Math.max(0, Math.abs(x) - 0.825) * 1.18 + Math.max(0, z - 0.87) * 0.89;
      positions.setY(index, wave + 0.023 - overhang);
    }
    plane.computeVertexNormals();
    return plane;
  }, []);
  return (
    <mesh
      geometry={geometry}
      position={[-0.33, 0.59, -0.09]}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial
        color="#e1d4be"
        side={DoubleSide}
        roughness={0.95}
      />
    </mesh>
  );
}

function ShadeLamp({ at }: { at: Vec }) {
  return (
    <group position={at}>
      <T
        at={[0, 0.025, 0]}
        size={[0.108, 0.115, 0.045]}
        color={brass}
        metalness={0.58}
      />
      <T
        at={[0, 0.23, 0]}
        size={[0.017, 0.021, 0.43]}
        color={brass}
        metalness={0.58}
      />
      <T at={[0, 0.42, 0]} size={[0.127, 0.224, 0.225]} color="#dfccaa" />
      <T at={[0, 0.299, 0]} size={[0.2, 0.2, 0.013]} color="#eadbbc" />
    </group>
  );
}

function Bedroom({ inside }: { inside: boolean }) {
  return (
    <>
      <S
        at={[-0.1, 0.023, -0.45]}
        size={[2.63, 0.035, 3.03]}
        round={0.07}
        color="#b49d82"
        surface="linen"
      />
      <S
        at={[-0.33, 0.25, -0.57]}
        size={[1.76, 0.37, 2.28]}
        round={0.07}
        color="#9f907b"
        surface="linen"
      />
      <S
        at={[-0.33, 0.75, -1.72]}
        size={[1.86, 1.08, 0.19]}
        round={0.105}
        color="#aa977f"
        surface="linen"
      />
      <S
        at={[-0.33, 0.49, -0.57]}
        size={[1.73, 0.25, 2.25]}
        round={0.1}
        color="#e0d2bd"
        surface="linen"
      />
      <Duvet />
      {[-0.76, 0.07].map((x, index) => (
        <S
          key={x}
          at={[x, 0.694, -1.41]}
          size={[0.7, 0.2, 0.455]}
          rotation={[0.13, 0, index ? 0.07 : -0.07]}
          round={0.1}
          color={linen}
          surface="linen"
        />
      ))}
      <S
        at={[-0.26, 0.642, 0.43]}
        size={[1.77, 0.047, 0.44]}
        round={0.022}
        color="#9b684f"
        surface="linen"
      />
      <S
        at={[-0.96, 0.644, 0.558]}
        size={[0.28, 0.05, 0.13]}
        round={0.018}
        color="#a37557"
        surface="linen"
      />
      {[-1.65, 1.03].map((x) => (
        <group key={x} position={[x, 0, -1.39]}>
          <S
            at={[0, 0.28, 0]}
            size={[0.54, 0.49, 0.5]}
            round={0.034}
            color="#98714d"
          />
          <S
            at={[0, 0.39, 0.261]}
            size={[0.499, 0.19, 0.025]}
            round={0.014}
            color="#ab845c"
          />
          <S
            at={[0, 0.19, 0.261]}
            size={[0.499, 0.175, 0.025]}
            round={0.014}
            color="#a67c52"
          />
          <S
            at={[0, 0.39, 0.281]}
            size={[0.17, 0.018, 0.03]}
            round={0.009}
            color={brass}
          />
        </group>
      ))}
      <ShadeLamp at={[1.05, 0.529, -1.45]} />
      <Books at={[-1.66, 0.525, -1.39]} />
      {inside && (
        <>
          <Print at={[-0.63, 1.59, -1.994]} />
          <Print at={[-0.05, 1.59, -1.994]} variant={1} />
        </>
      )}
      <S
        at={[-0.33, 0.375, 1.17]}
        size={[1.22, 0.16, 0.45]}
        round={0.065}
        color="#b2997a"
        surface="linen"
      />
      {[-0.84, 0.18].flatMap((x) =>
        [0.99, 1.35].map((z) => (
          <T
            key={`${x}-${z}`}
            at={[x, 0.149, z]}
            size={[0.028, 0.021, 0.3]}
            color={darkWood}
          />
        )),
      )}
      <Plant at={[1.59, 0, 1.39]} scale={0.9} />
    </>
  );
}

function Living({ inside }: { inside: boolean }) {
  return (
    <>
      <S
        at={[0, 0.025, 0.21]}
        size={[2.92, 0.037, 2.62]}
        round={0.08}
        color="#a79b83"
        surface="linen"
      />
      <S
        at={[0, 0.31, -1.14]}
        size={[2.52, 0.42, 0.96]}
        round={0.12}
        color="#aa957a"
        surface="linen"
      />
      <S
        at={[0, 0.59, -1.56]}
        size={[2.52, 0.57, 0.29]}
        round={0.12}
        color="#a79376"
        surface="linen"
      />
      {[-1.15, 1.15].map((x) => (
        <S
          key={x}
          at={[x, 0.54, -1.1]}
          size={[0.31, 0.43, 0.93]}
          round={0.12}
          color="#b39e82"
          surface="linen"
        />
      ))}
      {[-0.68, 0, 0.68].map((x) => (
        <group key={x}>
          <S
            at={[x, 0.543, -1.045]}
            size={[0.656, 0.18, 0.645]}
            round={0.085}
            color="#c1ad90"
            surface="linen"
          />
          <S
            at={[x, 0.787, -1.43]}
            size={[0.678, 0.44, 0.195]}
            rotation={[-0.12, 0, 0]}
            round={0.091}
            color="#bfaa8d"
            surface="linen"
          />
        </group>
      ))}
      <S
        at={[-0.83, 0.795, -1.18]}
        size={[0.37, 0.36, 0.136]}
        rotation={[-0.3, 0, -0.2]}
        round={0.065}
        color="#858b70"
        surface="linen"
      />
      <S
        at={[0.85, 0.81, -1.22]}
        size={[0.36, 0.36, 0.132]}
        rotation={[-0.3, 0, 0.25]}
        round={0.061}
        color="#a8765e"
        surface="linen"
      />
      <S
        at={[0.97, 0.615, -0.975]}
        size={[0.21, 0.038, 0.38]}
        round={0.018}
        color="#a8765e"
        surface="linen"
      />
      <T at={[0.04, 0.36, 0.25]} size={[0.58, 0.57, 0.069]} color="#a27750" />
      <T at={[0.04, 0.18, 0.25]} size={[0.23, 0.34, 0.35]} color="#77563c" />
      <Books at={[-0.16, 0.398, 0.26]} />
      <T at={[0.29, 0.42, 0.17]} size={[0.12, 0.087, 0.04]} color="#637363" />
      <Plant at={[1.53, 0.399, -1.38]} scale={0.55} />
      <T at={[1.53, 0.37, -1.38]} size={[0.24, 0.24, 0.055]} color={wood} />
      <T at={[1.53, 0.18, -1.38]} size={[0.058, 0.18, 0.36]} color={darkWood} />
      {inside && (
        <>
          <Print at={[-0.36, 1.48, -1.995]} />
          <Print at={[0.23, 1.48, -1.995]} variant={1} />
        </>
      )}
      <group position={[-1.54, 0, -1.5]} scale={[1, 2.5, 1]}>
        <ShadeLamp at={[0, 0, 0]} />
      </group>
      <Plant at={[1.65, 0, 1.22]} scale={1.08} />
      <Chair at={[-1.22, 0, 0.85]} angle={Math.PI * 0.75} seat="#879077" />
    </>
  );
}
export const furniture = {
  kitchen: Kitchen,
  bathroom: Bath,
  bedroom: Bedroom,
  living_room: Living,
};
