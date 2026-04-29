const { Server } = require("socket.io");
const http = require("http");

const server = http.createServer();
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"],
    },
});

const players = {};
const MOVE_SPEED = 0.15;
const WEAPONS = {
    SMG: { maxAmmo: 30, damage: 20, range: 100 },
    SNIPER: { maxAmmo: 5, damage: 50, range: 200 }
};

const SPAWN_POINTS = [
    [0, 2, 0],
    [30, 2, 30],
    [-30, 2, 30],
    [30, 2, -30],
    [-30, 2, -30],
    [40, 2, 0],
    [-40, 2, 0],
    [0, 2, 40],
    [0, 2, -40],
];

function getRandomSpawn() {
    return SPAWN_POINTS[Math.floor(Math.random() * SPAWN_POINTS.length)];
}

io.on("connection", (socket) => {
    console.log(`User connected: ${socket.id}`);

    socket.on("joinRoom", (data) => {
        // Handle both simple string (old client) and object (new client)
        const roomId = typeof data === "string" ? data : data.roomId;
        const characterType = (typeof data === "object" && data.characterType) ? data.characterType : "SOLDIER";

        socket.join(roomId);
        const spawn = getRandomSpawn();
        players[socket.id] = {
            id: socket.id,
            roomId,
            characterType,
            position: [...spawn],
            rotation: [0, 0, 0],
            inputs: { forward: false, backward: false, left: false, right: false },
            cameraRotation: 0,
            health: 100,
            kills: 0,
            weaponType: "SMG",
            ammo: WEAPONS.SMG.maxAmmo,
            maxAmmo: WEAPONS.SMG.maxAmmo,
        };

        // Get only players in this room
        const roomPlayers = {};
        Object.values(players).forEach(p => {
            if (p.roomId === roomId) roomPlayers[p.id] = p;
        });

        socket.emit("init", { id: socket.id, players: roomPlayers });
        socket.to(roomId).emit("playerJoined", players[socket.id]);
        console.log(`Player ${socket.id} joined room: ${roomId} as ${characterType}`);
    });

    socket.on("signal", (data) => {
        io.to(data.to).emit("signal", { from: socket.id, signal: data.signal });
    });

    socket.on("inputs", (data) => {
        if (players[socket.id] && players[socket.id].health > 0) {
            players[socket.id].inputs = data.keys;
            players[socket.id].cameraRotation = data.cameraRotation;
            players[socket.id].rotation = [0, data.cameraRotation, 0];
            players[socket.id].forwardVector = data.forwardVector || [0, 0];
            players[socket.id].rightVector = data.rightVector || [0, 0];
        }
    });

    socket.on("shoot", (data) => {
        if (!players[socket.id] || players[socket.id].health <= 0 || players[socket.id].ammo <= 0) return;

        players[socket.id].ammo -= 1;
        const { origin, direction } = data;

        // Server-side hit detection (Simplified Ray-Sphere/Capsule check)
        let closestHit = { id: null, dist: Infinity };

        Object.values(players).forEach(target => {
            if (target.id === socket.id || target.health <= 0 || target.roomId !== players[socket.id].roomId) return;

            // Target position (approximate center of the player model)
            // If position y=2 is their 'bottom', center is y=3
            const targetPos = {
                x: target.position[0],
                y: target.position[1] + 1,
                z: target.position[2]
            };
            const rayOrigin = { x: origin[0], y: origin[1], z: origin[2] };
            const rayDir = { x: direction[0], y: direction[1], z: direction[2] };

            // Vector from origin to target
            const v = {
                x: targetPos.x - rayOrigin.x,
                y: targetPos.y - rayOrigin.y,
                z: targetPos.z - rayOrigin.z
            };

            // Project v onto rayDir
            const dot = v.x * rayDir.x + v.y * rayDir.y + v.z * rayDir.z;
            if (dot < 0) return; // Behind the shooter

            const closestPoint = {
                x: rayOrigin.x + rayDir.x * dot,
                y: rayOrigin.y + rayDir.y * dot,
                z: rayOrigin.z + rayDir.z * dot
            };

            const distSq = (targetPos.x - closestPoint.x) ** 2 +
                (targetPos.y - closestPoint.y) ** 2 +
                (targetPos.z - closestPoint.z) ** 2;

            // Increased hit detection radius (0.8 instead of 0.5)
            if (distSq < 0.64) {
                const dist = Math.sqrt((targetPos.x - rayOrigin.x) ** 2 + (targetPos.z - rayOrigin.z) ** 2);
                if (dist < closestHit.dist) {
                    closestHit = { id: target.id, dist };
                }
            }
        });

        if (closestHit.id) {
            const victim = players[closestHit.id];
            const shooter = players[socket.id];
            const weaponStats = WEAPONS[shooter.weaponType || "SMG"];

            victim.health -= weaponStats.damage;

            io.to(shooter.roomId).emit("playerHit", { victimId: victim.id, shooterId: socket.id, health: victim.health });

            if (victim.health <= 0) {
                shooter.kills += 1;
                io.to(shooter.roomId).emit("playerKilled", { victimId: victim.id, shooterId: socket.id });

                // Respawn after 3 seconds
                setTimeout(() => {
                    if (players[victim.id]) {
                        const newSpawn = getRandomSpawn();
                        players[victim.id].position = [...newSpawn];
                        players[victim.id].health = 100;
                        io.to(shooter.roomId).emit("playerRespawned", { id: victim.id, position: players[victim.id].position });
                    }
                }, 3000);
            }
        }
    });

    socket.on("reload", () => {
        if (players[socket.id]) {
            players[socket.id].ammo = players[socket.id].maxAmmo;
        }
    });

    socket.on("switchWeapon", (weaponType) => {
        if (players[socket.id] && WEAPONS[weaponType]) {
            players[socket.id].weaponType = weaponType;
            players[socket.id].ammo = WEAPONS[weaponType].maxAmmo;
            players[socket.id].maxAmmo = WEAPONS[weaponType].maxAmmo;
            // Broadcast the update to others in the room
            io.to(players[socket.id].roomId).emit("worldState", players);
        }
    });

    socket.on("disconnect", () => {
        console.log(`User disconnected: ${socket.id}`);
        const player = players[socket.id];
        if (player) {
            io.to(player.roomId).emit("playerLeft", socket.id);
            delete players[socket.id];
        }
    });
});

