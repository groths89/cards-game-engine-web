import { cardKey, interruptAnswer, playableCards, sortHand } from './rules';

const RANKS = { J: 11, Q: 12, K: 13, A: 14 };
const hand = (text) => text.split(' ').map((c) => {
  const rank = c.slice(0, -1);
  return { rank, suit: c.slice(-1), numeric_rank: RANKS[rank] || Number(rank) };
});

test('sorts low to high with the special 2s and 3s last', () => {
  expect(sortHand(hand('2S AS 3H 10D 4C')).map(cardKey)).toEqual(['4C', '10D', 'AS', '2S', '3H']);
});

test('playable cards match the count and beat the rank, and 2s and 3s always work', () => {
  const game = { your_hand: hand('5S 5H 9S JS JH 2D 3D'), pile: hand('7S 7H'), current_play_rank: 7, current_play_count: 2 };
  expect([...playableCards(game)]).toEqual(['JS', 'JH', '2D', '3D']);
  expect(playableCards({ ...game, pile: [] }).size).toBe(7);
});

test('a bomb needs every missing card, and only one answer is allowed', () => {
  const game = {
    your_hand: hand('7S 7H 9D'), interrupt_active: true, interrupt_type: 'bomb_opportunity',
    interrupt_rank: 7, interrupt_initial_pile_count: 2, players_responded_to_interrupt: ['other'],
  };
  expect(interruptAnswer(game, 'me').map(cardKey)).toEqual(['7S', '7H']);
  expect(interruptAnswer({ ...game, interrupt_initial_pile_count: 1 }, 'me')).toBeNull();
  expect(interruptAnswer({ ...game, players_responded_to_interrupt: ['me'] }, 'me')).toBeNull();
});
