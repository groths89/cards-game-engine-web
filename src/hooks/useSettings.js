import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'gameSettings';

const DEFAULT_SETTINGS = {
    cardAnimations: true,
    showHints: true,
    soundEffects: true,
    backgroundMusic: true,
    turnNotifications: true,
    chatNotifications: true,
};

const load = () => {
    try {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(STORAGE_KEY)) };
    } catch {
        return DEFAULT_SETTINGS;
    }
};

// Player preferences, kept in this browser.
export default function useSettings() {
    const [settings, setSettings] = useState(load);

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
        } catch {
            // Storage can be blocked; the settings then last until the page closes.
        }
    }, [settings]);

    const change = useCallback((key, value) => setSettings((prev) => ({ ...prev, [key]: value })), []);
    const reset = useCallback(() => setSettings(DEFAULT_SETTINGS), []);
    return { settings, change, reset };
}
