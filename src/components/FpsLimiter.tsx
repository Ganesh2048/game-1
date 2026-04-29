"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";

export function FpsLimiter({ fps = 60 }: { fps?: number }) {
    const set = useThree((state) => state.set);
    const advance = useThree((state) => state.advance);

    useEffect(() => {
        // Disable default loop
        set({ frameloop: 'never' });

        let last = 0;
        let raf: number;
        const interval = 1000 / fps;

        function loop(now: number) {
            raf = requestAnimationFrame(loop);
            const delta = now - last;
            if (delta > interval) {
                last = now - (delta % interval);
                advance(now);
            }
        }

        raf = requestAnimationFrame(loop);

        return () => {
            cancelAnimationFrame(raf);
            set({ frameloop: 'always' });
        };
    }, [fps, set, advance]);

    return null;
}
