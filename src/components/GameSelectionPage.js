import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './GameSelectionPage.css';
import CardFan from './common/CardFan';
import LiveRooms from './common/LiveRooms';
import logo from '../assets/gregs-games-social-logo-v2.png';

function GameSelectionPage() {
    const navigate = useNavigate();
    const [code, setCode] = useState('');

    const joinWithCode = (event) => {
        event.preventDefault();
        navigate(`/lobby/asshole?code=${encodeURIComponent(code)}`);
    };

    return (
        <div className="home">
            <section className="hero">
                <div className="hero-text">
                    <h1>Card night,<br />wherever you are</h1>
                    <p>Deal in your friends and race to empty your hand. No download, no account needed.</p>
                    <div className="hero-actions">
                        <button className="btn btn--play btn--large" onClick={() => navigate('/lobby/asshole')}>Play</button>
                        <form className="hero-join" onSubmit={joinWithCode}>
                            <input
                                className="input input--code"
                                aria-label="Room code"
                                placeholder="Room code"
                                value={code}
                                maxLength={4}
                                onChange={(e) => setCode(e.target.value.toUpperCase())}
                            />
                            <button className="btn" disabled={code.trim().length !== 4}>Join</button>
                        </form>
                    </div>
                </div>
                <CardFan />
            </section>

            <section>
                <h2>Games</h2>
                <div className="game-tiles">
                    <button className="game-tile game-tile--asshole" onClick={() => navigate('/lobby/asshole')}>
                        <CardFan />
                        <span className="game-tile-text">
                            <strong>Asshole</strong>
                            <span>Also known as Presidents. First one out of cards rules the table. 4 to 10 players.</span>
                        </span>
                    </button>
                    <div className="game-tile game-tile--soon">
                        <img src={logo} alt="" />
                        <span className="game-tile-text">
                            <strong>More games</strong>
                            <span>Poker and party games are next on Greg's list.</span>
                        </span>
                        <span className="tag">Soon</span>
                    </div>
                </div>
            </section>

            <section>
                <h2>Open tables</h2>
                <LiveRooms />
            </section>
        </div>
    );
}

export default GameSelectionPage;
