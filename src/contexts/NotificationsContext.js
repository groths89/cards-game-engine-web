import React, { createContext, useContext, useState } from 'react';

const NotificationsContext = createContext();

export const useNotifications = () => {
  const context = useContext(NotificationsContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationsProvider');
  }
  return context;
};

export const NotificationsProvider = ({ children }) => {
  // TODO: load these from the server once friends and invites exist there.
  const [friends, setFriends] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [friendRequests, setFriendRequests] = useState([]);

  const unreadCount = notifications.filter(n => !n.read).length + friendRequests.length;

  const markNotificationAsRead = (notificationId) => {
    setNotifications(prev => 
      prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
    );
  };

  const acceptFriendRequest = (requestId) => {
    const request = friendRequests.find(r => r.id === requestId);
    if (request) {
      // Add to friends list
      setFriends(prev => [...prev, {
        id: Date.now(),
        name: request.from,
        status: 'online',
        avatar: null,
        lastSeen: new Date()
      }]);
      
      // Remove from friend requests
      setFriendRequests(prev => prev.filter(r => r.id !== requestId));
      
      // Add notification
      setNotifications(prev => [...prev, {
        id: Date.now(),
        type: 'friend_accepted',
        from: 'System',
        message: `You are now friends with ${request.from}`,
        timestamp: new Date(),
        read: false
      }]);
    }
  };

  const declineFriendRequest = (requestId) => {
    setFriendRequests(prev => prev.filter(r => r.id !== requestId));
  };

  const sendGameInvite = (friendName, gameType, roomCode) => {
    console.log(`Sending game invite to ${friendName} for ${gameType} room ${roomCode}`);
  };

  return (
    <NotificationsContext.Provider value={{
      friends,
      notifications,
      friendRequests,
      unreadCount,
      markNotificationAsRead,
      acceptFriendRequest,
      declineFriendRequest,
      sendGameInvite
    }}>
      {children}
    </NotificationsContext.Provider>
  );
};