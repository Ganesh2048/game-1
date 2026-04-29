"use client";

import { useEffect, useRef, useState } from "react";
import Peer from "simple-peer";
import { socket } from "./SocketManager";
import { useGameStore } from "@/store/useGameStore";
import { Buffer } from "buffer";

// Polyfills for simple-peer
if (typeof window !== "undefined") {
    if (!(window as any).Buffer) {
        (window as any).Buffer = Buffer;
    }
    if (!(window as any).process) {
        (window as any).process = { env: {} };
    }
    // Also global
    if (!(window as any).global) {
        (window as any).global = window;
    }
}

interface PeerData {
    peerId: string;
    stream: MediaStream;
}

export function VoiceChat() {
    const { myId } = useGameStore();
    const [stream, setStream] = useState<MediaStream | null>(null);
    const peersRef = useRef<{ [id: string]: Peer.Instance }>({});
    const [peers, setPeers] = useState<PeerData[]>([]);

    useEffect(() => {
        // Request microphone access
        navigator.mediaDevices
            .getUserMedia({ audio: true, video: false })
            .then((currentStream) => {
                setStream(currentStream);
            })
            .catch((err) => {
                console.error("Failed to get local audio stream:", err);
            });
    }, []);

    useEffect(() => {
        if (!stream || !myId) return;

        function createPeer(userToSignal: string, stream: MediaStream) {
            const peer = new Peer({
                initiator: true,
                trickle: false,
                stream,
            });

            peer.on("signal", (signal) => {
                socket.emit("signal", { to: userToSignal, signal });
            });

            peer.on("stream", (remoteStream) => {
                setPeers((prev) => {
                    if (prev.find((p) => p.peerId === userToSignal)) return prev;
                    return [...prev, { peerId: userToSignal, stream: remoteStream }];
                });
            });

            peer.on("error", (err) => {
                console.error("Peer error (initiator):", err);
            });

            return peer;
        }

        function addPeer(incomingSignal: any, callerId: string, stream: MediaStream) {
            const peer = new Peer({
                initiator: false,
                trickle: false,
                stream,
            });

            peer.on("signal", (signal) => {
                socket.emit("signal", { to: callerId, signal });
            });

            peer.on("stream", (remoteStream) => {
                setPeers((prev) => {
                    if (prev.find((p) => p.peerId === callerId)) return prev;
                    return [...prev, { peerId: callerId, stream: remoteStream }];
                });
            });

            peer.on("error", (err) => {
                console.error("Peer error (receiver):", err);
            });

            peer.signal(incomingSignal);

            return peer;
        }

        const handleInit = ({ players }: { players: any }) => {
            // We (newcomer) call everyone else
            Object.keys(players).forEach((pid) => {
                if (pid === myId || peersRef.current[pid]) return;
                console.log("Initiating call to:", pid);
                const peer = createPeer(pid, stream!);
                peersRef.current[pid] = peer;
            });
        };

        const handleSignal = ({ from, signal }: { from: string; signal: any }) => {
            const peer = peersRef.current[from];
            if (peer) {
                // Determine if this is a 're-signal' or just answer
                // simple-peer handles it
                peer.signal(signal);
            } else {
                // Receiving a call (we are existing user, they are newcomer)
                console.log("Receiving call from:", from);
                const newPeer = addPeer(signal, from, stream!);
                peersRef.current[from] = newPeer;
            }
        };

        const handlePlayerLeft = (id: string) => {
            if (peersRef.current[id]) {
                peersRef.current[id].destroy();
                delete peersRef.current[id];
                setPeers((prev) => prev.filter((p) => p.peerId !== id));
            }
        };

        socket.on("init", handleInit);
        socket.on("signal", handleSignal);
        socket.on("playerLeft", handlePlayerLeft);

        return () => {
            socket.off("init", handleInit);
            socket.off("signal", handleSignal);
            socket.off("playerLeft", handlePlayerLeft);

            // Cleanup peers? 
            // If component unmounts (e.g. leave room), destroy peers
            Object.values(peersRef.current).forEach((p) => p.destroy());
            peersRef.current = {};
            setPeers([]);
        };
    }, [stream, myId]);

    const [isMuted, setIsMuted] = useState(false);

    const toggleMute = () => {
        if (stream) {
            const audioTracks = stream.getAudioTracks();
            let isNowMuted = false;
            audioTracks.forEach((track) => {
                track.enabled = !track.enabled;
                if (!track.enabled) isNowMuted = true;
            });
            // We can't rely on !isMuted because of closure in event listener if not handled carefully
            // But tracking actual track state is safer
            setIsMuted(isNowMuted);
        }
    };

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Ignore if typing in an input
            if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
                return;
            }

            if (e.code === "KeyM") {
                toggleMute();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [stream]); // Re-bind if stream changes to capture new stream closure

    return (
        <>
            <div className="absolute bottom-32 left-8 z-30">
                <button
                    onClick={toggleMute}
                    className={`p-3 rounded-full border transition-all ${isMuted
                        ? "bg-red-500/80 border-red-400 text-white"
                        : "bg-black/60 backdrop-blur-md border-white/10 text-white hover:bg-white/10"
                        }`}
                >
                    {isMuted ? (
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="1" y1="1" x2="23" y2="23"></line>
                            <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"></path>
                            <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"></path>
                            <line x1="12" y1="19" x2="12" y2="23"></line>
                            <line x1="8" y1="23" x2="16" y2="23"></line>
                        </svg>
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
                            <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                            <line x1="12" y1="19" x2="12" y2="23"></line>
                            <line x1="8" y1="23" x2="16" y2="23"></line>
                        </svg>
                    )}
                </button>
            </div>
            <div style={{ display: "none" }}>
                {peers.map((p) => (
                    <AudioPlayer key={p.peerId} stream={p.stream} />
                ))}
            </div>
        </>
    );
}

const AudioPlayer = ({ stream }: { stream: MediaStream }) => {
    const ref = useRef<HTMLAudioElement>(null);

    useEffect(() => {
        if (ref.current) {
            ref.current.srcObject = stream;
        }
    }, [stream]);

    return <audio ref={ref} autoPlay />;
};
