import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import AppHeader from '../layout/AppHeader';
import { AuthProvider } from '../../contexts/AuthContext';
import { GameProvider } from '../../contexts/GameContext';
import { NotificationsProvider } from '../../contexts/NotificationsContext';

jest.mock('socket.io-client', () => () => ({ on() {}, off() {}, emit() {}, connect() {}, disconnect() {} }));

const USER = { username: 'Greg', user_type: 'registered', games_played: 12, games_won: 3, win_rate: 25 };

const renderHeader = async (user) => {
  const session = { success: true, player_id: 'p1', room_code: null, user };
  global.fetch = jest.fn(async () => ({ json: async () => session }));
  render(
    <BrowserRouter>
      <AuthProvider>
        <GameProvider>
          <NotificationsProvider>
            <AppHeader />
          </NotificationsProvider>
        </GameProvider>
      </AuthProvider>
    </BrowserRouter>
  );
  await screen.findByText("Greg's Games");
};

beforeAll(() => {
  // jsdom has no dialog support
  HTMLDialogElement.prototype.showModal = function showModal() { this.open = true; };
  HTMLDialogElement.prototype.close = function close() { this.open = false; };
});

test('guests see Sign In, which opens the form', async () => {
  await renderHeader(null);
  fireEvent.click(screen.getByText('Sign In'));
  expect(screen.getByLabelText('Email or username')).toBeInTheDocument();
});

test('signed-in players see their name and level', async () => {
  await renderHeader(USER);
  expect(screen.getByText('Greg')).toBeInTheDocument();
  expect(screen.getByText('Level 3')).toBeInTheDocument();
  expect(screen.queryByText('Sign In')).not.toBeInTheDocument();
});

test('mobile menu button toggles menu', async () => {
  await renderHeader(null);
  fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
  expect(document.body).toHaveClass('mobile-menu-open');
  fireEvent.click(screen.getByRole('button', { name: 'Close menu' }));
  expect(document.body).not.toHaveClass('mobile-menu-open');
});
