import { create } from "zustand";

interface Enemy {
    id: string;
    position: [number, number, number];
    health: number;
}

interface PlayerState {
    id: string;
    position: [number, number, number];
    rotation: [number, number, number];
    health: number;
    kills: number;
    ammo: number;
    maxAmmo: number;
    respawnTimer: number; // seconds
    weaponType: "SMG" | "SNIPER";
    characterType: "SOLDIER" | "TANK" | "GHOST";
}

interface GameState {
    enemies: Enemy[];
    players: Record<string, PlayerState>;
    roomId: string | null;
    myId: string | null;
    myCharacterType: "SOLDIER" | "TANK" | "GHOST";
    setRoomId: (id: string | null) => void;
    setMyCharacterType: (type: "SOLDIER" | "TANK" | "GHOST") => void;
    setMyId: (id: string) => void;
    setPlayers: (players: Record<string, PlayerState>) => void;
    setWorldState: (players: Record<string, PlayerState>) => void;
    addPlayer: (player: PlayerState) => void;
    removePlayer: (id: string) => void;
    updateHealth: (id: string, health: number) => void;
    addKill: (id: string) => void;
    damageEnemy: (id: string, amount: number) => void;
    spawnEnemy: (position: [number, number, number]) => void;
    useAmmo: (id: string) => void;
    reload: (id: string) => void;
    setRespawnTimer: (id: string, time: number) => void;
    decrementRespawnTimer: (id: string) => void;
    setWeapon: (id: string, weapon: "SMG" | "SNIPER") => void;
}

export const useGameStore = create<GameState>((set) => ({
    enemies: [
        { id: "1", position: [10, 2, -10], health: 100 },
        { id: "2", position: [-10, 2, -10], health: 100 },
        { id: "3", position: [0, 2, -15], health: 100 },
    ],
    players: {},
    myId: null,
    roomId: null,
    myCharacterType: "SOLDIER",
    setRoomId: (id) => set({ roomId: id }),
    setMyCharacterType: (type) => set({ myCharacterType: type }),
    setMyId: (id) => set({ myId: id }),
    setPlayers: (players) => set({ players }),
    setWorldState: (players) => set({ players }),
    addPlayer: (player) => set((state) => ({
        players: {
            ...state.players,
            [player.id]: {
                ...player,
                ammo: player.ammo ?? 30,
                maxAmmo: player.maxAmmo ?? 30,
                respawnTimer: player.respawnTimer ?? 0
            }
        }
    })),
    removePlayer: (id) => set((state) => {
        const newPlayers = { ...state.players };
        delete newPlayers[id];
        return { players: newPlayers };
    }),
    updateHealth: (id, health) => set((state) => ({
        players: {
            ...state.players,
            [id]: { ...(state.players[id] || {}), id, health } as PlayerState
        }
    })),
    addKill: (id) => set((state) => ({
        players: {
            ...state.players,
            [id]: { ...(state.players[id] || {}), id, kills: (state.players[id]?.kills || 0) + 1 } as PlayerState
        }
    })),
    damageEnemy: (id, amount) =>
        set((state) => ({
            enemies: state.enemies
                .map((enemy) =>
                    enemy.id === id ? { ...enemy, health: enemy.health - amount } : enemy
                )
                .filter((enemy) => enemy.health > 0),
        })),
    spawnEnemy: (position) =>
        set((state) => ({
            enemies: [
                ...state.enemies,
                { id: Math.random().toString(), position, health: 100 },
            ],
        })),
    useAmmo: (id) => set((state) => ({
        players: {
            ...state.players,
            [id]: {
                ...(state.players[id] || {}),
                id,
                ammo: Math.max(0, (state.players[id]?.ammo ?? 30) - 1)
            } as PlayerState
        }
    })),
    reload: (id) => set((state) => ({
        players: {
            ...state.players,
            [id]: {
                ...(state.players[id] || {}),
                id,
                ammo: state.players[id]?.maxAmmo ?? 30
            } as PlayerState
        }
    })),
    setRespawnTimer: (id, time) => set((state) => ({
        players: {
            ...state.players,
            [id]: {
                ...(state.players[id] || {}),
                id,
                respawnTimer: time
            } as PlayerState
        }
    })),
    decrementRespawnTimer: (id) => set((state) => ({
        players: {
            ...state.players,
            [id]: {
                ...(state.players[id] || {}),
                id,
                respawnTimer: Math.max(0, (state.players[id]?.respawnTimer ?? 0) - 1)
            } as PlayerState
        }
    })),
    setWeapon: (id, weapon) => set((state) => ({
        players: {
            ...state.players,
            [id]: {
                ...(state.players[id] || {}),
                id,
                weaponType: weapon,
                ammo: weapon === "SMG" ? 30 : 5,
                maxAmmo: weapon === "SMG" ? 30 : 5
            } as PlayerState
        }
    })),
}));
