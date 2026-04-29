"use client";

import { useGLTF, useAnimations } from "@react-three/drei";
import React, { useEffect, useRef, useState, Suspense, Component } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

// A public GLB model
const MODEL_URL = "/models/ppng2968ovnbwyvqty95dtfgw_obj.glb";

// Standard Error Boundary for React
class ModelErrorBoundary extends Component<{ children: React.ReactNode, fallback: React.ReactNode }, { hasError: boolean }> {
    constructor(props: any) {
        super(props);
        this.state = { hasError: false };
    }
    static getDerivedStateFromError() {
        return { hasError: true };
    }
    componentDidCatch(error: any, errorInfo: any) {
        console.warn("Model GLTF load failed, using fallback.", error);
    }
    render() {
        if (this.state.hasError) return this.props.fallback;
        return this.props.children;
    }
}

function ProceduralCharacter({ color, animation, type }: { color: string, animation: string, type: string }) {
    const group = useRef<THREE.Group>(null);

    useFrame((state) => {
        if (group.current) {
            if (animation === "Walking") {
                group.current.position.y = Math.abs(Math.sin(state.clock.elapsedTime * 10)) * 0.1;
                group.current.rotation.z = Math.sin(state.clock.elapsedTime * 10) * 0.05;
            } else {
                group.current.position.y = Math.sin(state.clock.elapsedTime * 2) * 0.02;
            }
        }
    });

    return (
        <group ref={group}>
            {/* Body */}
            <mesh castShadow position={[0, 0.4, 0]}>
                {type === "TANK" ? (
                    <boxGeometry args={[0.8, 1.2, 0.5]} />
                ) : type === "GHOST" ? (
                    <capsuleGeometry args={[0.2, 0.6, 4, 16]} />
                ) : (
                    <capsuleGeometry args={[0.3, 0.6, 4, 16]} />
                )}
                <meshStandardMaterial
                    color={color}
                    metalness={type === "TANK" ? 0.9 : 0.5}
                    roughness={type === "GHOST" ? 0.9 : 0.2}
                    transparent={type === "GHOST"}
                    opacity={type === "GHOST" ? 0.8 : 1}
                />
            </mesh>

            {/* Backpack / Armor */}
            {type === "SOLDIER" && (
                <mesh position={[0, 0.4, 0.2]}>
                    <boxGeometry args={[0.3, 0.4, 0.15]} />
                    <meshStandardMaterial color="#111" />
                </mesh>
            )}
            {type === "TANK" && (
                <mesh position={[0, 0.6, -0.3]}>
                    <boxGeometry args={[1, 0.8, 0.2]} />
                    <meshStandardMaterial color="#333" />
                </mesh>
            )}

            {/* Eye / Visor */}
            <mesh position={[0, 0.7, -0.2]}>
                <boxGeometry args={[0.3, 0.1, 0.2]} />
                <meshStandardMaterial color={type === "GHOST" ? "#0ff" : "#fbbf24"} emissive={type === "GHOST" ? "#0ff" : "#fbbf24"} emissiveIntensity={2} />
            </mesh>
        </group>
    );
}

function LoadedModel({ animation }: { animation: string }) {
    const gltf = useGLTF(MODEL_URL) as any;
    const group = useRef<THREE.Group>(null);
    const { actions } = useAnimations(gltf.animations, group);
    const scene = React.useMemo(() => gltf.scene.clone(), [gltf.scene]);

    useEffect(() => {
        // Log available animations to console for debugging
        if (actions) {
            console.log("Available Animations:", Object.keys(actions));
        }

        const actionName = Object.keys(actions)[0]; // Default to first available animation
        if (actions && actionName) {
            const action = actions[actionName];
            action?.reset().fadeIn(0.5).play();
            return () => { action?.fadeOut(0.5); };
        }
    }, [animation, actions]);

    return (
        <group ref={group} dispose={null} position={[0, -0.9, 0]}>
            <primitive object={scene} />
        </group>
    );
}

export function CharacterModel({ color = "#ef4444", animation = "Idle", type = "SOLDIER" }: { color?: string, animation?: string, type?: "SOLDIER" | "TANK" | "GHOST" }) {
    const fallback = <ProceduralCharacter color={color} animation={animation} type={type} />;

    // Use custom model only for SOLDIER class for now
    if (type === "SOLDIER") {
        return (
            <ModelErrorBoundary fallback={fallback}>
                <Suspense fallback={fallback}>
                    <LoadedModel animation={animation} />
                </Suspense>
            </ModelErrorBoundary>
        );
    }

    return fallback;
}
