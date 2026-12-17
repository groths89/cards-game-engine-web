import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useGame } from '../../../contexts/GameContext';
import useSettings from '../../../hooks/useSettings';
import Avatar from '../../common/Avatar';
import { cardKey, interruptAnswer, playableCards, sortHand } from '../../game-ui/table/rules';
import Table2D from '../../game-ui/table/Table2D';
import './AssholeGamePage.css';

// Three.js is large, so only download it once somebody sits down at a table.
const Table3D = lazy(() => import('../../game-ui/table/Table3D'));

const RANK_NAMES = { 11: 'Jack', 12: 'Queen', 13: 'King', 14: 'Ace' };
const rankName = (rank) => RANK_NAMES[rank] || String(rank);
const NONE = new Set();

const InterruptPrompt = ({ game, answer, isBusy, onAnswer }) => {
    // The bar empties over however long the server says is left.
    const [secondsLeft] = useState(game.interrupt_seconds_left);
    const isThree = game.interrupt_type === 'three_play';

    return (
        <div className="interrupt" role="alertdialog" aria-labelledby="interrupt-title">
            <h2 id="interrupt-title">{isThree ? 'Answer the 3?' : `Bomb the ${rankName(game.interrupt_rank)}s?`}</h2>
            <p>{isThree
                ? 'Play your 3 to clear the pile and take the lead.'
                : `Play your ${answer.length === 1 ? 'card' : `${answer.length} cards`} to complete all four and take the lead.`}
            </p>
            <div className="interrupt-timer"><span style={{ animationDuration: `${secondsLeft}s` }} /></div>
            <div className="interrupt-actions">
                <button className="btn btn--danger btn--large" disabled={isBusy} onClick={() => onAnswer(answer)}>
                    {isThree ? 'Play my 3' : 'Bomb it'}
                </button>
                <button className="btn btn--ghost" disabled={isBusy} onClick={() => onAnswer(null)}>Let it go</button>
            </div>
        </div>
    );
};

const AssholeGamePage = () => {
    const { playerId, gameState, isBusy, playCards, passTurn, submitInterruptBid } = useGame();
    const { settings } = useSettings();
    const [selection, setSelection] = useState(NONE);
    const [isFlat, setIsFlat] = useState(false);

    const hand = useMemo(() => sortHand(gameState?.your_hand || []), [gameState]);
    const isPlaying = !!gameState?.game_started;
    const isMyTurn = isPlaying && gameState.current_turn_player_id === playerId && !gameState.interrupt_active;
    const answer = isPlaying ? interruptAnswer(gameState, playerId) : null;

    // Forget selected cards once they have left your hand.
    useEffect(() => {
        setSelection((current) => {
            const held = new Set(hand.map(cardKey));
            const kept = [...current].filter((key) => held.has(key));
            return kept.length === current.size ? current : new Set(kept);
        });
    }, [hand]);

    // Only cards of one rank can be played together, so picking another rank starts over.
    const handleCardClick = useCallback((key) => {
        setSelection((current) => {
            const next = new Set(current);
            if (next.delete(key)) return next;
            const rank = key.slice(0, -1);
            const isSameRank = [...current].every((other) => other.slice(0, -1) === rank);
            return isSameRank ? next.add(key) : new Set([key]);
        });
    }, []);

    const tableState = useMemo(() => gameState && {
        players: gameState.all_players_data,
        myId: playerId,
        hand,
        pile: gameState.pile,
        selected: selection,
        playable: isMyTurn && settings.showHints ? playableCards(gameState) : null,
        turnId: isPlaying ? gameState.current_turn_player_id : null,
        lastAction: gameState.last_action,
    }, [gameState, playerId, hand, selection, isMyTurn, isPlaying, settings.showHints]);

    const switchToFlatTable = useCallback(() => setIsFlat(true), []);

    if (!gameState) return null;

    const animate = settings.cardAnimations && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const selectedCards = hand.filter((card) => selection.has(cardKey(card)));
    const { pile, current_play_rank: pileRank, current_play_count: pileCount } = gameState;

    const renderTag = (player) => (
        <div className={`player-tag ${player.id === gameState.current_turn_player_id ? 'player-tag--turn' : ''} ${player.is_connected ? '' : 'player-tag--away'}`}>
            <Avatar name={player.name} />
            <span className="player-tag-text">
                <strong>{player.name}</strong>
                {isPlaying && (
                    <small>{player.rank_name
                        || (!player.is_connected && 'Reconnecting')
                        || `${player.hand_size} ${player.hand_size === 1 ? 'card' : 'cards'}`}
                    </small>
                )}
            </span>
        </div>
    );

    const tableProps = { state: tableState, onCardClick: handleCardClick, renderTag };

    return (
        <div className="asshole-board">
            {isFlat ? <Table2D {...tableProps} /> : (
                <Suspense fallback={<p className="game-loading">Setting up the table…</p>}>
                    <Table3D {...tableProps} animate={animate} onUnsupported={switchToFlatTable} />
                </Suspense>
            )}

            {isPlaying && (
                <>
                    <div className="game-status" role="status" aria-live="polite">
                        <strong>{isMyTurn ? 'Your turn' : gameState.game_message}</strong>
                        <span>
                            {isMyTurn && gameState.game_message}
                            {isMyTurn && pile.length > 0 && ' '}
                            {pile.length > 0 && `On the pile: ${pileCount === 1 ? rankName(pileRank) : `${pileCount} ${rankName(pileRank)}s`}`}
                        </span>
                    </div>

                    {/* The cards are drawn on a canvas, so this is how keyboards and screen readers reach them. */}
                    {!isFlat && (
                        <div className="sr-only" role="group" aria-label="Your hand">
                            {hand.map((card) => (
                                <button
                                    key={cardKey(card)}
                                    aria-pressed={selection.has(cardKey(card))}
                                    onClick={() => handleCardClick(cardKey(card))}
                                >
                                    {card.full_name}
                                </button>
                            ))}
                        </div>
                    )}

                    {answer ? (
                        <InterruptPrompt
                            key={`${gameState.last_action?.seq}`}
                            game={gameState}
                            answer={answer}
                            isBusy={isBusy}
                            onAnswer={submitInterruptBid}
                        />
                    ) : isMyTurn && (
                        <div className="turn-actions">
                            <button className="btn btn--ghost btn--large" disabled={isBusy || pile.length === 0} onClick={passTurn}>
                                Pass
                            </button>
                            <button
                                className="btn btn--play btn--large"
                                disabled={isBusy || selectedCards.length === 0}
                                onClick={() => playCards(selectedCards)}
                            >
                                {selectedCards.length > 1 ? `Play ${selectedCards.length} cards` : 'Play card'}
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default AssholeGamePage;
