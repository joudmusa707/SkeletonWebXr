import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { sendPartMove } from "../network/socketClient.js";

const SEND_INTERVAL_MS = 50; // about 20 times per second

// While I drag a bone, tell the others where it is, at a steady rate.
export function useSendDrag({ meshesRef, draggingId }) {
  const draggingRef = useRef(draggingId);
  const lastSent = useRef(0);
  useEffect(() => {
    draggingRef.current = draggingId;
  }, [draggingId]);

  useFrame(() => {
    const id = draggingRef.current;
    if (!id) return; // not dragging anything

    const now = performance.now();
    if (now - lastSent.current < SEND_INTERVAL_MS) return; // too soon

    const mesh = meshesRef.current[id];
    if (!mesh) return;
    lastSent.current = now;
    sendPartMove(id, mesh.position.toArray()); // local position, never world
  });
}