setInterval(() => {
    Object.values(players).forEach(player => {
        if (player.health <= 0) return;

        const { forward, backward, left, right } = player.inputs;
        const speed = MOVE_SPEED;

        let moveX = 0;
        let moveZ = 0;

        if (forward) moveZ -= 1;
        if (backward) moveZ += 1;
        if (left) moveX -= 1;
        if (right) moveX += 1;

        if (moveX !== 0 || moveZ !== 0) {
            const length = Math.sqrt(moveX * moveX + moveZ * moveZ);
            moveX /= length;
            moveZ /= length;

            const [fx, fz] = player.forwardVector || [0, -1];
            const [rx, rz] = player.rightVector || [1, 0];

            // Calculate world velocity using vectors
            // W/S uses forwardVector, A/D uses rightVector
            const rotatedX = (moveX * rx) + (-moveZ * fx);
            const rotatedZ = (moveX * rz) + (-moveZ * fz);

            player.position[0] += rotatedX * speed;
            player.position[2] += rotatedZ * speed;

            // --- SERVER-SIDE COLLISION (Walls) ---
            // Arena is 100x100. Walls are at +/- 50.
            // We clamp position to +/- 48.5 to account for player radius.
            const HALF_SIZE = 48.5;
            player.position[0] = Math.max(-HALF_SIZE, Math.min(HALF_SIZE, player.position[0]));
            player.position[2] = Math.max(-HALF_SIZE, Math.min(HALF_SIZE, player.position[2]));

            // --- CENTRAL MONUMENT COLLISION ---
            // Box at [0,0,0] with size 8x8.
            const centerSize = 4.5; // Half size + player radius
            if (Math.abs(player.position[0]) < centerSize && Math.abs(player.position[2]) < centerSize) {
                // Push player out to the nearest edge
                if (Math.abs(player.position[0]) > Math.abs(player.position[2])) {
                    player.position[0] = centerSize * Math.sign(player.position[0]);
                } else {
                    player.position[2] = centerSize * Math.sign(player.position[2]);
                }
            }
        }
    });

    // Group updates by room
    const roomStates = {};
    Object.values(players).forEach(player => {
        if (!roomStates[player.roomId]) roomStates[player.roomId] = {};
        roomStates[player.roomId][player.id] = player;
    });

    Object.keys(roomStates).forEach(roomId => {
        io.to(roomId).emit("worldState", roomStates[roomId]);
    });
}, 1000 / 60);

const PORT = 3001;
server.listen(PORT, () => {
    console.log(`Socket.io server running on http://localhost:${PORT}`);
});
