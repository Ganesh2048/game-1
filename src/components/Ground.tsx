"use client";

import { RigidBody, CuboidCollider } from "@react-three/rapier";
import { Grid } from "@react-three/drei";

export function Ground() {
    return (
        <RigidBody type="fixed" colliders={false}>
            {/* Ground Visual */}
            <mesh receiveShadow position={[0, -0.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[500, 500]} />
                <meshStandardMaterial color="#0b0b12" />
            </mesh>

            {/* Thick collider to prevent tunneling */}
            <CuboidCollider args={[250, 0.5, 250]} position={[0, -1, 0]} />


        </RigidBody>
    );
}
