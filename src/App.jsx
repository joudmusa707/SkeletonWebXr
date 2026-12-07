import { Canvas } from "@react-three/fiber";
import { Environment, useGLTF, OrbitControls } from "@react-three/drei";
import { Suspense } from "react";
import { Skeleton } from "./components/Skeleton.jsx";
function App() {
  return (
    <div style={{ width: "100vw", height: "100vh" }}>
      <Canvas>
        <color attach="background" args={["#1a1a1a"]} />
        <ambientLight />
        <directionalLight position={[5, 10, 5]} />
        <Environment preset="sunset" />
        <OrbitControls makeDefault />
        <Suspense fallback={null}>
          <Skeleton />
        </Suspense>
      </Canvas>
    </div>
  );
}

export default App;
