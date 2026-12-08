import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createServer } from "http";
import { Server } from "socket.io";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, "..", "dist"); // the built React app

const PORT = Number(process.env.PORT) || 3001;
const MIN_INTERVAL_MS = 20; // one socket may send the same message for the same bone at most every 20 ms

// The nine bones, named exactly as in the client's skeletonConfig.js
const PART_IDS = new Set([
  "skull_head",
  "ribcage_spine",
  "pelvis",
  "left_arm",
  "left_hand",
  "right_arm",
  "right_hand",
  "left_leg",
  "right_leg",
]);

const HOME_POSITION = [0, 0, 0]; // a bone's home, in the skeleton group's local space

const app = express();
app.get("/health", (_req, res) =>
  res.json({ ok: true, name: "skeleton-server" }),
);

// In production, serve the built React app from this same server, so the app and
// the live connection share ONE https address (no CORS, no separate hosting).
const indexFile = path.join(distDir, "index.html");
if (fs.existsSync(indexFile)) {
  app.use(express.static(distDir));
  app.use((req, res, next) => {
    // Only page requests get index.html, never /health or the socket connection
    if (req.method !== "GET") return next();
    if (req.path === "/health" || req.path.startsWith("/socket.io"))
      return next();
    res.sendFile(indexFile);
  });
} else {
  console.log(
    "No ../dist folder found: serving the API only (run npm run build first).",
  );
}

const httpServer = createServer(app);
const io = new Server(httpServer);

// roomId -> Map( partId -> { ownerId, detached, position } )
const roomParts = new Map();

function getParts(roomId) {
  let parts = roomParts.get(roomId);
  if (!parts) {
    parts = new Map();
    roomParts.set(roomId, parts);
  }
  return parts;
}

// ---- validation helpers: never trust what a browser sends ----
function isValidRoomId(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,32}$/.test(value);
}
function isValidPartId(value) {
  return typeof value === "string" && PART_IDS.has(value);
}
function isValidPosition(value) {
  return (
    Array.isArray(value) &&
    value.length === 3 &&
    value.every((n) => Number.isFinite(n) && Math.abs(n) < 1000)
  );
}

// True if this socket sent this message for this bone too recently (spam)
function tooFast(socket, event, partId) {
  const key = `${event}:${partId}`;
  const now = Date.now();
  const last = socket.data.lastSeen;
  if (now - (last[key] ?? 0) < MIN_INTERVAL_MS) return true;
  last[key] = now;
  return false;
}

// A bug or a bad message in one handler must never crash the whole server
function safe(handler) {
  return (...args) => {
    try {
      handler(...args);
    } catch (err) {
      console.error("handler error:", err);
    }
  };
}

// Send every bone this socket was holding back home, and tell the room
function freeOwnedParts(roomId, socketId) {
  const parts = roomParts.get(roomId);
  if (!parts) return;
  for (const [partId, state] of parts) {
    if (state.ownerId !== socketId) continue;
    const freed = { ownerId: null, detached: false, position: null };
    parts.set(partId, freed);
    io.to(roomId).emit("part-state", { partId, ...freed });
  }
}

