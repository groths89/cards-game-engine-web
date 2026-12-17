import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api';

const AuthContext = createContext(null);
const RETRY_MS = 3000;

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

// Everybody gets a session, signed in or not. `playerId` identifies the visitor either way;
// `user` is only set for registered accounts.
export const AuthProvider = ({ children }) => {
    const [session, setSession] = useState(null);
    const [firstTryDone, setFirstTryDone] = useState(false);

    const refreshSession = useCallback(async () => {
        const result = await api.getSession();
        if (result.success) setSession(result);
        setFirstTryDone(true);
        return result.success;
    }, []);

    // Keep trying until the server answers, for example while it restarts.
    useEffect(() => {
        let timer;
        let stopped = false;
        const attempt = async () => {
            const ok = await refreshSession();
            if (!ok && !stopped) timer = setTimeout(attempt, RETRY_MS);
        };
        attempt();
        return () => {
            stopped = true;
            clearTimeout(timer);
        };
    }, [refreshSession]);

    const value = useMemo(() => {
        const apply = (result) => {
            if (result.success) setSession(result);
            return result;
        };
        return {
            playerId: session?.player_id || null,
            user: session?.user || null,
            sessionRoomCode: session?.room_code || null,
            login: async (login, password) => apply(await api.login(login, password)),
            register: async (username, email, password) => apply(await api.register(username, email, password)),
            logout: async () => apply(await api.logout()),
            refreshSession,
        };
    }, [session, refreshSession]);

    return <AuthContext.Provider value={value}>{firstTryDone && children}</AuthContext.Provider>;
};
