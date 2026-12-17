import React from 'react';
import useSettings from '../hooks/useSettings';

const SECTIONS = [
    {
        title: 'Table', items: [
            ['cardAnimations', 'Card animations'],
            ['showHints', 'Dim cards you cannot play'],
        ],
    },
    {
        title: 'Audio', items: [
            ['soundEffects', 'Sound effects', true],
            ['backgroundMusic', 'Background music', true],
        ],
    },
    {
        title: 'Notifications', items: [
            ['turnNotifications', 'When it is your turn', true],
            ['chatNotifications', 'New chat messages', true],
        ],
    },
];

const SettingsPage = () => {
    const { settings, change, reset } = useSettings();

    return (
        <div className="page">
            <h1>Settings</h1>
            {SECTIONS.map((section) => (
                <div key={section.title} className="panel">
                    <h2>{section.title}</h2>
                    {section.items.map(([key, label, isSoon]) => (
                        <label key={key} className={`setting ${isSoon ? 'setting--soon' : ''}`}>
                            <span>{label} {isSoon && <span className="tag">Soon</span>}</span>
                            <input
                                type="checkbox"
                                className="switch"
                                disabled={isSoon}
                                checked={!isSoon && settings[key]}
                                onChange={(event) => change(key, event.target.checked)}
                            />
                        </label>
                    ))}
                </div>
            ))}
            <div className="page-actions">
                <button className="btn btn--ghost" onClick={reset}>Reset to defaults</button>
            </div>
        </div>
    );
};

export default SettingsPage;
