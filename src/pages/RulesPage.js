import React from 'react';

const RulesPage = () => (
    <div className="page">
        <h1>How to play Asshole</h1>
        <p className="page-intro">
            Get rid of all your cards first to become President. The last player holding cards is the Asshole.
        </p>

        <div className="panel">
            <h2>Your turn</h2>
            <ul>
                <li>The player with the Ace of Spades goes first.</li>
                <li>Play one card, or several of the same rank.</li>
                <li>Match the number of cards on the pile, with the same rank or higher.</li>
                <li>Can't play, or don't want to? Pass. You can still play when your next turn comes.</li>
                <li>When nobody answers, the pile is cleared and whoever played last leads.</li>
            </ul>
            <p>From low to high: 4, 5, 6, 7, 8, 9, 10, J, Q, K, A. The 2s and 3s are special.</p>
        </div>

        <div className="panel">
            <h2>Special plays</h2>
            <dl className="rules-list">
                <dt>2</dt><dd>Clears the pile at any time. You lead next.</dd>
                <dt>Two 3s</dt><dd>Clears the pile at any time. You lead next.</dd>
                <dt>One 3</dt><dd>Stalls the pile. Anyone with a 3 can answer and take the lead. If nobody does, you go again.</dd>
                <dt>Same rank</dt><dd>Matching the rank on the pile skips the next player.</dd>
                <dt>Pair on pair</dt><dd>A pair on top of a pair of the same rank clears the pile.</dd>
                <dt>Bomb</dt><dd>If you hold every remaining card of the rank on the pile, play them out of turn to complete four of a kind and take the lead.</dd>
            </dl>
        </div>
    </div>
);

export default RulesPage;
