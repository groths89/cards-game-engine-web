import React from 'react';
import { useNavigate } from 'react-router-dom';
import './LiveRooms.css';
import Avatar from './Avatar';
import { useGame } from '../../contexts/GameContext';

// Rooms on the server right now, the ones you can still join first.
const LiveRooms = ({ gameType }) => {
    const { lobbyRooms } = useGame();
    const navigate = useNavigate();

    const isOpen = (room) => !room.is_game_started && room.status !== 'GAME_OVER' && room.player_count < room.max_players;
    const rooms = lobbyRooms
        .filter((room) => !gameType || room.game_type === gameType)
        .sort((a, b) => isOpen(b) - isOpen(a));

    if (rooms.length === 0) {
        return <p className="live-rooms-empty">Nobody is playing right now. Create a room and share the code.</p>;
    }

    return (
        <ul className="live-rooms">
            {rooms.map((room) => (
                <li key={room.room_code} className="live-room">
                    <Avatar name={room.host_name} />
                    <span className="live-room-text">
                        <strong>{room.host_name}'s table</strong>
                        <small>{room.player_count} of {room.max_players} players</small>
                    </span>
                    {isOpen(room) ? (
                        <button
                            className="btn btn--play btn--small"
                            onClick={() => navigate(`/lobby/${room.game_type}?code=${room.room_code}`)}
                        >
                            Join
                        </button>
                    ) : (
                        <span className="tag tag--live">{room.is_game_started ? 'Playing' : 'Closed'}</span>
                    )}
                </li>
            ))}
        </ul>
    );
};

export default LiveRooms;
