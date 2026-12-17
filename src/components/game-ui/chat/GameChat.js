import React, { useState, useRef, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
    faPaperPlane, 
    faMicrophone, 
    faMicrophoneSlash,
    faVolumeUp,
    faVolumeMute,
    faComments,
    faTimes
} from '@fortawesome/free-solid-svg-icons';
import './GameChat.css';
import VoiceChatOverlay from '../voice/VoiceChatOverlay.js';

const GameChat = ({ 
    socket, 
    roomCode, 
    playerId,
    chatHistory, 
    isVisible,
    onToggle
}) => {
    const [message, setMessage] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [typingUsers, setTypingUsers] = useState([]);
    const [isVoiceChatEnabled, setIsVoiceChatEnabled] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [isDeafened, setIsDeafened] = useState(false);
    const [voiceUsers, setVoiceUsers] = useState([]);
    
    const messagesEndRef = useRef(null);
    const typingTimeoutRef = useRef(null);
    const localStreamRef = useRef(null);
    const peerConnectionsRef = useRef({});

    const audioContextRef = useRef(null);
    const analyserNodeRef = useRef(null);
    const microphoneInputNodeRef = useRef(null);
    const speakingTimeoutRef = useRef(null);
    const isSpeakingStateRef = useRef(false);

    const [readCount, setReadCount] = useState(0);
    const unreadCount = Math.max(0, chatHistory.length - readCount);

    useEffect(() => {
        if (isVisible) {
            setReadCount(chatHistory.length);
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [chatHistory, isVisible]);

    useEffect(() => {
        if (socket) {
            socket.on('typing_indicator', handleTypingIndicator);
            
            socket.on('voice_users_update', (users) => {
                setVoiceUsers(users);
            });
            
            return () => {
                socket.off('typing_indicator', handleTypingIndicator);
                socket.off('voice_users_update');

                if (audioContextRef.current) {
                    audioContextRef.current.close();
                    audioContextRef.current = null;
                }

                if (speakingTimeoutRef.current) {
                    clearTimeout(speakingTimeoutRef.current);
                }
            };
        }
    }, [socket, roomCode]);

    const handleTypingIndicator = (data) => {
        if (data.is_typing) {
            setTypingUsers(prev => [...prev.filter(u => u !== data.sender), data.sender]);
        } else {
            setTypingUsers(prev => prev.filter(u => u !== data.sender));
        }
    };

    const handleInputChange = (e) => {
        setMessage(e.target.value);
        
        if (!isTyping && e.target.value.length > 0) {
            setIsTyping(true);
            socket?.emit('typing_indicator', {
                room_code: roomCode,
                is_typing: true
            });
        }

        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => {
            setIsTyping(false);
            socket?.emit('typing_indicator', {
                room_code: roomCode,
                is_typing: false
            });
        }, 1000);
    };

    const sendMessage = (e) => {
        e.preventDefault();
        if (message.trim() && socket && roomCode) {
            socket.emit('send_chat_message', {
                message: message.trim(),
                room_code: roomCode
            });
            setMessage('');
            setIsTyping(false);
            socket.emit('typing_indicator', {
                room_code: roomCode,
                is_typing: false
            });
        }
    };

    const processAudioStream = () => {
        if (!localStreamRef.current) {
            console.warn("No local audio stream available for speaking detection.");
            return;
        }

        if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
            microphoneInputNodeRef.current = audioContextRef.current.createMediaStreamSource(localStreamRef.current);
            analyserNodeRef.current = audioContextRef.current.createAnalyser();
            analyserNodeRef.current.fftSize = 256;
            microphoneInputNodeRef.current.connect(analyserNodeRef.current);
        }

        const bufferLength = analyserNodeRef.current.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        const speakingThreshold = 10;
        const silenceThreshold = 5;
        const speakingDebounceMs = 200;
        const silenceDebounceMs = 500;

        const detectSpeaking = () => {
            if (!analyserNodeRef.current || !audioContextRef.current || audioContextRef.current.state === 'closed') {
                return;
            }

            analyserNodeRef.current.getByteFrequencyData(dataArray);
            let sum = 0;
            for (let i = 0; i < bufferLength; i++) {
                sum += dataArray[i];
            }
            const average = sum / bufferLength;

            const isAudioActive = average > speakingThreshold;
            
            if (isAudioActive && !isSpeakingStateRef.current) {
                if (!speakingTimeoutRef.current) {
                    speakingTimeoutRef.current = setTimeout(() => {
                        isSpeakingStateRef.current = true;
                        socket?.emit('user_speaking', { room_code: roomCode, is_speaking: true });
                        speakingTimeoutRef.current = null;
                    }, speakingDebounceMs);
                }
            } else if (!isAudioActive && isSpeakingStateRef.current) {
                if (!speakingTimeoutRef.current) {
                    speakingTimeoutRef.current = setTimeout(() => {
                        isSpeakingStateRef.current = false;
                        socket?.emit('user_speaking', { room_code: roomCode, is_speaking: false });
                        speakingTimeoutRef.current = null;
                    }, silenceDebounceMs);
                }
            } else if (isAudioActive && isSpeakingStateRef.current) {
                if (speakingTimeoutRef.current) {
                    clearTimeout(speakingTimeoutRef.current);
                    speakingTimeoutRef.current = null;
                }
            } else if (!isAudioActive && !isSpeakingStateRef.current) {
                 if (speakingTimeoutRef.current) {
                    clearTimeout(speakingTimeoutRef.current);
                    speakingTimeoutRef.current = null;
                }
            }

            requestAnimationFrame(detectSpeaking);
        };

        detectSpeaking();
    };

    const initVoiceChat = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            localStreamRef.current = stream;
            setIsVoiceChatEnabled(true); 

            socket?.emit('join_voice_chat', { room_code: roomCode });

            processAudioStream();
        } catch (error) {
            console.error('Error accessing microphone:', error); // This is for getUserMedia errors
            alert('Could not access microphone. Please check permissions.');
        }
    };

    const leaveVoiceChat = () => {
        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach(track => track.stop());
            localStreamRef.current = null;

            if (audioContextRef.current) {
                audioContextRef.current.close();
                audioContextRef.current = null;
            }

            if (analyserNodeRef.current) analyserNodeRef.current = null;
            if (microphoneInputNodeRef.current) microphoneInputNodeRef.current = null;
            if (speakingTimeoutRef.current) {
                clearTimeout(speakingTimeoutRef.current);
                speakingTimeoutRef.current = null;
            }

            if (isSpeakingStateRef.current) {
                socket?.emit('user_speaking', { room_code: roomCode, is_speaking: false });
                isSpeakingStateRef.current = false;
            }
        }
        
        Object.values(peerConnectionsRef.current).forEach(pc => pc.close());
        peerConnectionsRef.current = {};
        
        setIsVoiceChatEnabled(false);
        setIsMuted(false);
        socket?.emit('leave_voice_chat', { room_code: roomCode });
    };

    const toggleMute = () => {
        if (localStreamRef.current) {
            const audioTrack = localStreamRef.current.getAudioTracks()[0];
            if (audioTrack) {
                audioTrack.enabled = !audioTrack.enabled;
                setIsMuted(!audioTrack.enabled);

                socket?.emit('toggle_mute_voice', {
                    room_code: roomCode
                });
            }
        }
    };

    const formatTime = (timestamp) => {
        return new Date(timestamp).toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
    };

    return (
        <>
            <VoiceChatOverlay
                voiceUsers={voiceUsers}
                currentUserId={playerId}
                socket={socket}
                roomCode={roomCode}
                isDeafened={isDeafened}
            />
            
            {!isVisible ? (
                <button 
                    className="chat-toggle-button"
                    aria-label="Open chat"
                    onClick={onToggle}
                >
                    <FontAwesomeIcon icon={faComments} />
                    {unreadCount > 0 && (
                        <span className="chat-notification-badge">{unreadCount}</span>
                    )}
                </button>
            ) : (
                <div className="game-chat">
                    <div className="chat-header">
                        <div className="chat-title">
                            <FontAwesomeIcon icon={faComments} />
                            <span>Chat</span>
                        </div>
                        <div className="chat-controls">
                            {!isVoiceChatEnabled ? (
                                <button 
                                    className="voice-chat-button"
                                    onClick={initVoiceChat}
                                    title="Join voice chat"
                                    aria-label="Join voice chat"
                                >
                                    <FontAwesomeIcon icon={faMicrophone} />
                                </button>
                            ) : (
                                <div className="voice-controls">
                                    <button 
                                        className={`voice-control-button ${isMuted ? 'muted' : ''}`}
                                        onClick={toggleMute}
                                        title={isMuted ? 'Unmute' : 'Mute'}
                                    >
                                        <FontAwesomeIcon icon={isMuted ? faMicrophoneSlash : faMicrophone} />
                                    </button>
                                    <button 
                                        className={`voice-control-button ${isDeafened ? 'deafened' : ''}`}
                                        onClick={() => setIsDeafened(!isDeafened)}
                                        title={isDeafened ? 'Undeafen' : 'Deafen'}
                                    >
                                        <FontAwesomeIcon icon={isDeafened ? faVolumeMute : faVolumeUp} />
                                    </button>
                                    <button 
                                        className="voice-control-button leave"
                                        onClick={leaveVoiceChat}
                                        title="Leave Voice Chat"
                                    >
                                        <FontAwesomeIcon icon={faTimes} />
                                    </button>
                                </div>
                            )}
                            <button 
                                className="chat-close-button" 
                                aria-label="Close chat"
                                onClick={onToggle}
                            >
                                <FontAwesomeIcon icon={faTimes} />
                            </button>
                        </div>
                    </div>

                    <div className="chat-messages">
                        {chatHistory.map((msg, index) => (
                            <div key={index} className="chat-message">
                                <div className="message-header">
                                    <span className="message-sender">{msg.sender}</span>
                                    <span className="message-time">
                                        {msg.timestamp ? formatTime(msg.timestamp) : ''}
                                    </span>
                                </div>
                                <div className="message-content">{msg.message}</div>
                            </div>
                        ))}
                        
                        {typingUsers.length > 0 && (
                            <div className="typing-indicator">
                                <span>{typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...</span>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    <form className="chat-input-form" onSubmit={sendMessage}>
                        <input
                            type="text"
                            value={message}
                            onChange={handleInputChange}
                            placeholder="Type a message"
                            aria-label="Message"
                            className="chat-input"
                            maxLength={200}
                        />
                        <button 
                            type="submit" 
                            className="chat-send-button"
                            aria-label="Send"
                            disabled={!message.trim()}
                        >
                            <FontAwesomeIcon icon={faPaperPlane} />
                        </button>
                    </form>
                </div>
            )}
        </>
    );
};

export default GameChat;
