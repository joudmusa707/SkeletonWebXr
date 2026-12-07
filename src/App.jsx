import { Canvas } from "@react-three/fiber";
import { Environment, OrbitControls } from "@react-three/drei";
import { Suspense } from "react";
import {
  XR,
  createXRStore,
  useXR,
  noEvents,
  PointerEvents,
} from "@react-three/xr";
import { Skeleton } from "./components/Skeleton.jsx";
import { VRRig } from "./components/VRRig.jsx";

// Created ONCE, outside the component.
const store = createXRStore();

function Scene() {
  // null on a normal screen, "immersive-vr" inside a headset.
  const inXR = useXR((s) => s.mode) != null;

  return (
    <>
      <color attach="background" args={["#1a1a1a"]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 8, 5]} intensity={1.2} />
      <Environment preset="sunset" />

      {/* Mouse orbiting only on a normal screen. */}
      <OrbitControls makeDefault enabled={!inXR} />

      {/* On screen: as before. In VR: small, chest height, 1.2 m ahead. */}
      <group
        position={inXR ? [0, 1.1, -1.2] : [0, 0, 0]}
        scale={inXR ? 0.3 : 1}
      >
        <VRRig inXR={inXR}>
          <Suspense fallback={null}>
            <Skeleton />
          </Suspense>
        </VRRig>
      </group>
    </>
  );
}

export default function App() {
  return (
    <div style={{ position: "relative", width: "100vw", height: "100vh" }}>
      <button
        onClick={() => store.enterVR()}
        style={{
          position: "absolute",
          top: 16,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 10,
          padding: "10px 16px",
          borderRadius: 8,
          border: "none",
          background: "#22d3ee",
          fontWeight: 600,
          cursor: "pointer",
        }}
      >
        Enter VR
      </button>

      {/* noEvents + PointerEvents: the XR event system, which the handle needs. */}
      <Canvas events={noEvents} camera={{ position: [0, 0, 8], fov: 50 }}>
        <PointerEvents />
        <XR store={store}>
          <Scene />
        </XR>
      </Canvas>
    </div>
  );
}
