import { useState } from "react";
import { Handle } from "@react-three/handle";

// Orange knob: drag outward to grow the skeleton, inward to shrink it.
export function ScaleKnob({ targetRef }) {
  const [hovered, setHovered] = useState(false);

  return (
    <Handle
      targetRef={targetRef}
      translate="as-scale"
      scale={{ uniform: true }}
      rotate={false}
    >
      <mesh
        position={[1.9, -2.56, 0]}
        scale={hovered ? 1.5 : 1}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
      >
        <sphereGeometry args={[0.25, 32, 32]} />
        <meshStandardMaterial
          color={hovered ? "#ffd8b0" : "#fb923c"}
          emissive="#fb923c"
          emissiveIntensity={hovered ? 2.5 : 0.2}
          toneMapped={false}
        />
      </mesh>
    </Handle>
  );
}
