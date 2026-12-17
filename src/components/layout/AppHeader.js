import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
    faBars, faBell, faBolt, faBook, faCaretDown, faChartLine, faCheck, faCog, faDiceD6, faGamepad,
    faGlobe, faHandPaper, faKey, faQuestionCircle, faSignOutAlt, faTimes, faTrophy, faUser, faUsers,
} from '@fortawesome/free-solid-svg-icons';
import './AppHeader.css';
import logo from '../../assets/gregs-games-social-logo-v3.png';
import { useAuth } from '../../contexts/AuthContext';
import { useGame } from '../../contexts/GameContext';
import { useNotifications } from '../../contexts/NotificationsContext';
import Avatar from '../common/Avatar';
import LoginModal from '../auth/LoginModal';

// Entries without a link are still to come.
const MENUS = [
    {
        id: 'games', label: 'Games', items: [
            { title: 'Asshole', text: 'Shed your cards, become President', icon: faHandPaper, to: '/lobby/asshole' },
            { title: 'Poker', text: "Texas Hold'em cash games and tournaments", icon: faDiceD6 },
            { title: 'Party games', text: 'Quick games for groups of friends', icon: faUsers },
            { title: 'Speed rounds', text: 'Fast games, quick matchmaking', icon: faBolt },
        ],
    },
    {
        id: 'singleplayer', label: 'Singleplayer', items: [
            { title: 'Practice', text: 'Sharpen up against AI opponents', icon: faGamepad },
            { title: 'Daily challenges', text: 'A new card challenge every day', icon: faCheck },
        ],
    },
    {
        id: 'party', label: 'Party', items: [
            { title: 'Create party', text: 'Start a game with friends', icon: faUsers, to: '/lobby/asshole' },
            { title: 'Join with code', text: 'Enter a room code', icon: faKey, to: '/lobby/asshole?tab=join' },
        ],
    },
    {
        id: 'more', label: 'More', items: [
            { title: 'Leaderboards', text: 'See who wins the most', icon: faTrophy, to: '/leaderboards' },
            { title: 'Statistics', text: 'Your games and win rate', icon: faChartLine, to: '/statistics' },
            { title: 'Rules', text: 'Learn how to play', icon: faBook, to: '/rules' },
            { title: 'Settings', text: 'Cards, hints and sound', icon: faCog, to: '/settings' },
            { title: 'Tournaments', text: 'Organized competitions', icon: faGlobe },
            { title: 'Help & support', text: 'Get in touch', icon: faQuestionCircle },
        ],
    },
];

export const levelOf = (user) => Math.floor((user?.games_played || 0) / 5) + 1;

const MenuItem = ({ item }) => {
    const content = (
        <>
            <span className="menu-item-icon"><FontAwesomeIcon icon={item.icon} /></span>
            <span className="menu-item-text">
                <strong>{item.title}</strong>
                <small>{item.text}</small>
            </span>
            {!item.to && <span className="tag">Soon</span>}
        </>
    );
    return item.to
        ? <Link to={item.to} className="menu-item">{content}</Link>
        : <span className="menu-item menu-item--soon">{content}</span>;
};

const NotificationsPanel = () => {
    const { friends, notifications, friendRequests, acceptFriendRequest, declineFriendRequest } = useNotifications();
    const isEmpty = !friends.length && !notifications.length && !friendRequests.length;

    return (
        <div className="dropdown dropdown--right notifications">
            <h3>Friends &amp; notifications</h3>
            {isEmpty && (
                <p className="notifications-empty">
                    Nothing here yet. Friends and invites are on the way. For now, share a room code to play together.
                </p>
            )}
            {friendRequests.map((request) => (
                <div key={request.id} className="notification">
                    <Avatar name={request.from} />
                    <span><strong>{request.from}</strong> wants to be friends</span>
                    <button className="btn btn--play btn--small" onClick={() => acceptFriendRequest(request.id)}>Accept</button>
                    <button className="btn btn--ghost btn--small" onClick={() => declineFriendRequest(request.id)}>Decline</button>
                </div>
            ))}
            {notifications.map((item) => (
                <div key={item.id} className="notification">
                    <Avatar name={item.from} />
                    <span><strong>{item.from}</strong> {item.message}</span>
                </div>
            ))}
            {friends.map((friend) => (
                <div key={friend.id} className="notification">
                    <Avatar name={friend.name} />
                    <span><strong>{friend.name}</strong> {friend.status}</span>
                </div>
            ))}
        </div>
    );
};

