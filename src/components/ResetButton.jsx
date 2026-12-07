import { useState } from "react";

// A small green button on the front of the disc. Click it to reset the skeleton.
export function ResetButton({ onReset }) {
  const [hovered, setHovered] = useState(false);

  return (
    <mesh
      position={[0, -2.56, 1.9]}
      scale={hovered ? 1.5 : 1}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onClick={onReset}
    >
      <sphereGeometry args={[0.25, 32, 32]} />
      <meshStandardMaterial
        color={hovered ? "#d6ffe5" : "#4ade80"}
        emissive="#4ade80"
        emissiveIntensity={hovered ? 2.5 : 0.2}
        toneMapped={false}
      />
    </mesh>
  );
}
