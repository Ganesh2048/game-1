"use client";

import { Canvas } from "@react-three/fiber";
import { Environment, Sky, Stars } from "@react-three/drei";
import { Physics } from "@react-three/rapier";
import { Suspense, useState, useEffect } from "react";
import { Ground } from "@/components/Ground";
import { Player } from "@/components/Player";
import { Enemy } from "@/components/Enemy";
import { OtherPlayer } from "@/components/OtherPlayer";
import { SocketManager, socket } from "@/components/SocketManager";
import { VoiceChat } from "@/components/VoiceChat";
import { Map } from "@/components/Map";
import { useGameStore } from "@/store/useGameStore";
import { EffectComposer, Bloom, Noise, Vignette, ChromaticAberration } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import { FpsLimiter } from "@/components/FpsLimiter";

function LoadingScreen() {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black z-50">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-indigo-500 font-mono text-xs uppercase tracking-widest">Initializing Engine...</p>
      </div>
    </div>
  );
}

function Crosshair() {
  return (
    <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10">
      <div className="relative flex items-center justify-center">
        {/* Outer Circle */}
        <div className="absolute w-8 h-8 border border-white/20 rounded-full" />

        {/* Crosshair Lines */}
        <div className="absolute w-4 h-[1.5px] bg-white translate-x-4 mix-blend-difference" />
        <div className="absolute w-4 h-[1.5px] bg-white -translate-x-4 mix-blend-difference" />
        <div className="absolute h-4 w-[1.5px] bg-white translate-y-4 mix-blend-difference" />
        <div className="absolute h-4 w-[1.5px] bg-white -translate-y-4 mix-blend-difference" />

        {/* Center Dot */}
        <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />
      </div>
    </div>
  );
}

