// Small helpers for showing which moves are possible. The server makes the real decision.
export const cardKey = (card) => card.rank + card.suit;

const SUITS = 'CDHS';

// 2s and 3s go last: they are the special cards, not the lowest ones.
const strength = (card) => (card.numeric_rank <= 3 ? card.numeric_rank + 20 : card.numeric_rank);

export const sortHand = (cards) => [...cards].sort((a, b) =>
    strength(a) - strength(b) || SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit));

const sameRank = (cards, rank) => cards.filter((card) => card.numeric_rank === rank);

/** The cards you could play right now, as a Set of keys. */
export const playableCards = (game) => new Set(game.your_hand.filter(({ numeric_rank: rank }) => {
    if (rank <= 3 || game.pile.length === 0) return true;
    return rank >= game.current_play_rank && sameRank(game.your_hand, rank).length >= game.current_play_count;
}).map(cardKey));

/** The cards that would answer the open interrupt, or null if you have none or have already answered. */
export const interruptAnswer = (game, playerId) => {
    if (!game.interrupt_active || game.players_responded_to_interrupt.includes(playerId)) return null;
    const needed = game.interrupt_type === 'three_play' ? 1 : 4 - game.interrupt_initial_pile_count;
    const held = sameRank(game.your_hand, game.interrupt_rank);
    return held.length >= needed ? held.slice(0, needed) : null;
};
