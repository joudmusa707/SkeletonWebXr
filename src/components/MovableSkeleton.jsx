import { useThree } from "@react-three/fiber";
import { Handle, HandleTarget } from "@react-three/handle";
import { Skeleton } from "./Skeleton.jsx";

const SCALE = 2.5;

export function MovableSkeleton() {
  const get = useThree((s) => s.get);

  function lockOrbit() {
    const controls = get().controls;
    if (!controls) return;
    controls.enabled = false;

    const unlock = () => {
      controls.enabled = true;
      window.removeEventListener("pointerup", unlock);
      window.removeEventListener("pointercancel", unlock);
    };
    window.addEventListener("pointerup", unlock);
    window.addEventListener("pointercancel", unlock);
  }
  return (
    // This group's origin is at the feet, so the disc sits exactly under them.
    <group position={[0, -SCALE, 0]}>
      <HandleTarget>
        {/* Moves up by SCALE so the skeleton looks exactly where it did before. */}
        <Skeleton scale={SCALE} position={[0, SCALE, 0]} />

        {/* The grab disc: a flat cylinder whose top face is at foot level. */}
        <Handle targetRef="from-context" rotate={false} scale={false}>
          <mesh position={[0, -0.05, 0]} onPointerDown={lockOrbit}>
            <cylinderGeometry args={[1.1, 1.1, 0.1, 48]} />
            <meshStandardMaterial color="#22d3ee" transparent opacity={0.6} />
          </mesh>
        </Handle>
      </HandleTarget>
    </group>
  );
}
