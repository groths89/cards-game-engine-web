import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import './GameLobbyPage.css';
import CardFan from './common/CardFan';
import LiveRooms from './common/LiveRooms';
import { useAuth } from '../contexts/AuthContext';
import { useGame } from '../contexts/GameContext';

const GAME_NAMES = { asshole: 'Asshole' };
const NAME_KEY = 'player_name';

function GameLobbyPage() {
    const { gameType } = useParams();
    const [params] = useSearchParams();
    const { user } = useAuth();
    const { createNewRoom, joinExistingRoom, isBusy } = useGame();

    const linkedCode = (params.get('code') || '').toUpperCase().slice(0, 4);
    const [tab, setTab] = useState('create');
    const [code, setCode] = useState('');
    const [name, setName] = useState(() => user?.username || localStorage.getItem(NAME_KEY) || '');
    const [error, setError] = useState('');

    // Links such as /lobby/asshole?code=ABCD open the join form, filled in.
    useEffect(() => {
        setTab(linkedCode || params.get('tab') === 'join' ? 'join' : 'create');
        setCode(linkedCode);
    }, [linkedCode, params]);

    useEffect(() => setError(''), [tab, code]);

    useEffect(() => {
        if (user) setName(user.username);
    }, [user]);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');
        localStorage.setItem(NAME_KEY, name.trim());
        const result = tab === 'create'
            ? await createNewRoom(gameType, name.trim())
            : await joinExistingRoom(code.trim(), name.trim());
        if (!result.success) setError(result.error);
    };

    return (
        <div className="lobby">
            <section className="lobby-main">
                <div className="panel lobby-form">
                    <h1>{GAME_NAMES[gameType] || 'Game'}</h1>
                    <div className="tabs" role="tablist">
                        <button role="tab" aria-selected={tab === 'create'} onClick={() => setTab('create')}>Create room</button>
                        <button role="tab" aria-selected={tab === 'join'} onClick={() => setTab('join')}>Join room</button>
                    </div>

                    <form onSubmit={handleSubmit}>
                        {tab === 'join' && (
                            <label className="field">
                                Room code
                                <input
                                    className="input input--code"
                                    value={code}
                                    maxLength={4}
                                    autoComplete="off"
                                    placeholder="4 characters"
                                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                                    required
                                />
                            </label>
                        )}
                        <label className="field">
                            Your name
                            <input
                                className="input"
                                value={name}
                                maxLength={20}
                                placeholder="What should we call you?"
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </label>
                        {error && <p className="form-error" role="alert">{error}</p>}
                        <button
                            className="btn btn--play btn--large"
                            disabled={isBusy || !name.trim() || (tab === 'join' && code.trim().length !== 4)}
                        >
                            {tab === 'create' ? 'Create room' : 'Join room'}
                        </button>
                    </form>
                </div>
                <CardFan />
            </section>

            <section>
                <h2>Open tables</h2>
                <LiveRooms gameType={gameType} />
            </section>
        </div>
    );
}

export default GameLobbyPage;
