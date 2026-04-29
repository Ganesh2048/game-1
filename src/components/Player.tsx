"use client";

import { useThree, useFrame } from "@react-three/fiber";
import { PointerLockControls } from "@react-three/drei";
import { RigidBody, RapierRigidBody, CapsuleCollider, useRapier } from "@react-three/rapier";
import { useRef, useState, useEffect } from "react";
import * as THREE from "three";
import { useKeyboard } from "@/hooks/useKeyboard";
import { useGameStore } from "@/store/useGameStore";
import { socket } from "@/components/SocketManager";
import { soundManager } from "@/hooks/useSound";

const MOVE_SPEED = 5;
const JUMP_FORCE = 4;
const WEAPON_STATS = {
    SMG: { cooldown: 150, damage: 20 },
    SNIPER: { cooldown: 1200, damage: 50 }
};

export function Player() {
    const { camera } = useThree();
    const rbRef = useRef<RapierRigidBody>(null);
    const keyboard = useKeyboard();
    const { world, rapier } = useRapier();
    const damageEnemy = useGameStore(state => state.damageEnemy);
    const useAmmo = useGameStore(state => state.useAmmo);
    const reloadAction = useGameStore(state => state.reload);
    const setRespawnTimer = useGameStore(state => state.setRespawnTimer);
    const decrementRespawnTimer = useGameStore(state => state.decrementRespawnTimer);
    const myId = useGameStore(state => state.myId);
    const players = useGameStore(state => state.players);
    const myData = myId ? players[myId] : null;

    const [muzzleFlash, setMuzzleFlash] = useState(false);
    const lastShootTime = useRef(0);

    // Directions
    const frontVector = new THREE.Vector3();
    const sideVector = new THREE.Vector3();
    const direction = new THREE.Vector3();

    const handleShootRef = useRef<() => void>(null);

    useEffect(() => {
        handleShootRef.current = handleShoot;
    });

    useEffect(() => {
        const handleMouseClick = () => {
            soundManager.init(); // Init on first click
            if (document.pointerLockElement) {
                handleShootRef.current?.();
            }
        };

        window.addEventListener("mousedown", handleMouseClick);
        return () => window.removeEventListener("mousedown", handleMouseClick);
    }, []);

    const handleShoot = () => {
        const now = Date.now();
        const weaponType = myData?.weaponType || "SMG";
        const cooldown = WEAPON_STATS[weaponType].cooldown;

        if (now - lastShootTime.current < cooldown) return;
        if (myData && (myData.health <= 0 || (myData.ammo ?? 0) <= 0)) return;

        lastShootTime.current = now;
        soundManager.playShoot();

        // Visual flash (Client side)
        setMuzzleFlash(true);
        setTimeout(() => setMuzzleFlash(false), 50);

        // Send shoot event to server (The server will do the authoritative raycast)
        const origin = camera.position.toArray();
        const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).toArray();

        socket.emit("shoot", {
            origin,
            direction: dir
        });

        // Local check for enemies (Cubes) - they aren't on server yet
        const rayDirection = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        const ray = new rapier.Ray(
            { x: camera.position.x, y: camera.position.y, z: camera.position.z },
            { x: rayDirection.x, y: rayDirection.y, z: rayDirection.z }
        );
        const hit = world.castRay(ray, 100, true);

        if (hit) {
            const collider = hit.collider;
            const rigidBody = collider.parent();
            if (rigidBody) {
                const userData = (rigidBody as any).userData as { type?: string, id: string };
                if (userData && userData.type === 'enemy') {
                    damageEnemy(userData.id, WEAPON_STATS[weaponType].damage);
                }
            }
        }
    };

    // Reload and Respawn Logic
    useEffect(() => {
        if (!myId) return;

        const interval = setInterval(() => {
            const currentData = useGameStore.getState().players[myId];
            if (currentData && currentData.health <= 0) {
                if (currentData.respawnTimer > 0) {
                    decrementRespawnTimer(myId);
                } else if (currentData.respawnTimer === 0) {
                    socket.emit("respawn");
                }
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [myId, decrementRespawnTimer]);

    // Handle initial death state to set timer
    useEffect(() => {
        if (myData && myData.health <= 0 && (myData.respawnTimer === 0 || myData.respawnTimer === undefined)) {
            setRespawnTimer(myId!, 5); // 5 second respawn
        }
    }, [myData?.health, myId, setRespawnTimer]);

    useFrame((state) => {
        if (!rbRef.current || !myId) return;

        // Death state
        if (myData && myData.health <= 0) {
            rbRef.current.setTranslation({ x: 0, y: -20, z: 0 }, true);
            return;
        }

        // 1. Send inputs to server
        const keys = keyboard.current;

        // Reload trigger
        if (keys["KeyR"] && myData && myData.ammo < myData.maxAmmo) {
            socket.emit("reload");
        }

        // Calculate movement vectors based on camera orientation
        const forwardVector = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        const rightVector = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);

        // Horizontal only
        forwardVector.y = 0;
        rightVector.y = 0;
        forwardVector.normalize();
        rightVector.normalize();

        socket.emit("inputs", {
            keys: {
                forward: keys["KeyW"] || false,
                backward: keys["KeyS"] || false,
                left: keys["KeyA"] || false,
                right: keys["KeyD"] || false,
            },
            forwardVector: [forwardVector.x, forwardVector.z],
            rightVector: [rightVector.x, rightVector.z],
            cameraRotation: camera.rotation.y
        });

        // Weapon Switching
        if (keys["Digit1"] && myData?.weaponType !== "SMG") {
            socket.emit("switchWeapon", "SMG");
        }
        if (keys["Digit2"] && myData?.weaponType !== "SNIPER") {
            socket.emit("switchWeapon", "SNIPER");
        }

        // 2. Sync local position with server state
        if (myData) {
            const [sx, sy, sz] = myData.position;
            rbRef.current.setTranslation({ x: sx, y: sy, z: sz }, true);
            camera.position.set(sx, sy + 0.75, sz);
        }
    });

    return (
        <>
            <PointerLockControls />

            <RigidBody
                ref={rbRef}
                colliders={false}
                mass={1}
                type="dynamic"
                position={[0, 2, 0]}
                enabledRotations={[false, false, false]}
            >
                <CapsuleCollider args={[0.4, 0.75]} />
            </RigidBody>

            {/* Muzzle Flash Light */}
            {muzzleFlash && (
                <pointLight
                    position={camera.position}
                    intensity={2}
                    distance={5}
                    color="#facc15"
                />
            )}
        </>
    );
}
