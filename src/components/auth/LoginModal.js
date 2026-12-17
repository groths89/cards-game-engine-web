import React, { useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEye, faEyeSlash, faTimes } from '@fortawesome/free-solid-svg-icons';
import { useAuth } from '../../contexts/AuthContext';
import './LoginModal.css';

const EMPTY = { username: '', login: '', password: '' };

const LoginModal = ({ isOpen, onClose }) => {
    const { login, register } = useAuth();
    const dialogRef = useRef(null);
    const [mode, setMode] = useState('login');
    const [form, setForm] = useState(EMPTY);
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const isSignup = mode === 'signup';

    // A native dialog keeps focus inside, closes on Escape and dims the page.
    useEffect(() => {
        const dialog = dialogRef.current;
        if (isOpen && !dialog.open) {
            setMode('login');
            setError('');
            dialog.showModal();
        }
        if (!isOpen && dialog.open) dialog.close();
    }, [isOpen]);

    const update = (event) => {
        setForm({ ...form, [event.target.name]: event.target.value });
        setError('');
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setLoading(true);
        const result = isSignup
            ? await register(form.username, form.login, form.password)
            : await login(form.login, form.password);
        setLoading(false);
        if (result.success) {
            setForm(EMPTY);
            onClose();
        } else {
            setError(result.error);
        }
    };

    return (
        <dialog
            ref={dialogRef}
            className="login-modal"
            aria-labelledby="login-title"
            onClose={onClose}
            onClick={(event) => event.target === dialogRef.current && onClose()}
        >
            {isOpen && (
                <div className="login-modal-body">
                    <button className="login-close" onClick={onClose} aria-label="Close">
                        <FontAwesomeIcon icon={faTimes} />
                    </button>
                    <h2 id="login-title">{isSignup ? 'Create your account' : 'Welcome back'}</h2>
                    <p>{isSignup ? 'Keep your stats and climb the leaderboard.' : 'Sign in to pick up where you left off.'}</p>

                    <form onSubmit={handleSubmit}>
                        {isSignup && (
                            <label className="field">
                                Username
                                <input className="input" name="username" autoComplete="username" maxLength={20}
                                    value={form.username} onChange={update} required />
                            </label>
                        )}
                        <label className="field">
                            {isSignup ? 'Email' : 'Email or username'}
                            <input className="input" name="login" type={isSignup ? 'email' : 'text'}
                                autoComplete={isSignup ? 'email' : 'username'}
                                value={form.login} onChange={update} required />
                        </label>
                        <div className="field">
                            <label htmlFor="login-password">Password{isSignup && ' (at least 8 characters)'}</label>
                            <span className="password-field">
                                <input className="input" id="login-password" name="password"
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete={isSignup ? 'new-password' : 'current-password'}
                                    minLength={isSignup ? 8 : undefined}
                                    value={form.password} onChange={update} required />
                                <button type="button" onClick={() => setShowPassword(!showPassword)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}>
                                    <FontAwesomeIcon icon={showPassword ? faEyeSlash : faEye} />
                                </button>
                            </span>
                        </div>
                        {error && <p className="form-error" role="alert">{error}</p>}
                        <button className="btn btn--play btn--large" disabled={loading}>
                            {isSignup ? 'Create account' : 'Sign in'}
                        </button>
                    </form>

                    <p className="login-switch">
                        {isSignup ? 'Already have an account?' : 'New here?'}{' '}
                        <button onClick={() => { setMode(isSignup ? 'login' : 'signup'); setError(''); }}>
                            {isSignup ? 'Sign in' : 'Create an account'}
                        </button>
                    </p>
                </div>
            )}
        </dialog>
    );
};

export default LoginModal;
