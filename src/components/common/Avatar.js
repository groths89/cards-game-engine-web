import React from 'react';

// Picks a steady color from a name so each player keeps theirs.
const hueOf = (name) => [...name].reduce((hue, char) => (hue * 31 + char.charCodeAt(0)) % 360, 7);

const Avatar = ({ name = '?' }) => (
    <span className="avatar" style={{ '--hue': hueOf(name) }} aria-hidden="true">
        {name.charAt(0).toUpperCase() || '?'}
    </span>
);

export default Avatar;
