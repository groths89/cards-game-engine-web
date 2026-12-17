import React from 'react';
import './CardFan.css';
import jack from '../../assets/jack-face-card.jpg';
import queen from '../../assets/queen-face-card.jpg';
import king from '../../assets/king-face-card.jpg';

const CARDS = [
    { rank: 'J', suit: '♣', image: jack },
    { rank: 'Q', suit: '♥', image: queen, red: true },
    { rank: 'K', suit: '♠', image: king },
];

// Decorative fan of the three face cards.
const CardFan = () => (
    <div className="card-fan" aria-hidden="true">
        {CARDS.map(({ rank, suit, image, red }) => (
            <div key={rank} className={`fan-card ${red ? 'fan-card--red' : ''}`}>
                <span className="fan-card-corner">{rank}<br />{suit}</span>
                <img src={image} alt="" />
            </div>
        ))}
    </div>
);

export default CardFan;