io.on("connection", (socket) => {
  console.log("connected:", socket.id);
  socket.data.lastSeen = {};

  socket.on(
    "join-room",
    safe((roomId) => {
      if (!isValidRoomId(roomId)) return;

      const oldRoom = socket.data.roomId;
      if (oldRoom && oldRoom !== roomId) {
        socket.leave(oldRoom);
        freeOwnedParts(oldRoom, socket.id);
        io.to(oldRoom).emit("player-left", { id: socket.id });
        if (!io.sockets.adapter.rooms.get(oldRoom)) roomParts.delete(oldRoom);
      }

      socket.join(roomId);
      socket.data.roomId = roomId;
      console.log(`${socket.id} joined room "${roomId}"`);

      socket.emit("joined", { id: socket.id, roomId });
      socket.to(roomId).emit("player-joined", { id: socket.id });

      // Tell the newcomer where every known bone is right now
      for (const [partId, state] of getParts(roomId)) {
        socket.emit("part-state", { partId, ...state });
      }
    }),
  );

  // Someone tries to grab a bone
  socket.on(
    "part-claim",
    safe((msg) => {
      const roomId = socket.data.roomId;
      if (!roomId || !isValidPartId(msg?.partId)) return;
      if (tooFast(socket, "part-claim", msg.partId)) return;

      const parts = getParts(roomId);
      const prev = parts.get(msg.partId);

      // Someone else already holds it: refuse, and send the real state back
      if (prev?.ownerId && prev.ownerId !== socket.id) {
        socket.emit("part-state", { partId: msg.partId, ...prev });
        socket.emit("claim-rejected", { partId: msg.partId });
        return;
      }

      const state = {
        ownerId: socket.id, // the server decides the owner, never the client
        detached: true,
        position: prev?.position ?? HOME_POSITION,
      };
      parts.set(msg.partId, state);
      socket.to(roomId).emit("part-state", { partId: msg.partId, ...state });
    }),
  );

  // The holder moves the bone (about 20 times per second)
  socket.on(
    "part-move",
    safe((msg) => {
      const roomId = socket.data.roomId;
      if (!roomId || !isValidPartId(msg?.partId)) return;
      if (!isValidPosition(msg.position)) return;
      if (tooFast(socket, "part-move", msg.partId)) return;

      const parts = getParts(roomId);
      // Only the current holder may move it
      if (parts.get(msg.partId)?.ownerId !== socket.id) return;

      const state = {
        ownerId: socket.id,
        detached: true,
        position: msg.position,
      };
      parts.set(msg.partId, state);
      socket.to(roomId).emit("part-state", { partId: msg.partId, ...state });
    }),
  );

  // The holder lets go: snapped back home, or left floating where it is
  socket.on(
    "part-release",
    safe((msg) => {
      const roomId = socket.data.roomId;
      if (!roomId || !isValidPartId(msg?.partId)) return;
      if (tooFast(socket, "part-release", msg.partId)) return;

      const parts = getParts(roomId);
      const prev = parts.get(msg.partId);
      // Only the current holder may release it
      if (prev?.ownerId !== socket.id) return;

      let state;
      if (msg.snapped === true) {
        state = { ownerId: null, detached: false, position: null };
      } else {
        state = {
          ownerId: null,
          detached: true,
          position: isValidPosition(msg.position)
            ? msg.position
            : (prev.position ?? HOME_POSITION),
        };
      }
      parts.set(msg.partId, state);
      socket.to(roomId).emit("part-state", { partId: msg.partId, ...state });
    }),
  );

  // Reset: bring every loose bone home (bones someone is holding are left alone)
  socket.on(
    "parts-reset",
    safe(() => {
      const roomId = socket.data.roomId;
      if (!roomId) return;
      if (tooFast(socket, "parts-reset", "all")) return;

      const parts = getParts(roomId);
      for (const [partId, state] of parts) {
        if (state.ownerId && state.ownerId !== socket.id) continue; // someone holds it
        const home = { ownerId: null, detached: false, position: null };
        parts.set(partId, home);
        io.to(roomId).emit("part-state", { partId, ...home });
      }
    }),
  );
  // Test relay (kept from Task 25)
  socket.on(
    "relay-test",
    safe((text) => {
      const roomId = socket.data.roomId;
      if (!roomId) return;
      if (typeof text !== "string" || text.length > 200) return;
      socket.to(roomId).emit("relay-test", { from: socket.id, text });
    }),
  );

  socket.on("disconnect", () => {
    const roomId = socket.data.roomId;
    console.log("disconnected:", socket.id);
    if (!roomId) return;
    freeOwnedParts(roomId, socket.id); // bones this player held go home
    io.to(roomId).emit("player-left", { id: socket.id });
    // Forget the room's bones once nobody is left in it
    if (!io.sockets.adapter.rooms.get(roomId)) roomParts.delete(roomId);
  });
});

httpServer.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
