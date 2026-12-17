import React, { useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';

import './App.css';
import './pages/PageStyles.css';

import GameSelectionPage from './components/GameSelectionPage';
import GameLobbyPage from './components/GameLobbyPage';
import GamePage from './components/GamePage';
import AssholeGamePage from './components/games/asshole/AssholeGamePage';
import AppHeader from './components/layout/AppHeader';
import RulesPage from './pages/RulesPage';
import LeaderboardsPage from './pages/LeaderboardsPage';
import StatisticsPage from './pages/StatisticsPage';
import SettingsPage from './pages/SettingsPage';
import TournamentsPage from './pages/TournamentsPage';
import UserProfile from './components/user/UserProfile';
import { useGame } from './contexts/GameContext';

// Small messages that float over every page.
function StatusMessages() {
    const { notice, isConnected } = useGame();
    const [showOffline, setShowOffline] = useState(false);

    // Brief drops fix themselves, so only mention the ones that last.
    useEffect(() => {
        if (isConnected) {
            setShowOffline(false);
            return undefined;
        }
        const timer = setTimeout(() => setShowOffline(true), 2500);
        return () => clearTimeout(timer);
    }, [isConnected]);

    return (
        <div className="toasts" role="status" aria-live="polite">
            {showOffline && <div className="toast toast--warning">Connecting to the server…</div>}
            {notice && <div className="toast" key={notice.id}>{notice.text}</div>}
        </div>
    );
}

function App() {
    const { pathname } = useLocation();
    const inGame = pathname.startsWith('/game/');

    return (
        <div className={`app-container ${inGame ? 'app-container--game' : ''}`}>
            <AppHeader />
            <main className="app-main-content">
                <Routes>
                    <Route path="/" element={<GameSelectionPage />} />
                    <Route path="/lobby/:gameType" element={<GameLobbyPage />} />
                    <Route path="/game/:gameType/:roomCode" element={<GamePage><AssholeGamePage /></GamePage>} />
                    <Route path="/rules" element={<RulesPage />} />
                    <Route path="/leaderboards" element={<LeaderboardsPage />} />
                    <Route path="/statistics" element={<StatisticsPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                    <Route path="/tournaments" element={<TournamentsPage />} />
                    <Route path="/profile" element={<UserProfile />} />
                    <Route path="*" element={<GameSelectionPage />} />
                </Routes>
            </main>
            <StatusMessages />
        </div>
    );
}

export default App;
