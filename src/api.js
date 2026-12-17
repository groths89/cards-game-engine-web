// The website and the API are served from the same address. In development,
// setupProxy.js forwards these requests to the local server.
async function request(endpoint, data) {
    let response;
    try {
        response = await fetch(`/api${endpoint}`, data === undefined ? undefined : {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
    } catch {
        return { success: false, error: "Can't reach the server. Please check your connection." };
    }
    try {
        return await response.json();
    } catch {
        return { success: false, error: 'The server is unavailable right now. Please try again in a moment.' };
    }
}

// Every call resolves to { success, ... } and, when it failed, an error message to show.
// The server knows who you are from your session cookie, so no player id is sent.
const api = {
    getSession: () => request('/session'),
    login: (login, password) => request('/auth/login', { login, password }),
    register: (username, email, password) => request('/auth/register', { username, email, password }),
    logout: () => request('/auth/logout', {}),

    getRooms: () => request('/rooms'),
    createRoom: (gameType, playerName) => request('/create_room', { game_type: gameType, player_name: playerName }),
    joinRoom: (roomCode, playerName) => request('/join_room', { room_code: roomCode, player_name: playerName }),
    leaveRoom: (roomCode) => request('/leave_room', { room_code: roomCode }),
    deleteRoom: (roomCode) => request('/delete_room', { room_code: roomCode }),

    getGameState: (roomCode) => request(`/game_state?room_code=${encodeURIComponent(roomCode)}`),
    startGame: (roomCode) => request('/start_game_round', { room_code: roomCode }),
    playCards: (roomCode, cards) => request('/play_cards', { room_code: roomCode, cards }),
    passTurn: (roomCode) => request('/pass_turn', { room_code: roomCode }),
    // Leave cards out to pass on the interrupt.
    submitInterruptBid: (roomCode, cards = null) => request('/submit_interrupt_bid', { room_code: roomCode, cards }),

    getUserProfile: () => request('/user_profile'),
    updatePreferences: (preferences) => request('/update_profile', { preferences }),
    getGameHistory: (limit = 10) => request(`/user_game_history?limit=${limit}`),
    getLeaderboard: () => request('/leaderboard'),
};

export default api;
