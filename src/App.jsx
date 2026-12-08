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
import { useEffect } from "react";
import { connectMultiplayer } from "./network/socketClient.js";
import { useMultiplayerStore } from "./store/useMultiplayerStore.js";
// Created ONCE, outside the component.
const store = createXRStore();

function Scene() {
  // null on a normal screen, "immersive-vr" inside a headset.
  const mode = useXR((s) => s.mode);
  const inXR = mode != null;
  const isAR = mode === "immersive-ar";
  return (
    <>
      {!isAR && <color attach="background" args={["#1a1a1a"]} />}{" "}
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
function ConnectionBadge() {
  const connected = useMultiplayerStore((s) => s.connected);
  return (
    <div
      style={{
        position: "absolute",
        top: 12,
        left: 12,
        zIndex: 10,
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "6px 12px",
        borderRadius: 999,
        background: "rgba(20, 28, 36, 0.65)",
        color: "#e8fbff",
        fontFamily: "system-ui, sans-serif",
        fontSize: 13,
      }}
    >
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: connected ? "#34d399" : "#f87171",
        }}
      />
      {connected ? "Connected" : "Offline"}
    </div>
  );
}

export default function App() {
  useEffect(() => {
    connectMultiplayer("demo");
  }, []);

  return (
    <div style={{ position: "relative", width: "100vw", height: "100vh" }}>
      <div
        style={{
          position: "absolute",
          zIndex: 10,
          left: "50%",
          bottom: 20,
          transform: "translateX(-50%)",
          display: "flex",
          gap: 10,
        }}
      >
        <button
          onClick={() => store.enterVR()}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "translateY(-2px)";
            e.currentTarget.style.boxShadow =
              "0 6px 20px rgba(34, 211, 238, 0.35)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "translateY(0)";
            e.currentTarget.style.boxShadow = "none";
          }}
          style={{
            padding: "8px 16px",
            fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
            fontSize: 13,
            fontWeight: 600,
            whiteSpace: "nowrap",
            color: "#e8fbff",
            background: "rgba(20, 28, 36, 0.65)",
            border: "1.5px solid #22d3ee",
            borderRadius: 999,
            cursor: "pointer",
            backdropFilter: "blur(8px)",
            transition: "transform 0.15s ease, box-shadow 0.15s ease",
          }}
        >
          Enter VR
        </button>

        <button
          onClick={() => store.enterAR()}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "translateY(-2px)";
            e.currentTarget.style.boxShadow =
              "0 6px 20px rgba(34, 211, 238, 0.45)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "translateY(0)";
            e.currentTarget.style.boxShadow = "none";
          }}
          style={{
            padding: "8px 16px",
            fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
            fontSize: 13,
            fontWeight: 600,
            whiteSpace: "nowrap",
            color: "#04222a",
            background: "#22d3ee",
            border: "1.5px solid #22d3ee",
            borderRadius: 999,
            cursor: "pointer",
            transition: "transform 0.15s ease, box-shadow 0.15s ease",
          }}
        >
          Enter AR
        </button>
      </div>
      {/* noEvents + PointerEvents: the XR event system, which the handle needs. */}
      <Canvas
        events={noEvents}
        camera={{ position: [0, 0, 8], fov: 50 }}
        gl={{ alpha: true }}
        style={{ background: "transparent" }}
      >
        <PointerEvents />
        <XR store={store}>
          <Scene />
        </XR>
      </Canvas>
      <ConnectionBadge />
    </div>
  );
}