function Scoreboard({ players, myId }: { players: any, myId: string | null }) {
  const sortedPlayers = Object.values(players).sort((a: any, b: any) => (b.kills || 0) - (a.kills || 0));

  return (
    <div className="bg-black/60 backdrop-blur-md border border-white/10 p-4 rounded-lg min-w-[200px]">
      <div className="flex justify-between items-center mb-3 border-b border-white/10 pb-2">
        <h3 className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest">Scoreboard</h3>
        <span className="text-[8px] font-mono text-indigo-500 uppercase">Live Sync</span>
      </div>
      <div className="space-y-2">
        {sortedPlayers.map((player: any, idx) => (
          <div key={player.id} className={`flex justify-between items-center ${player.id === myId ? 'bg-indigo-500/20 -mx-2 px-2 py-0.5 rounded' : ''}`}>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-zinc-500 w-4">#{idx + 1}</span>
              <span className={`text-xs font-mono ${player.id === myId ? 'text-indigo-400 font-bold' : 'text-zinc-300'}`}>
                {player.id === myId ? 'YOU' : `PLAYER_${player.id.slice(0, 4)}`}
              </span>
            </div>
            <span className="text-xs font-mono text-white font-bold">{player.kills || 0}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
function RoomSelection({ onJoin }: { onJoin: (id: string) => void }) {
  const [input, setInput] = useState("");
  const setMyCharacterType = useGameStore((state) => state.setMyCharacterType);
  const myCharacterType = useGameStore((state) => state.myCharacterType);

  const handleCreate = () => {
    const newId = Math.random().toString(36).substring(2, 8).toUpperCase();
    onJoin(newId);
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) onJoin(input.trim().toUpperCase());
  };

  const characters = [
    { id: "SOLDIER", name: "Striker", color: "bg-indigo-500", desc: "Balanced Combatant" },
    { id: "TANK", name: "Heavy", color: "bg-emerald-600", desc: "High Durability" },
    { id: "GHOST", name: "Phantom", color: "bg-neutral-800", desc: "Stealth Operative" },
  ] as const;

  return (
    <div className="absolute inset-0 z-[60] bg-zinc-950 flex items-center justify-center p-6">
      <div className="max-w-md w-full space-y-8 text-center">
        <div className="space-y-4">
          <h1 className="text-6xl font-black italic tracking-tighter text-white">
            PROJECT <span className="text-indigo-600">FOUNDATION</span>
          </h1>
          <p className="text-zinc-500 font-mono text-xs uppercase tracking-widest">
            Enter Tactical Operations Center
          </p>
        </div>

        {/* Character Selection */}
        <div className="space-y-2">
          <p className="text-zinc-400 text-xs font-mono uppercase tracking-widest text-left ml-1">Select Class Protocol</p>
          <div className="grid grid-cols-3 gap-2">
            {characters.map((char) => (
              <button
                key={char.id}
                onClick={() => setMyCharacterType(char.id)}
                className={`relative p-3 rounded-lg border text-left transition-all ${myCharacterType === char.id
                  ? "bg-zinc-900 border-white ring-1 ring-white"
                  : "bg-zinc-900/50 border-zinc-800 hover:border-zinc-700 opacity-60 hover:opacity-100"
                  }`}
              >
                <div className={`w-3 h-3 rounded-full mb-2 ${char.color}`} />
                <div className="font-bold text-white text-sm uppercase leading-none mb-1">{char.name}</div>
                <div className="text-[9px] text-zinc-500 uppercase leading-tight">{char.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <button
            onClick={handleCreate}
            className="group relative bg-white text-black font-black py-4 px-8 rounded-xl transition-all hover:scale-[1.02] active:scale-[0.98] uppercase tracking-tighter text-xl mt-4"
          >
            Deploy Squad
          </button>

          <div className="relative my-2">
            <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-zinc-900" /></div>
            <div className="relative flex justify-center text-xs uppercase"><span className="bg-zinc-950 px-2 text-zinc-700 font-mono">OR</span></div>
          </div>

          <form onSubmit={handleJoin} className="flex gap-2">
            <input
              type="text"
              placeholder="ENTER ROOM CODE..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 text-white font-mono focus:outline-none focus:border-white transition-colors uppercase text-sm"
            />
            <button
              type="submit"
              className="bg-zinc-800 hover:bg-zinc-700 text-white font-bold px-6 rounded-lg transition-all text-xs uppercase tracking-widest"
            >
              Sync
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const enemies = useGameStore((state) => state.enemies);
  const players = useGameStore((state) => state.players);
  const myId = useGameStore((state) => state.myId);
  const roomId = useGameStore((state) => state.roomId);
  const setRoomId = useGameStore((state) => state.setRoomId);
  const myData = myId ? players[myId] : null;
  const [connected, setConnected] = useState(false);
  const [isLocked, setIsLocked] = useState(false);

  useEffect(() => {
    setMounted(true);

    // Check socket status
    const interval = setInterval(() => {
      setConnected(socket.connected);
    }, 1000);

    const handleLockChange = () => {
      setIsLocked(!!document.pointerLockElement);
    };

    document.addEventListener("pointerlockchange", handleLockChange);
    document.addEventListener("mozpointerlockchange", handleLockChange);
    document.addEventListener("webkitpointerlockchange", handleLockChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener("pointerlockchange", handleLockChange);
      document.removeEventListener("mozpointerlockchange", handleLockChange);
      document.removeEventListener("webkitpointerlockchange", handleLockChange);
    };
  }, []);

  if (!mounted) return <LoadingScreen />;

  return (
    <main className="relative h-screen w-full bg-black overflow-hidden select-none">
      {/* Network Logic */}
      <SocketManager />
      <VoiceChat />

      {/* Room Selection */}
      {!roomId && <RoomSelection onJoin={setRoomId} />}

      {/* UI Overlays */}
      <Crosshair />

      {/* Manual Lock Prompt */}
      {roomId && !isLocked && (
        <div className="absolute inset-0 z-40 bg-black/40 backdrop-blur-[2px] flex items-center justify-center cursor-pointer" onClick={() => (document.body as any).requestPointerLock?.() || (document as any).documentElement.requestPointerLock()}>
          <div className="bg-indigo-600/90 text-white px-8 py-4 rounded-2xl font-black italic tracking-tighter text-2xl animate-pulse">
            CLICK TO ENGAGE NEURAL LINK
          </div>
        </div>
      )}

      {/* Death Overlay */}
      {myData && myData.health <= 0 && (
        <div className="absolute inset-0 z-50 bg-red-950/60 backdrop-blur-xl flex items-center justify-center animate-in fade-in duration-500">
          <div className="text-center">
            <h2 className="text-8xl font-black text-white italic tracking-tighter mb-4 drop-shadow-[0_0_15px_rgba(255,0,0,0.5)]">WASTED</h2>
            <div className="flex flex-col items-center gap-4">
              <p className="text-red-400 font-mono text-sm uppercase tracking-widest animate-pulse">
                Combat integrity compromised
              </p>
              <div className="flex items-center gap-3">
                <div className="text-4xl font-mono text-white font-bold tabular-nums">
                  {myData.respawnTimer ?? 5}
                </div>
                <div className="text-[10px] font-mono text-red-400 text-left uppercase leading-tight">
                  Seconds until<br />re-deployment
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header Info */}
      <div className="absolute top-8 left-8 z-20">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-black tracking-tighter text-white">
            PROJECT <span className="text-indigo-600">FOUNDATION</span>
          </h1>
          <div className="flex items-center gap-3">
            <span className={`h-2 w-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'}`} />
            <p className="text-[10px] font-mono text-indigo-400 uppercase tracking-[0.2em]">
              Combat Protocol: {connected ? 'STABLE' : 'OFFLINE - START SERVER'}
            </p>
          </div>
          {roomId && (
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] font-mono text-zinc-500 uppercase">ROOM:</span>
              <span className="text-[10px] font-mono text-white font-bold bg-white/5 px-2 rounded tracking-widest">{roomId}</span>
              <button
                onClick={() => setRoomId(null)}
                className="text-[8px] font-mono text-zinc-500 hover:text-white underline underline-offset-2 ml-2"
              >
                LEAVE
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Scoreboard Position */}
      <div className="absolute top-8 right-8 z-20">
        <Scoreboard players={players} myId={myId} />
        <div className="mt-2 text-right">
          <p className="text-[10px] font-mono text-zinc-500 uppercase">World Entities: {enemies.length}</p>
        </div>
      </div>

      {/* Bottom HUD */}
      <div className="absolute bottom-8 left-8 right-8 z-20 flex justify-between items-end">
        {/* Left: Health */}
        <div className="bg-black/40 backdrop-blur-md border border-white/5 p-4 rounded-xl flex flex-col gap-2">
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-mono text-zinc-500 font-bold">VITALITY</span>
            <span className={`text-xl font-mono font-bold ${myData && myData.health < 30 ? 'text-red-500 animate-pulse' : 'text-white'}`}>
              {Math.max(0, myData?.health || 0)}%
            </span>
          </div>
          <div className="w-64 h-3 bg-zinc-900/50 border border-white/10 p-[2px] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${myData && myData.health < 30 ? 'bg-red-600' : 'bg-indigo-500'}`}
              style={{ width: `${Math.max(0, myData?.health || 0)}%` }}
            />
          </div>
        </div>

        <div className="mb-2 hidden md:block text-center space-y-2">
          <div className="flex justify-center gap-4">
            <div className={`px-4 py-1 rounded-lg border font-mono text-[10px] uppercase tracking-widest transition-all ${myData?.weaponType === 'SMG' ? 'bg-indigo-600 border-indigo-400 text-white' : 'bg-black/40 border-white/5 text-zinc-500'}`}>
              [1] VECTOR SMG
            </div>
            <div className={`px-4 py-1 rounded-lg border font-mono text-[10px] uppercase tracking-widest transition-all ${myData?.weaponType === 'SNIPER' ? 'bg-indigo-600 border-indigo-400 text-white' : 'bg-black/40 border-white/5 text-zinc-500'}`}>
              [2] GHOST SNIPER
            </div>
          </div>
          <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest bg-white/5 px-4 py-1 rounded-full border border-white/5 inline-block">
            [WASD] Move • [SPACE] Jump • [LMB] Fire • [R] Reload • [1/2] Switch • [ESC] Unlock
          </p>
        </div>

        {/* Right: Ammo */}
        <div className="bg-black/40 backdrop-blur-md border border-white/5 p-4 rounded-xl flex flex-col items-end gap-1 min-w-[160px]">
          <span className="text-xs font-mono text-zinc-500 font-bold uppercase">{myData?.weaponType || "SMG"} ORDNANCE</span>
          <div className="flex items-baseline gap-1">
            <span className={`text-4xl font-mono font-black ${(myData?.ammo ?? 0) === 0 ? 'text-red-500 animate-pulse' : 'text-white'}`}>
              {myData?.ammo ?? 0}
            </span>
            <span className="text-xl font-mono text-zinc-500">/</span>
            <span className="text-xl font-mono text-zinc-500">{myData?.maxAmmo ?? 30}</span>
          </div>
          <div className="flex gap-1 mt-1">
            {[...Array(10)].map((_, i) => (
              <div
                key={i}
                className={`h-1 w-2 rounded-sm ${i < (myData?.ammo ?? 0) / 3 ? 'bg-indigo-500' : 'bg-zinc-800'}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* R3F Canvas */}
      <Canvas shadows camera={{ fov: 75 }} frameloop="demand">
        <FpsLimiter fps={60} />
        <Suspense fallback={null}>
          <Sky sunPosition={[100, 100, 20]} />
          <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
          <ambientLight intensity={0.2} />
          <pointLight position={[0, 15, 0]} intensity={1} color="#6366f1" />
          <pointLight position={[40, 10, 40]} intensity={0.5} color="#4338ca" />
          <pointLight position={[-40, 10, 40]} intensity={0.5} color="#4338ca" />
          <pointLight position={[40, 10, -40]} intensity={0.5} color="#4338ca" />
          <pointLight position={[-40, 10, -40]} intensity={0.5} color="#4338ca" />
          <directionalLight position={[10, 20, 10]} intensity={0.5} castShadow />

          <Physics gravity={[0, -9.81, 0]}>
            <Player />
            <Ground />
            <Map />

            {enemies.map((enemy) => (
              <Enemy
                key={enemy.id}
                id={enemy.id}
                position={enemy.position}
                health={enemy.health}
              />
            ))}

            {Object.values(players).map((player) => (
              player.id !== myId && (
                <OtherPlayer
                  key={player.id}
                  id={player.id}
                  position={player.position}
                  rotation={player.rotation}
                  health={player.health}
                />
              )
            ))}
          </Physics>

          <EffectComposer>

            <ChromaticAberration
              blendFunction={BlendFunction.NORMAL}
              offset={[0.0005, 0.0005]}
            />
            <Noise opacity={0.02} />
            <Vignette eskil={false} offset={0.1} darkness={1.1} />
          </EffectComposer>

          <Environment preset="city" />
        </Suspense>
      </Canvas>
    </main>
  );
}
