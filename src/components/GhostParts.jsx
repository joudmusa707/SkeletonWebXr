// A see-through copy of each detached part, drawn at its home position.
export function GhostParts({ nodes, ids }) {
  return ids.map((id) => (
    <mesh
      key={`ghost-${id}`}
      geometry={nodes[id].geometry}
      raycast={() => null}
    >
      <meshBasicMaterial
        color="#00e5ff"
        transparent
        opacity={0.18}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={2}
        polygonOffsetUnits={2}
      />
    </mesh>
  ));
}
