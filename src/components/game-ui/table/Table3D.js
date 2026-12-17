import React, { useEffect, useRef, useState } from 'react';
import { TableScene } from './TableScene';

const Table3D = ({ state, animate, onCardClick, onUnsupported, renderTag }) => {
    const canvasRef = useRef(null);
    const sceneRef = useRef(null);
    const [tags, setTags] = useState({});

    // The scene lives as long as the component, so it reads the latest handler from here.
    const onCardClickRef = useRef(onCardClick);
    onCardClickRef.current = onCardClick;

    useEffect(() => {
        // React reuses the element in development's double mount, but a canvas can't be
        // used again once its renderer is disposed, so each scene gets its own.
        const canvas = document.createElement('canvas');
        canvas.setAttribute('aria-hidden', 'true');
        canvasRef.current.appendChild(canvas);
        try {
            sceneRef.current = new TableScene(canvas, {
                onCardClick: (key) => onCardClickRef.current(key),
                onLayout: setTags,
            });
        } catch (error) {
            console.warn('3D table unavailable, using the flat one.', error);
            canvas.remove();
            onUnsupported();
            return undefined;
        }
        return () => {
            sceneRef.current.dispose();
            sceneRef.current = null;
            canvas.remove();
        };
    }, [onUnsupported]);

    useEffect(() => {
        sceneRef.current?.update(state, { animate });
    }, [state, animate]);

    return (
        <div className="table3d">
            <div className="table3d-canvas" ref={canvasRef} />
            {state.players.map((player) => tags[player.id] && (
                <div
                    key={player.id}
                    className="table3d-tag"
                    style={{ left: tags[player.id].x, top: tags[player.id].y }}
                >
                    {renderTag(player)}
                </div>
            ))}
        </div>
    );
};

export default Table3D;
