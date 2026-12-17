import React, { useEffect, useState } from 'react';
import Avatar from '../components/common/Avatar';
import { useAuth } from '../contexts/AuthContext';
import api from '../api';

const LeaderboardsPage = () => {
    const { playerId } = useAuth();
    const [result, setResult] = useState(null);

    useEffect(() => {
        api.getLeaderboard().then(setResult);
    }, []);

    return (
        <div className="page">
            <h1>Leaderboard</h1>
            {result && !result.success && <p className="form-error">{result.error}</p>}
            {result?.leaderboard?.length === 0 && (
                <p className="panel">No finished games yet. Win one and the top spot is yours.</p>
            )}
            {result?.leaderboard?.length > 0 && (
                <div className="panel table-panel">
                    <table>
                        <thead>
                            <tr><th>#</th><th>Player</th><th className="number">Wins</th><th className="number">Games</th><th className="number">Win rate</th></tr>
                        </thead>
                        <tbody>
                            {result.leaderboard.map((player, index) => (
                                <tr key={player.user_id} className={player.user_id === playerId ? 'is-you' : ''}>
                                    <td className={`place place--${index + 1}`}>{index + 1}</td>
                                    <td><span className="player-cell"><Avatar name={player.username} />{player.username}</span></td>
                                    <td className="number">{player.games_won}</td>
                                    <td className="number">{player.games_played}</td>
                                    <td className="number">{player.win_rate}%</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default LeaderboardsPage;
