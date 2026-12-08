import { io } from "socket.io-client";
import { useMultiplayerStore } from "../store/useMultiplayerStore.js";

// Empty in development: connect to the same address as the page (the Vite proxy
// forwards it to the server). Set VITE_SOCKET_URL only if the server is hosted elsewhere.
const SERVER_URL = import.meta.env.VITE_SOCKET_URL || "";

let socket = null; // the one and only connection

export function getSocket() {
  return socket;
}

export function connectMultiplayer(roomId = "demo") {
  // Already connected (or connecting)? Reuse it. This stops a double
  // connection when React runs effects twice in development.
  if (socket) return socket;

  const options = { transports: ["websocket"] };
  socket = SERVER_URL ? io(SERVER_URL, options) : io(options);

  const store = useMultiplayerStore.getState();

  socket.on("connect", () => {
    store.setConnection(true, socket.id);
    socket.emit("join-room", roomId);
  });

  socket.on("disconnect", () => {
    store.setConnection(false, null);
    store.clearRemotePlayers();
  });
  socket.on("claim-rejected", ({ partId }) => {
    if (partId) store.rejectClaim(partId);
  });

  // ---- messages we will use in later tasks (the server doesn't send them yet) ----

  socket.on("player-state", ({ id, position, quaternion, color }) => {
    if (!id || id === socket.id) return;
    store.upsertRemotePlayer(id, { position, quaternion, color });
  });

  socket.on("player-left", ({ id }) => {
    if (!id) return;
    store.removeRemotePlayer(id);
  });

  socket.on("part-state", ({ partId, ...data }) => {
    if (!partId) return;
    store.updatePart(partId, data);
  });

  return socket;
}
export function sendPartClaim(partId) {
  socket?.emit("part-claim", { partId });
}

// volatile = if the connection is busy, drop this one. The next move replaces it anyway.
export function sendPartMove(partId, position) {
  socket?.volatile.emit("part-move", { partId, position });
}

export function sendPartRelease(partId, snapped, position) {
  socket?.emit("part-release", { partId, snapped, position });
}
export function sendPartsReset() {
  socket?.emit("parts-reset");
}
