import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import io from 'socket.io-client';
import api from '../api';
import { useAuth } from './AuthContext';

const socket = io({ autoConnect: false, transports: ['websocket', 'polling'] });

const GameContext = createContext(null);

export const useGame = () => {
    const context = useContext(GameContext);
    if (!context) {
        throw new Error('useGame must be used within a GameProvider');
    }
    return context;
};

export const GameProvider = ({ children }) => {
    const navigate = useNavigate();
    const { playerId, sessionRoomCode } = useAuth();

    const [roomCode, setRoomCode] = useState(sessionRoomCode);
    const [gameState, setGameState] = useState(null);
    const [lobbyRooms, setLobbyRooms] = useState([]);
    const [chatHistory, setChatHistory] = useState([]);
    const [isConnected, setIsConnected] = useState(false);
    const [isBusy, setIsBusy] = useState(false);
    const [notice, setNotice] = useState(null); // A short message shown to the player

    // Socket handlers outlive renders, so they read the current room from here.
    const roomCodeRef = useRef(roomCode);

    const enterRoom = useCallback((code, state) => {
        roomCodeRef.current = code;
        setRoomCode(code);
        setGameState(state);
    }, []);

    const exitRoom = useCallback(() => {
        if (roomCodeRef.current) socket.emit('leave_game_room_socket', { room_code: roomCodeRef.current });
        enterRoom(null, null);
        setChatHistory([]);
    }, [enterRoom]);

    // Signing in or out makes you a different player, with your own room or none.
    useEffect(() => {
        if ((sessionRoomCode || null) !== roomCodeRef.current) enterRoom(sessionRoomCode, null);
        // Only when the player changes: later room changes are handled by the actions below.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [playerId]);

    const showNotice = useCallback((text) => setNotice({ text, id: Date.now() }), []);

    useEffect(() => {
        if (!notice) return undefined;
        const timer = setTimeout(() => setNotice(null), 4000);
        return () => clearTimeout(timer);
    }, [notice]);

    // The server ties a socket to whoever the visitor is when it connects,
    // so connect once we have a session and again whenever the visitor changes.
    useEffect(() => {
        if (!playerId) return undefined;

        const onConnect = () => setIsConnected(true);
        const onDisconnect = () => setIsConnected(false);
        const onGameState = (state) => {
            if (state.room_code === roomCodeRef.current) setGameState(state);
        };
        const onRooms = (data) => setLobbyRooms(data.rooms);
        const onChat = (message) => setChatHistory((history) => [...history, message]);
        const onRoomDeleted = (data) => {
            if (data.room_code !== roomCodeRef.current) return;
            exitRoom();
            showNotice(data.message);
            navigate('/');
        };

        socket.on('connect', onConnect);
        socket.on('disconnect', onDisconnect);
        socket.on('game_state_update', onGameState);
        socket.on('room_update', onRooms);
        socket.on('receive_chat_message', onChat);
        socket.on('room_deleted', onRoomDeleted);
        socket.connect();

        return () => {
            socket.off('connect', onConnect);
            socket.off('disconnect', onDisconnect);
            socket.off('game_state_update', onGameState);
            socket.off('room_update', onRooms);
            socket.off('receive_chat_message', onChat);
            socket.off('room_deleted', onRoomDeleted);
            socket.disconnect();
            setIsConnected(false);
        };
    }, [playerId, exitRoom, navigate, showNotice]);

    // If the server restarted, the room is gone. Find out as soon as we are back online.
    const fetchGameState = useCallback(async () => {
        const code = roomCodeRef.current;
        if (!code) return;
        const result = await api.getGameState(code);
        if (code !== roomCodeRef.current) return;
        if (result.success) {
            setGameState(result);
        } else if (result.error === 'Game room not found.' || result.error === 'You are not a player in this game.') {
            exitRoom();
            showNotice('That game has ended.');
        }
    }, [exitRoom, showNotice]);

    const fetchRooms = useCallback(async () => {
        const result = await api.getRooms();
        if (result.success) setLobbyRooms(result.rooms);
    }, []);

    useEffect(() => {
        if (isConnected) {
            fetchGameState();
            fetchRooms();
        }
    }, [isConnected, fetchGameState, fetchRooms]);

    const actions = useMemo(() => {
        const run = async (call) => {
            setIsBusy(true);
            const result = await call();
            setIsBusy(false);
            return result;
        };

        const enter = (call) => run(async () => {
            const result = await call();
            if (result.success) {
                if (result.room_code !== roomCodeRef.current) setChatHistory([]);
                enterRoom(result.room_code, result.game_state);
                socket.emit('join_game_room_socket', { room_code: result.room_code });
                navigate(`/game/${result.game_state.game_type}/${result.room_code}`);
            }
            return result;
        });

        // Moves show the reason when the server turns them down.
        const move = (call) => run(async () => {
            const result = await call(roomCodeRef.current);
            if (!result.success) showNotice(result.error);
            else if (result.room_code === roomCodeRef.current) setGameState(result.game_state);
            return result;
        });

        const quit = (call) => run(async () => {
            const result = await call(roomCodeRef.current);
            exitRoom();
            navigate('/');
            return result;
        });

        return {
            createNewRoom: (gameType, playerName) => enter(() => api.createRoom(gameType, playerName)),
            joinExistingRoom: (code, playerName) => enter(() => api.joinRoom(code, playerName)),
            leaveRoom: () => quit(api.leaveRoom),
            deleteRoom: () => quit(api.deleteRoom),
            startGame: () => move(api.startGame),
            playCards: (cards) => move((code) => api.playCards(code, cards)),
            passTurn: () => move(api.passTurn),
            submitInterruptBid: (cards) => move((code) => api.submitInterruptBid(code, cards)),
        };
    }, [enterRoom, exitRoom, navigate, showNotice]);

    const value = useMemo(() => ({
        socket,
        playerId,
        roomCode,
        gameState,
        lobbyRooms,
        chatHistory,
        isConnected,
        isBusy,
        notice,
        isHost: !!gameState && gameState.host_id === playerId,
        ...actions,
    }), [playerId, roomCode, gameState, lobbyRooms, chatHistory, isConnected, isBusy, notice, actions]);

    return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
};
