import { useEffect, useMemo, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import {
  Environment,
  Html,
  Lightformer,
  OrbitControls,
  OrthographicCamera,
  PerspectiveCamera,
} from "@react-three/drei";
import { DoubleSide, PlaneGeometry } from "three";
import type { RoomView } from "../../app/Dashboard";
import type { RoomKey, Status } from "../chores/model";
import {
  InteriorMaterials,
  Solid,
  Finish,
  type Vec,
} from "./InteriorMaterials";
import { furniture } from "./Furnishings";

type Props = {
  rooms: RoomView[];
  selected?: string;
  choose: (id: string) => void;
  unavailable: () => void;
};

const step = 2.14;
const centers: Record<RoomKey, [number, number]> = {
  kitchen: [-step, -step],
  bathroom: [step, -step],
  bedroom: [-step, step],
  living_room: [step, step],
};
const accents: Record<Status, string> = {
  overdue: "#ad513d",
  today: "#aa741f",
  clear: "#667b59",
};
const plaster = "#ded3bf";
const trim = "#e5ddd0";
const frame = "#8a7359";

function Window({
  width = 2.15,
  bottom = 0.97,
  height = 1.29,
}: {
  width?: number;
  bottom?: number;
  height?: number;
}) {
  const y = bottom + height / 2;
  return (
    <>
      <Solid
        at={[0, y, -0.113]}
        size={[width, height, 0.028]}
        color="#bbc8c2"
        roughness={0.25}
        cast={false}
      />
      <mesh position={[0, y, -0.087]}>
        <planeGeometry args={[width - 0.084, height - 0.084]} />
        <meshBasicMaterial color="#d6ded6" toneMapped={false} />
      </mesh>
      <mesh position={[0, bottom + 0.2, -0.085]}>
        <planeGeometry args={[width - 0.084, 0.38]} />
        <meshBasicMaterial color="#b5c2a8" toneMapped={false} />
      </mesh>
      {[-0.81, -0.53, -0.18, 0.18, 0.47, 0.75].map((x, index) => (
        <mesh
          key={x}
          position={[x, bottom + 0.29 + (index % 3) * 0.069, -0.083]}
          scale={[0.15 + (index % 2) * 0.075, 0.13 + (index % 3) * 0.062, 1]}
        >
          <circleGeometry args={[1, 24]} />
          <meshBasicMaterial
            color={index % 2 ? "#93aa91" : "#a3b49a"}
            toneMapped={false}
          />
        </mesh>
      ))}
      {[bottom, bottom + height].map((level) => (
        <Solid
          key={level}
          at={[0, level, 0]}
          size={[width + 0.03, 0.055, 0.17]}
          color={frame}
        />
      ))}
      {[-width / 2, 0, width / 2].map((x) => (
        <Solid
          key={x}
          at={[x, y, 0]}
          size={[0.048, height, 0.15]}
          color={frame}
        />
      ))}
      <Solid
        at={[0, bottom + 0.58, 0]}
        size={[width, 0.04, 0.14]}
        color={frame}
      />
      <Solid
        at={[0, bottom - 0.042, 0.045]}
        size={[width + 0.17, 0.042, 0.3]}
        round={0.012}
        color={trim}
      />
    </>
  );
}

function Drapes() {
  const cloth = useMemo(() => {
    const width = 0.51;
    const height = 2.14;
    const geometry = new PlaneGeometry(width, height, 32, 10);
    const positions = geometry.attributes.position!;
    for (let index = 0; index < positions.count; index++) {
      const x = positions.getX(index);
      const y = positions.getY(index);
      const t = (y + height / 2) / height;
      positions.setX(index, x * (1.14 - 0.29 * t));
      positions.setZ(index, 0.056 * Math.cos(x * 61) * (1 - t * 0.3));
    }
    geometry.computeVertexNormals();
    return geometry;
  }, []);
  return (
    <>
      <Solid
        at={[0, 2.4, 0.22]}
        size={[2.85, 0.035, 0.041]}
        color={frame}
        round={0.012}
      />
      {[-1.04, 1.04].map((x) => (
        <mesh
          key={x}
          geometry={cloth}
          position={[x, 1.3, 0.24]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            color="#ded5c2"
            roughness={0.94}
            side={DoubleSide}
          />
        </mesh>
      ))}
    </>
  );
}

function Wall({
  type,
  drapes,
  at,
  rotation = [0, 0, 0],
}: {
  type: "window" | "bath" | "solid";
  drapes?: boolean;
  at: Vec;
  rotation?: Vec;
}) {
  return (
    <group position={at} rotation={rotation}>
      {type === "window" ? (
        <>
          <Solid at={[0, 0.485, 0]} size={[4.27, 0.97, 0.16]} color={plaster} />
          <Solid at={[0, 2.4, 0]} size={[4.27, 0.28, 0.16]} color={plaster} />
          {[-1.613, 1.613].map((x) => (
            <Solid
              key={x}
              at={[x, 1.62, 0]}
              size={[1.075, 1.3, 0.16]}
              color={plaster}
            />
          ))}
          <Window />
          {drapes && <Drapes />}
        </>
      ) : (
        <Solid
          at={[0, 1.27, 0]}
          size={[4.27, 2.54, 0.16]}
          color={type === "bath" ? "#c8c7b7" : plaster}
        />
      )}
      {type === "bath" && (
        <mesh position={[0, 0.91, 0.083]} receiveShadow>
          <planeGeometry args={[4.26, 1.82]} />
          <Finish color="#cfcaaf" surface="stone" />
        </mesh>
      )}
      <Solid at={[0, 0.064, 0.093]} size={[4.27, 0.128, 0.031]} color={trim} />
    </group>
  );
}

function ModelRoom({
  room,
  selected,
  inside,
  choose,
}: {
  room: RoomView;
  selected: boolean;
  inside: boolean;
  choose: () => void;
}) {
  const key = room.template_key;
  const [x, z] = centers[key];
  const Furniture = furniture[key];
  const wet = key === "bathroom";
  return (
    <group
      position={[x, 0, z]}
      onClick={
        inside
          ? undefined
          : (event) => {
              if (event.delta > 4) return;
              event.stopPropagation();
              choose();
            }
      }
    >
      <Solid
        at={[0, -0.115, 0]}
        size={[4.23, 0.225, 4.23]}
        color="#9b8a72"
        cast={false}
      />
      <mesh
        position={[0, 0.002, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[4.23, 4.23]} />
        <Finish
          color={wet ? "#e0dbc7" : "#dbc6a8"}
          surface={wet ? "stone" : "oak"}
        />
      </mesh>
      {!inside && (
        <>
          <Solid
            at={[0, -0.092, 2.113]}
            size={[4.23, selected ? 0.047 : 0.019, 0.022]}
            color={accents[room.status]}
            cast={false}
          />
          <Solid
            at={[2.116, -0.092, 0]}
            size={[0.024, selected ? 0.047 : 0.019, 4.23]}
            color={accents[room.status]}
            cast={false}
          />
        </>
      )}
      {inside || z < 0 ? (
        <Wall
          type={wet ? "bath" : key === "kitchen" ? "window" : "solid"}
          at={[0, 0, -2.11]}
        />
      ) : (
        <Solid
          at={[0, 0.16, -2.11]}
          size={[4.25, 0.32, 0.16]}
          color={plaster}
        />
      )}
      {inside && (
        <Wall
          type={wet ? "bath" : "window"}
          drapes={key === "bedroom" || key === "living_room"}
          at={[-2.11, 0, 0]}
          rotation={[0, Math.PI / 2, 0]}
        />
      )}
      {!inside && x < 0 && (
        <Solid
          at={[-2.11, 0.27, 0]}
          size={[0.15, 0.54, 4.24]}
          color={plaster}
        />
      )}
      <Furniture inside={inside} />
      {!inside && (
        <Html
          position={[0.5, 0.41, 1.18]}
          center
          zIndexRange={[3, 1]}
          style={{ pointerEvents: "none" }}
        >
          <button
            type="button"
            aria-label={`Select ${room.display_name} in 3D`}
            aria-pressed={selected}
            onClick={(event) => {
              event.stopPropagation();
              choose();
            }}
            className={`model-label ${room.status}${selected ? " active" : ""}`}
          >
            <i />
            {room.display_name}
          </button>
        </Html>
      )}
    </group>
  );
}

function CameraRig({ room }: { room?: RoomView }) {
  const size = useThree((state) => state.size);
  if (room) {
    const [x, z] = centers[room.template_key];
    return (
      <>
        <PerspectiveCamera
          key={room.id}
          makeDefault
          position={[x + 1.23, 1.52, z + 1.91]}
          fov={size.width < 480 ? 69 : 62}
          near={0.06}
          far={70}
        />
        <OrbitControls
          key={room.id}
          enableDamping={false}
          enablePan={false}
          target={[x - 0.22, 1.13, z - 0.68]}
          minDistance={1.31}
          maxDistance={3.5}
          minPolarAngle={1.03}
          maxPolarAngle={1.65}
          minAzimuthAngle={-0.46}
          maxAzimuthAngle={0.95}
        />
      </>
    );
  }
  const zoom = Math.min(size.width / 13.75, size.height / 11.2);
  return (
    <>
      <OrthographicCamera
        makeDefault
        position={[9.5, 12.8, 15]}
        zoom={zoom}
        near={0.1}
        far={120}
      />
      <OrbitControls
        enableDamping={false}
        enablePan={false}
        minZoom={zoom * 0.76}
        maxZoom={zoom * 1.6}
        minPolarAngle={0.32}
        maxPolarAngle={1.07}
        minAzimuthAngle={0.09}
        maxAzimuthAngle={1.24}
        target={[0, 0.43, 0]}
      />
    </>
  );
}

function TrackContext({ unavailable }: { unavailable: () => void }) {
  const canvas = useThree((state) => state.gl.domElement);
  useEffect(() => {
    const lost = () => unavailable();
    canvas.addEventListener("webglcontextlost", lost);
    return () => canvas.removeEventListener("webglcontextlost", lost);
  }, [canvas, unavailable]);
  return null;
}

export default function HouseScene({
  rooms,
  selected,
  choose,
  unavailable,
}: Props) {
  const [inside, setInside] = useState(false);
  const room = rooms.find((entry) => entry.id === selected);
  const active = inside ? room : undefined;

  return (
    <div
      className="canvas-shell"
      aria-label="Interactive 3D house. Room buttons are available below."
    >
      <Canvas
        dpr={[1, 1.5]}
        shadows
        frameloop="demand"
        fallback={<p>Use the room list to select a room.</p>}
      >
        {active && <color attach="background" args={["#dfd9cd"]} />}
        <CameraRig room={active} />
        <TrackContext unavailable={unavailable} />
        <Environment resolution={96} frames={1}>
          <Lightformer
            position={[-3, 6, 4]}
            rotation={[-0.83, 0, 0.14]}
            scale={[7, 5, 1]}
            intensity={1.65}
            color="#fff1de"
          />
          <Lightformer
            position={[5, 3, -6]}
            rotation={[0.2, Math.PI * 0.76, 0]}
            scale={[4, 6, 1]}
            intensity={0.72}
            color="#dce6ef"
          />
          <Lightformer
            position={[0, -3, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[8, 8, 1]}
            intensity={0.2}
            color="#c9b49a"
          />
        </Environment>
        <hemisphereLight
          intensity={0.79}
          color="#fff8ec"
          groundColor="#aba18f"
        />
        <directionalLight
          position={[-3.4, 9.1, 6.2]}
          intensity={1.75}
          color="#fff0dd"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-7}
          shadow-camera-right={7}
          shadow-camera-top={7}
          shadow-camera-bottom={-7}
          shadow-normalBias={0.018}
          shadow-bias={-0.00008}
          shadow-radius={4}
        />
        <InteriorMaterials>
          {!active && (
            <>
              <Solid
                at={[0, -0.32, 0]}
                size={[8.66, 0.21, 8.66]}
                round={0.047}
                color="#82715d"
              />
              <mesh
                position={[0, -0.442, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
                receiveShadow
              >
                <planeGeometry args={[75, 75]} />
                <shadowMaterial transparent opacity={0.19} />
              </mesh>
            </>
          )}
          {(active ? [active] : rooms).map((entry) => (
            <ModelRoom
              key={entry.id}
              room={entry}
              selected={entry.id === selected}
              inside={Boolean(active)}
              choose={() => choose(entry.id)}
            />
          ))}
        </InteriorMaterials>
      </Canvas>
      <div className="scene-controls">
        <span className="model-hint">
          {active
            ? `${active.display_name} · Drag to look around`
            : "Drag to orbit · Scroll to zoom"}
        </span>
        {room && (
          <button
            type="button"
            className="scene-action"
            onClick={() => setInside(!inside)}
          >
            {active
              ? "Back to floor plan"
              : `Enter ${room.display_name.toLowerCase()}`}
          </button>
        )}
      </div>
    </div>
  );
}
