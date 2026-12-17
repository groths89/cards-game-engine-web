import React, { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faCopy, faCrown, faRightFromBracket, faTrash } from '@fortawesome/free-solid-svg-icons';
import { useGame } from '../contexts/GameContext';
import Avatar from './common/Avatar';
import GameChat from './game-ui/chat/GameChat';
import './GamePage.css';

const InviteButton = ({ gameType, roomCode }) => {
    const [copied, setCopied] = useState(false);

    const copy = async () => {
        const link = `${window.location.origin}/lobby/${gameType}?code=${roomCode}`;
        try {
            await navigator.clipboard.writeText(link);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            window.prompt('Copy this link to invite friends:', link);
        }
    };

    return (
        <button className="btn" onClick={copy}>
            <FontAwesomeIcon icon={copied ? faCheck : faCopy} /> {copied ? 'Link copied' : 'Copy invite link'}
        </button>
    );
};

const WaitingRoom = ({ game, gameType, playerId, isHost, isBusy, onStart }) => {
    const players = game.all_players_data;
    const missing = game.MIN_PLAYERS - players.length;

    return (
        <div className="game-overlay">
            <div className="panel waiting-room">
                <p>Room code</p>
                <h1 className="room-code">{game.room_code}</h1>
                <InviteButton gameType={gameType} roomCode={game.room_code} />

                <ul className="waiting-players">
                    {players.map((player) => (
                        <li key={player.id}>
                            <Avatar name={player.name} />
                            <span>{player.name}{player.id === playerId && ' (you)'}</span>
                            {player.id === game.host_id && <FontAwesomeIcon icon={faCrown} title="Host" className="crown" />}
                        </li>
                    ))}
                    {Array.from({ length: Math.max(0, missing) }, (_, i) => <li key={i} className="is-empty">Open seat</li>)}
                </ul>

                {isHost ? (
                    <button className="btn btn--play btn--large" disabled={missing > 0 || isBusy} onClick={onStart}>
                        {missing > 0 ? `Waiting for ${missing} more` : 'Start game'}
                    </button>
                ) : (
                    <p>{missing > 0 ? `Waiting for ${missing} more to join.` : 'Waiting for the host to start.'}</p>
                )}
            </div>
        </div>
    );
};

const Results = ({ game, playerId, isHost, isBusy, onStart, onLeave }) => {
    const ranked = [...game.all_players_data].sort((a, b) => a.rank - b.rank);

    return (
        <div className="game-overlay">
            <div className="panel results">
                <h1>{ranked[0].id === playerId ? 'You are the President!' : `${ranked[0].name} is the President!`}</h1>
                <ol>
                    {ranked.map((player) => (
                        <li key={player.id} className={player.id === playerId ? 'is-you' : ''}>
                            <span className="results-place">{player.rank}</span>
                            <Avatar name={player.name} />
                            <span className="results-name">{player.name}</span>
                            <span className="results-title">{player.rank_name}</span>
                        </li>
                    ))}
                </ol>
                <div className="results-actions">
                    {isHost
                        ? <button className="btn btn--play btn--large" disabled={isBusy} onClick={onStart}>Play again</button>
                        : <p>Waiting for the host to deal again.</p>}
                    <button className="btn btn--ghost" onClick={onLeave}>Leave</button>
                </div>
            </div>
        </div>
    );
};

// Everything the games share: the room bar, waiting room, results and chat. The board itself is `children`.
const GamePage = ({ children }) => {
    const { gameType, roomCode: urlCode } = useParams();
    const { socket, roomCode, playerId, gameState, isHost, isBusy, chatHistory, startGame, leaveRoom, deleteRoom } = useGame();
    const [isChatVisible, setIsChatVisible] = useState(false);

    // Opened from a link, or after leaving: offer to join instead.
    if (!roomCode || roomCode !== urlCode.toUpperCase()) {
        return <Navigate to={`/lobby/${gameType}?code=${urlCode}`} replace />;
    }
    if (!gameState) {
        return <p className="game-loading">Setting up the table…</p>;
    }

    const isOver = gameState.is_game_over;
    const isPlaying = gameState.game_started;

    const handleLeave = () => {
        if (!isPlaying || window.confirm('Leave the game? You will give up your hand.')) leaveRoom();
    };
    const handleDelete = () => {
        if (window.confirm('Close this room for everyone?')) deleteRoom();
    };

    return (
        <div className="game-page">
            {children}

            <div className="room-bar">
                <span className="room-chip">Room <strong>{roomCode}</strong></span>
                <button className="room-button" onClick={handleLeave} aria-label="Leave room" title="Leave room">
                    <FontAwesomeIcon icon={faRightFromBracket} />
                </button>
                {isHost && (
                    <button className="room-button" onClick={handleDelete} aria-label="Close room" title="Close room">
                        <FontAwesomeIcon icon={faTrash} />
                    </button>
                )}
            </div>

            {!isPlaying && !isOver && (
                <WaitingRoom game={gameState} gameType={gameType} playerId={playerId} isHost={isHost} isBusy={isBusy} onStart={startGame} />
            )}
            {isOver && (
                <Results game={gameState} playerId={playerId} isHost={isHost} isBusy={isBusy} onStart={startGame} onLeave={handleLeave} />
            )}

            <GameChat
                socket={socket}
                roomCode={roomCode}
                playerId={playerId}
                chatHistory={chatHistory}
                isVisible={isChatVisible}
                onToggle={() => setIsChatVisible((visible) => !visible)}
            />
        </div>
    );
};

export default GamePage;
