"use client";

import { useEffect } from "react";
import { io } from "socket.io-client";
import { useGameStore } from "@/store/useGameStore";
import { soundManager } from "@/hooks/useSound";

// Singleton socket instance
export const socket = io("http://localhost:3001", { autoConnect: false });

export function SocketManager() {
    const { roomId, setMyId, setPlayers, addPlayer, removePlayer, setWorldState, updateHealth, addKill } = useGameStore();

    useEffect(() => {
        if (roomId) {
            setPlayers({});
            setMyId("");
            if (socket.connected) {
                const characterType = useGameStore.getState().myCharacterType;
                socket.emit("joinRoom", { roomId, characterType });
            }
        }
    }, [roomId, setPlayers, setMyId]);

    useEffect(() => {
        // Connect to socket server immediately on mount to check status
        if (!socket.connected) {
            socket.connect();
        }

        function onConnect() {
            console.log("Connected to server:", socket.id);
            if (roomId) {
                const characterType = useGameStore.getState().myCharacterType;
                socket.emit("joinRoom", { roomId, characterType });
            }
        }

        socket.on("connect", onConnect);

        // If already connected (re-render) and we have a room, join it
        if (socket.connected && roomId) {
            const characterType = useGameStore.getState().myCharacterType;
            socket.emit("joinRoom", { roomId, characterType });
        }

        socket.on("init", ({ id, players }) => {
            setMyId(id);
            setPlayers(players);
        });

        socket.on("playerJoined", (player) => {
            addPlayer(player);
        });

        socket.on("worldState", (players) => {
            setWorldState(players);
        });

        socket.on("playerHit", ({ victimId, health }) => {
            updateHealth(victimId, health);
            soundManager.playHit();
        });

        socket.on("playerKilled", ({ victimId, shooterId }) => {
            updateHealth(victimId, 0);
            addKill(shooterId);
            soundManager.playKill();
        });

        socket.on("playerRespawned", ({ id, position }) => {
            updateHealth(id, 100);
        });

        socket.on("playerLeft", (id) => {
            removePlayer(id);
        });

        return () => {
            socket.off("connect");
            socket.off("init");
            socket.off("playerJoined");
            socket.off("worldState");
            socket.off("playerHit");
            socket.off("playerKilled");
            socket.off("playerRespawned");
            socket.off("playerLeft");
        };
    }, [roomId, setMyId, setPlayers, addPlayer, removePlayer, setWorldState, updateHealth, addKill]);

    return null;
}
