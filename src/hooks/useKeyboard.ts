import { useEffect, useRef } from "react";

export function useKeyboard() {
    const keyboard = useRef<{ [key: string]: boolean }>({});

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            keyboard.current[e.code] = true;
        };
        const handleKeyUp = (e: KeyboardEvent) => {
            keyboard.current[e.code] = false;
        };

        const handleBlur = () => {
            keyboard.current = {};
        };

        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("keyup", handleKeyUp);
        window.addEventListener("blur", handleBlur);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("keyup", handleKeyUp);
            window.removeEventListener("blur", handleBlur);
        };
    }, []);

    return keyboard;
}
