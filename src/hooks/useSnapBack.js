import { useCallback, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { HOME } from "../skeletonConfig.js";

// Glides parts back to their home position.
// Use snapHome(mesh) to start a glide and cancelSnap(mesh) to stop one.
export function useSnapBack() {
  const snapping = useRef(new Set());

  useFrame((_, delta) => {
    for (const mesh of snapping.current) {
      mesh.position.lerp(HOME, 1 - Math.exp(-12 * delta));
      if (mesh.position.distanceTo(HOME) < 0.001) {
        mesh.position.copy(HOME);
        snapping.current.delete(mesh);
      }
    }
  });

  const snapHome = useCallback((mesh) => {
    snapping.current.add(mesh);
  }, []);

  const cancelSnap = useCallback((mesh) => {
    snapping.current.delete(mesh);
  }, []);

  return { snapHome, cancelSnap };
}
