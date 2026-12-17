import React from 'react';
import Card from '../cards/Card';
import Hand from '../hands/Hand';
import { cardKey } from './rules';

// Plain version of the table for browsers without WebGL.
const Table2D = ({ state, onCardClick, renderTag }) => {
    const selectedCards = state.hand.filter((card) => state.selected.has(cardKey(card)));
    return (
        <div className="table2d">
            <div className="table2d-players">
                {state.players.filter((player) => player.id !== state.myId).map((player) => (
                    <React.Fragment key={player.id}>{renderTag(player)}</React.Fragment>
                ))}
            </div>
            <div className="table2d-pile">
                {state.pile.slice(-4).map((card) => <Card key={cardKey(card)} rank={card.rank} suit={card.suit} />)}
            </div>
            <Hand cards={state.hand} selectedCards={selectedCards} onCardClick={(card) => onCardClick(cardKey(card))} />
        </div>
    );
};

export default Table2D;
