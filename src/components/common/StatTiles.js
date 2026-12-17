import React from 'react';

const StatTiles = ({ profile }) => (
    <dl className="stat-tiles">
        <div className="panel"><dt>Games played</dt><dd>{profile?.games_played ?? 0}</dd></div>
        <div className="panel"><dt>Times President</dt><dd>{profile?.games_won ?? 0}</dd></div>
        <div className="panel"><dt>Win rate</dt><dd>{profile?.win_rate ?? 0}%</dd></div>
    </dl>
);

export default StatTiles;
