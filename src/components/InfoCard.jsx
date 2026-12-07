import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { PART_INFO } from "./partInfo.js";

const _head = new THREE.Vector3(); // reused every frame
const PX_W = 1024; // canvas size in pixels
const PX_H = 720;
export const CARD_W = 0.9; // card size in the 3D scene (the skeleton is 2.0 tall)
export const CARD_H = CARD_W * (PX_H / PX_W);
export const GAP = 0.08;
// How far the camera shifts sideways so the part AND its card are centred together.
export const CARD_FOCUS_SHIFT = (GAP + CARD_W) / 2;

// Split text into lines that fit inside maxWidth pixels.
function wrapLines(ctx, text, maxWidth) {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawCard(info) {
  const canvas = document.createElement("canvas");
  canvas.width = PX_W;
  canvas.height = PX_H;
  const ctx = canvas.getContext("2d");
  const pad = 48;
  const maxWidth = PX_W - pad * 2;

  // Background
  ctx.fillStyle = "rgba(18, 22, 32, 0.94)";
  ctx.beginPath();
  ctx.roundRect(0, 0, PX_W, PX_H, 40);
  ctx.fill();

  ctx.textBaseline = "top";

  // English title (left)
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 60px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(info.title, pad, pad);

  // Arabic subtitle (right, written right-to-left)
  ctx.fillStyle = "#fff200";
  ctx.font = "bold 48px Arial, sans-serif";
  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.fillText(info.subtitle, PX_W - pad, pad + 74);
  ctx.direction = "ltr";
  ctx.textAlign = "left";

  // Accent bar
  ctx.fillStyle = "#fff200";
  ctx.fillRect(pad, 186, 120, 5);

  // Description
  let y = 215;
  ctx.fillStyle = "#d6dbe6";
  ctx.font = "32px Arial, sans-serif";
  for (const line of wrapLines(ctx, info.description, maxWidth)) {
    ctx.fillText(line, pad, y);
    y += 44;
  }
  y += 14;

  // Facts
  for (const fact of info.facts) {
    ctx.fillStyle = "#fff200";
    ctx.fillText("•", pad, y);
    ctx.fillStyle = "#ffffff";
    for (const line of wrapLines(ctx, fact, maxWidth - 36)) {
      ctx.fillText(line, pad + 36, y);
      y += 42;
    }
    y += 6;
  }
  return canvas;
}

export function InfoCard({ id, geometry, meshesRef }) {
  const info = PART_INFO[id];
  const groupRef = useRef(null);

  const texture = useMemo(() => {
    const t = new THREE.CanvasTexture(drawCard(info));
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [info]);

  useEffect(() => {
    return () => texture.dispose();
  }, [texture]);

  // Where the card sits relative to the part: to its right,
  // by half the part's width plus a gap plus half the card's width.
  const offset = useMemo(() => {
    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    return new THREE.Vector3(
      center.x + size.x / 2 + GAP + CARD_W / 2,
      center.y,
      center.z,
    );
  }, [geometry]);

  // Every frame: follow the part, then turn to face the player.
  useFrame((state) => {
    const mesh = meshesRef.current[id];
    const group = groupRef.current;
    if (!mesh || !group) return;
    group.position.copy(mesh.position).add(offset);

    // In VR face the headset, on a normal screen face the camera.
    const head = state.gl.xr.isPresenting
      ? state.gl.xr.getCamera()
      : state.camera;
    head.getWorldPosition(_head);
    group.lookAt(_head);
  });

  return (
    <group ref={groupRef}>
      <mesh raycast={() => null} renderOrder={10}>
        <planeGeometry args={[CARD_W, CARD_H]} />
        <meshBasicMaterial
          map={texture}
          transparent
          toneMapped={false}
          depthTest={false}
        />
      </mesh>
    </group>
  );
}
