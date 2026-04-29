"use client";

import { RigidBody } from "@react-three/rapier";
import { Box, RoundedBox, Cylinder, useTexture } from "@react-three/drei";
import * as THREE from "three";

export function Map() {
    const wallHeight = 15;
    const arenaSize = 100; // 100x100 playable area within the walls

    const [texNorth, texSouth, texEast, texWest] = useTexture([
        "/textures/wall_north.png",
        "/textures/wall_south.png",
        "/textures/wall_east.png",
        "/textures/wall_west.png"
    ]);

    // Adjust tiling for images to look "painted" on the long walls
    [texNorth, texSouth, texEast, texWest].forEach(t => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(4, 1); // Repeat 4 times horizontally to cover the 100m span
    });

    return (
        <group>
            {/* --- BOUNDARY WALLS (Unbreakable) --- */}
            <group>
                {/* North Wall */}
                <RigidBody type="fixed" colliders="cuboid" position={[0, wallHeight / 2, -arenaSize / 2]}>
                    <Box args={[arenaSize + 2, wallHeight, 2]}>
                        <meshStandardMaterial map={texNorth} color="#fff" metalness={0.1} roughness={1} />
                    </Box>

                </RigidBody>
                {/* South Wall */}
                <RigidBody type="fixed" colliders="cuboid" position={[0, wallHeight / 2, arenaSize / 2]}>
                    <Box args={[arenaSize + 2, wallHeight, 2]}>
                        <meshStandardMaterial map={texSouth} color="#fff" metalness={0.1} roughness={1} />
                    </Box>

                </RigidBody>
                {/* East Wall */}
                <RigidBody type="fixed" colliders="cuboid" position={[arenaSize / 2, wallHeight / 2, 0]}>
                    <Box args={[2, wallHeight, arenaSize + 2]}>
                        <meshStandardMaterial map={texEast} color="#fff" metalness={0.1} roughness={1} />
                    </Box>

                </RigidBody>
                {/* West Wall */}
                <RigidBody type="fixed" colliders="cuboid" position={[-arenaSize / 2, wallHeight / 2, 0]}>
                    <Box args={[2, wallHeight, arenaSize + 2]}>
                        <meshStandardMaterial map={texWest} color="#fff" metalness={0.1} roughness={1} />
                    </Box>

                </RigidBody>
            </group>

            {/* --- CENTRAL MONUMENT --- */}
            <RigidBody type="fixed" colliders="cuboid" position={[0, 5, 0]}>
                <group>
                    <RoundedBox args={[8, 12, 8]} radius={0.5} smoothness={4}>
                        <meshStandardMaterial color="#111" metalness={1} roughness={0} />
                    </RoundedBox>
                    {/* Glowing Core */}
                    <Box args={[8.2, 0.2, 8.2]}>
                        <meshStandardMaterial color="#111" />
                    </Box>
                </group>
            </RigidBody>

            {/* --- ARCHITECTURAL TOWERS --- */}
            {[
                [35, 35], [-35, 35], [35, -35], [-35, -35]
            ].map((pos, i) => (
                <RigidBody key={i} type="fixed" colliders="cuboid" position={[pos[0], 10, pos[1]]}>
                    <Cylinder args={[3, 4, 20, 6]}>
                        <meshStandardMaterial color="#1e1b4b" metalness={0.8} />
                    </Cylinder>
                    <mesh position={[0, 10.1, 0]}>
                        <cylinderGeometry args={[4.5, 4.5, 0.5, 6]} />
                        <meshStandardMaterial color="#111" />
                    </mesh>
                </RigidBody>
            ))}

            {/* --- SCATTERED COVER --- */}
            {[
                { pos: [15, 1, 15], size: [4, 2, 4], color: "#1e1b4b" },
                { pos: [-15, 1.5, 12], size: [5, 3, 2], color: "#312e81" },
                { pos: [20, 2, -10], size: [2, 4, 8], color: "#1e1b4b" },
                { pos: [-25, 1, -25], size: [6, 2, 6], color: "#312e81" },
                { pos: [0, 1, 30], size: [12, 2, 2], color: "#4338ca" },
                { pos: [0, 1, -30], size: [12, 2, 2], color: "#4338ca" },
                { pos: [30, 0.5, 0], size: [2, 1, 15], color: "#6366f1" },
                { pos: [-30, 0.5, 0], size: [2, 1, 15], color: "#6366f1" },
            ].map((box, i) => (
                <RigidBody key={`cover-${i}`} type="fixed" colliders="cuboid" position={[box.pos[0], box.pos[1], box.pos[2]]}>
                    <Box args={box.size as any}>
                        <meshStandardMaterial color={box.color} metalness={0.5} roughness={0.5} />
                    </Box>
                </RigidBody>
            ))}

            {/* --- DECORATIVE NEON FLOATS --- */}

        </group>
    );
}
