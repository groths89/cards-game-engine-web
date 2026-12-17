import React, { useEffect, useState } from 'react';
import StatTiles from '../components/common/StatTiles';
import api from '../api';

const StatisticsPage = () => {
    const [profile, setProfile] = useState(null);
    const [games, setGames] = useState(null);

    useEffect(() => {
        api.getUserProfile().then((result) => setProfile(result.profile));
        api.getGameHistory().then((result) => setGames(result.games || []));
    }, []);

    return (
        <div className="page">
            <h1>Statistics</h1>
            <StatTiles profile={profile} />
            <h2>Recent games</h2>
            {games?.length === 0 && <p className="panel">You haven't finished a game yet.</p>}
            {games?.length > 0 && (
                <div className="panel table-panel">
                    <table>
                        <thead><tr><th>Date</th><th>Finished</th><th>Winner</th></tr></thead>
                        <tbody>
                            {games.map((game) => (
                                <tr key={game.game_id}>
                                    <td>{new Date(game.completed_at).toLocaleDateString()}</td>
                                    <td>{game.final_rank} of {game.total_players}</td>
                                    <td>{game.players[0]?.username}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default StatisticsPage;
