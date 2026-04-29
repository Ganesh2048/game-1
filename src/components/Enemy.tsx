"use client";

import { RigidBody } from "@react-three/rapier";
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface EnemyProps {
    id: string;
    position: [number, number, number];
    health: number;
}

export function Enemy({ id, position, health }: EnemyProps) {
    const meshRef = useRef<THREE.Mesh>(null);

    useFrame((state) => {
        if (meshRef.current) {
            // Subtle float or pulse based on health
            meshRef.current.position.y = Math.sin(state.clock.elapsedTime * 2) * 0.1;

            // High intensity glow pulsing based on time
            const material = meshRef.current.material as THREE.MeshStandardMaterial;
            const pulse = (Math.sin(state.clock.elapsedTime * 4) + 1) * 2; // Pulse range 0-4
            material.emissiveIntensity = 5 + pulse;
        }
    });

    return (
        <RigidBody
            name={`enemy-${id}`}
            position={position}
            type="dynamic"
            colliders="cuboid"
            userData={{ id, type: 'enemy' }}
        >
            <mesh ref={meshRef} castShadow>
                <boxGeometry args={[2, 2, 2]} />
                <meshStandardMaterial
                    color="#ff0000"
                    emissive="#ff0000"
                    emissiveIntensity={5}
                    roughness={0}
                    metalness={1}
                />
                <pointLight distance={10} intensity={20} color="#ff0000" />
            </mesh>
        </RigidBody>
    );
}
