import { useState } from "react";
import { Handle } from "@react-three/handle";

// The disc under the feet. Grab it to move the whole skeleton.
export function GrabDisc({ targetRef }) {
  const [hovered, setHovered] = useState(false);

  return (
    <Handle targetRef={targetRef} rotate={false} scale={false}>
      <mesh
        position={[0, -2.56, 0]}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
      >
        <cylinderGeometry args={[1.5, 1.5, 0.12, 48]} />
        <meshStandardMaterial
          color="#22d3ee"
          emissive="#22d3ee"
          emissiveIntensity={hovered ? 1.5 : 0}
          transparent
          opacity={hovered ? 0.9 : 0.6}
        />
      </mesh>
    </Handle>
  );
}
