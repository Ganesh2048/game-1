"use client";

import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CharacterModel } from "./CharacterModel";
import { useState, useEffect } from "react";

interface OtherPlayerProps {
    id: string;
    position: [number, number, number];
    rotation: [number, number, number];
    health: number;
    characterType?: "SOLDIER" | "TANK" | "GHOST";
}

export function OtherPlayer({ id, position, rotation, health, characterType = "SOLDIER" }: OtherPlayerProps) {
    const meshRef = useRef<THREE.Group>(null);
    const [animation, setAnimation] = useState("Idle");
    const lastPos = useRef(new THREE.Vector3(...position));

    // Color based on character type if needed, but CharacterModel handles geometry
    const getColor = () => {
        if (health < 50) return "#991b1b"; // Low health red
        if (characterType === "TANK") return "#059669"; // Emerald
        if (characterType === "GHOST") return "#262626"; // Dark
        return "#ef4444"; // Default Red
    };

    useFrame((state, delta) => {
        if (meshRef.current) {
            if (health <= 0) {
                meshRef.current.visible = false;
                return;
            }
            meshRef.current.visible = true;

            // Smoothly interpolate position
            const targetPos = new THREE.Vector3(...position);

            // Determine animation
            const speed = targetPos.distanceTo(lastPos.current) / delta;
            setAnimation(speed > 0.1 ? "Walking" : "Idle");
            lastPos.current.copy(targetPos);

            meshRef.current.position.lerp(targetPos, 10 * delta);

            // Smoothly interpolate rotation (Y axis)
            const currentRotation = meshRef.current.rotation.y;
            const targetRotation = rotation[1];

            // Shortest path rotation interpolation
            let diff = targetRotation - currentRotation;
            while (diff < -Math.PI) diff += Math.PI * 2;
            while (diff > Math.PI) diff -= Math.PI * 2;

            meshRef.current.rotation.y += diff * 10 * delta;
        }
    });

    return (
        <group ref={meshRef} position={position}>
            <CharacterModel
                color={getColor()}
                animation={animation}
                type={characterType}
            />

            {/* Health Bar (Floating) */}
            <mesh position={[0, 1.5, 0]}>
                <boxGeometry args={[health / 100, 0.1, 0.1]} />
                <meshStandardMaterial color="#22c55e" />
            </mesh>
        </group>
    );
}
