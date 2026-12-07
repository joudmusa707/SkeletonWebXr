import { useState } from "react";
import { Handle } from "@react-three/handle";

// Purple knob: drag around the skeleton to spin it like a turntable.
export function RotateKnob({ targetRef }) {
  const [hovered, setHovered] = useState(false);

  return (
    <Handle
      targetRef={targetRef}
      translate={false}
      scale={false}
      rotate={{ x: false, z: false }}
    >
      <mesh
        position={[-1.9, -2.56, 0]}
        scale={hovered ? 1.5 : 1}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
      >
        <sphereGeometry args={[0.25, 32, 32]} />
        <meshStandardMaterial
          color={hovered ? "#e4dcff" : "#a78bfa"}
          emissive="#a78bfa"
          emissiveIntensity={hovered ? 2.5 : 0.2}
          toneMapped={false}
        />
      </mesh>
    </Handle>
  );
}
