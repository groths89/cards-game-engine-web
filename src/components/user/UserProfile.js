import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../api';
import Avatar from '../common/Avatar';
import StatTiles from '../common/StatTiles';
import { levelOf } from '../layout/AppHeader';

const DEFAULT_PREFERENCES = { notifications: true, soundEnabled: true };

const UserProfile = () => {
    const { user, refreshSession } = useAuth();
    const [preferences, setPreferences] = useState({ ...DEFAULT_PREFERENCES, ...user?.preferences });
    const [status, setStatus] = useState('');

    // Stats change while you play, so fetch fresh ones when the page opens.
    useEffect(() => {
        refreshSession();
    }, [refreshSession]);

    if (!user) {
        return (
            <div className="page">
                <div className="panel page-empty">
                    <h1>Your profile</h1>
                    <p>Sign in or create an account to keep your stats and show up by name on the leaderboard.</p>
                </div>
            </div>
        );
    }

    const save = async () => {
        const result = await api.updatePreferences(preferences);
        setStatus(result.success ? 'Saved' : result.error);
    };

    const gamesIntoLevel = user.games_played % 5;
    const toggle = (key) => (event) => {
        setPreferences({ ...preferences, [key]: event.target.checked });
        setStatus('');
    };

    return (
        <div className="page">
            <div className="panel profile-card">
                <Avatar name={user.username} />
                <div>
                    <h1>{user.username}</h1>
                    <p>Level {levelOf(user)} · {5 - gamesIntoLevel} more {gamesIntoLevel === 4 ? 'game' : 'games'} to level up</p>
                    <div className="progress"><span style={{ width: `${gamesIntoLevel * 20}%` }} /></div>
                </div>
            </div>

            <StatTiles profile={user} />

            <div className="panel">
                <h2>Preferences</h2>
                <label className="setting">
                    <span>Notifications</span>
                    <input type="checkbox" className="switch" checked={preferences.notifications} onChange={toggle('notifications')} />
                </label>
                <label className="setting">
                    <span>Sound effects</span>
                    <input type="checkbox" className="switch" checked={preferences.soundEnabled} onChange={toggle('soundEnabled')} />
                </label>
                <div className="page-actions">
                    <button className="btn btn--play" onClick={save}>Save preferences</button>
                    <span role="status">{status}</span>
                </div>
            </div>
        </div>
    );
};

export default UserProfile;
