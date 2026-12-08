import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";
import { PART_IDS, HOME } from "../skeletonConfig.js";
import { useMultiplayerStore } from "../store/useMultiplayerStore.js";

const _target = new Vector3();
const SMOOTHING = 14; // higher = follows faster

// Glides every bone toward where the other players say it is.
export function useRemoteParts({ meshesRef, draggingId }) {
  const draggingRef = useRef(draggingId);
  useEffect(() => {
    draggingRef.current = draggingId;
  }, [draggingId]);

  useFrame((_, delta) => {
    // getState() reads the store without causing a React re-render
    const { parts } = useMultiplayerStore.getState();
    const k = 1 - Math.exp(-SMOOTHING * delta);

    for (const id of PART_IDS) {
      const mesh = meshesRef.current[id];
      const part = parts[id];
      // Never touch a bone I am holding myself
      if (!mesh || !part || id === draggingRef.current) continue;

      if (part.position)
        _target.fromArray(part.position); // someone placed it here
      else if (!part.detached)
        _target.copy(HOME); // it is attached: home
      else continue; // I left it out myself: leave it alone

      mesh.position.lerp(_target, k);
    }
  });
}