const AppHeader = () => {
    const { user, logout } = useAuth();
    const { roomCode, gameState } = useGame();
    const { unreadCount } = useNotifications();
    const location = useLocation();

    const [openMenu, setOpenMenu] = useState(null);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isLoginOpen, setIsLoginOpen] = useState(false);
    const headerRef = useRef(null);

    const toggle = (id) => setOpenMenu((current) => (current === id ? null : id));

    useEffect(() => {
        setOpenMenu(null);
        setIsMobileMenuOpen(false);
    }, [location]);

    useEffect(() => {
        const onPointerDown = (event) => {
            if (!headerRef.current?.contains(event.target)) setOpenMenu(null);
        };
        const onKeyDown = (event) => {
            if (event.key === 'Escape') {
                setOpenMenu(null);
                setIsMobileMenuOpen(false);
            }
        };
        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, []);

    useEffect(() => {
        document.body.classList.toggle('mobile-menu-open', isMobileMenuOpen);
        return () => document.body.classList.remove('mobile-menu-open');
    }, [isMobileMenuOpen]);

    const gamePath = roomCode && gameState ? `/game/${gameState.game_type}/${roomCode}` : null;
    const canReturnToGame = gamePath && location.pathname !== gamePath;

    const handleLogout = async () => {
        if (roomCode && !window.confirm('Signing out will also take you out of your current game. Sign out?')) return;
        await logout();
        setOpenMenu(null);
    };

    return (
        <header className="app-header" ref={headerRef}>
            <button
                className="header-icon menu-button"
                aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={isMobileMenuOpen}
                onClick={() => setIsMobileMenuOpen((open) => !open)}
            >
                <FontAwesomeIcon icon={isMobileMenuOpen ? faTimes : faBars} />
            </button>

            <Link to="/" className="brand">
                <span className="brand-mark"><img src={logo} alt="" /></span>
                <span className="brand-name">Greg's Games</span>
            </Link>

            <nav className={`main-nav ${isMobileMenuOpen ? 'main-nav--open' : ''}`} aria-label="Main">
                {MENUS.map((menu) => (
                    <div key={menu.id} className="nav-menu">
                        <button
                            className={`nav-button ${openMenu === menu.id ? 'nav-button--open' : ''}`}
                            aria-expanded={openMenu === menu.id}
                            onClick={() => toggle(menu.id)}
                        >
                            {menu.label} <FontAwesomeIcon icon={faCaretDown} />
                        </button>
                        <div className={`dropdown ${openMenu === menu.id ? 'dropdown--open' : ''}`}>
                            <h3 className="dropdown-title">{menu.label}</h3>
                            {menu.items.map((item) => <MenuItem key={item.title} item={item} />)}
                        </div>
                    </div>
                ))}
            </nav>

            <div className="header-right">
                {canReturnToGame && <Link to={gamePath} className="btn btn--play btn--small">Back to game</Link>}

                <div className="nav-menu nav-menu--always">
                    <button
                        className="header-icon"
                        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
                        aria-expanded={openMenu === 'notifications'}
                        onClick={() => toggle('notifications')}
                    >
                        <FontAwesomeIcon icon={faBell} />
                        {unreadCount > 0 && <span className="badge">{unreadCount}</span>}
                    </button>
                    {openMenu === 'notifications' && <NotificationsPanel />}
                </div>

                {user ? (
                    <div className="nav-menu nav-menu--always">
                        <button className="profile-button" aria-expanded={openMenu === 'profile'} onClick={() => toggle('profile')}>
                            <span className="profile-button-text">
                                <strong>{user.username}</strong>
                                <small>Level {levelOf(user)}</small>
                            </span>
                            <Avatar name={user.username} />
                        </button>
                        {openMenu === 'profile' && (
                            <div className="dropdown dropdown--right dropdown--open">
                                <MenuItem item={{ title: 'Profile', text: 'Your stats and preferences', icon: faUser, to: '/profile' }} />
                                <button className="menu-item" onClick={handleLogout}>
                                    <span className="menu-item-icon"><FontAwesomeIcon icon={faSignOutAlt} /></span>
                                    <span className="menu-item-text"><strong>Sign out</strong></span>
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    <button className="btn btn--small" onClick={() => setIsLoginOpen(true)}>Sign In</button>
                )}
            </div>

            <LoginModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
        </header>
    );
};

export default AppHeader;
