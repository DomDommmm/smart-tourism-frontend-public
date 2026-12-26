import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Send, Loader2, MessageSquare, AlertCircle, MapPin } from 'lucide-react';
import { useSocket } from '../../contexts/SocketContext';
import { getGroupMessages } from '../../services/chat.service';
import Button from '../ui/Button';
import { getStoredUser } from '../../utils/api';
import { cn } from '../../utils/cn';

const SHARED_PLACE_PATTERN = /^(.*?)shared\s+(.+?):\s+(https?:\/\/\S+\/place\/([a-zA-Z0-9]+)\S*)/i;

const parseSharedPlaceMessage = (content = '') => {
  const match = String(content).match(SHARED_PLACE_PATTERN);
  if (!match) return null;

  try {
    const parsedUrl = new URL(match[3]);
    if (!parsedUrl.pathname.startsWith('/place/')) return null;

    return {
      intro: `${match[1] || ''}shared a place`.trim(),
      placeName: match[2].trim(),
      href: `${parsedUrl.pathname}${parsedUrl.search}${parsedUrl.hash}`,
      rawUrl: match[3]
    };
  } catch {
    return null;
  }
};

const MessageContent = ({ content, isSelf }) => {
  const sharedPlace = parseSharedPlaceMessage(content);

  if (!sharedPlace) return content;

  return (
    <div className="space-y-2">
      <div className={cn('text-xs font-semibold', isSelf ? 'text-white/80' : 'text-slate-500')}>
        {sharedPlace.intro}
      </div>
      <Link
        to={sharedPlace.href}
        className={cn(
          'block rounded-xl border p-3 text-left transition hover:shadow-sm',
          isSelf
            ? 'border-white/30 bg-white text-dark-bg hover:bg-slate-50'
            : 'border-blue-100 bg-blue-50 text-dark-bg hover:border-primary/30'
        )}
      >
        <div className="flex items-start gap-2">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <MapPin size={16} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-black text-primary underline-offset-4 hover:underline">
              {sharedPlace.placeName}
            </span>
            <span className="mt-1 block break-all text-[11px] font-semibold text-slate-400">
              {sharedPlace.href}
            </span>
          </span>
        </div>
      </Link>
    </div>
  );
};

const GroupChat = ({ groupId }) => {
  const { socket, isConnected, connectionError } = useSocket();
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [typingUsers, setTypingUsers] = useState({});
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const currentUser = getStoredUser();
  const currentUserId = currentUser?.id || currentUser?.userId || currentUser?._id || '';

  const scrollToBottom = (behavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  // 1. Fetch message history
  useEffect(() => {
    if (!groupId) return;

    const loadHistory = async () => {
      setIsLoading(true);
      setError('');
      try {
        const response = await getGroupMessages(groupId);
        setMessages(response.data || []);
        setTimeout(() => scrollToBottom('auto'), 100);
      } catch (err) {
        setError(err.message || 'Could not load chat history');
      } finally {
        setIsLoading(false);
      }
    };

    const resetTypingTimer = window.setTimeout(() => {
      setTypingUsers({});
    }, 0);

    loadHistory();

    return () => {
      window.clearTimeout(resetTypingTimer);
    };
  }, [groupId]);

  // 2. Event listeners for Socket
  useEffect(() => {
    if (!socket || !groupId) return;

    const joinCurrentGroup = () => {
      socket.emit('join_group', { groupId });
    };

    joinCurrentGroup();

    const handleNewMessage = (message) => {
      if (message.groupId === groupId) {
        setMessages((prev) => {
          if (message._id && prev.some((item) => item._id === message._id)) {
            return prev;
          }

          return [...prev, message];
        });
        setTimeout(() => scrollToBottom('smooth'), 100);
      }
    };

    const handleUserTyping = ({ groupId: eventGroupId, userId, userName, isTyping }) => {
      if (eventGroupId === groupId && userId !== currentUserId) {
        setTypingUsers((prev) => {
          const next = { ...prev };
          if (isTyping) {
            next[userId] = userName;
          } else {
            delete next[userId];
          }
          return next;
        });
      }
    };

    const handleSocketError = (payload) => {
      setError(payload?.message || 'Chat connection failed');
    };

    socket.on('connect', joinCurrentGroup);
    socket.on('new_message', handleNewMessage);
    socket.on('user_typing', handleUserTyping);
    socket.on('error', handleSocketError);

    return () => {
      socket.off('connect', joinCurrentGroup);
      socket.off('new_message', handleNewMessage);
      socket.off('user_typing', handleUserTyping);
      socket.off('error', handleSocketError);
    };
  }, [socket, groupId, currentUserId]);

  // 3. Handle Send
  const handleSend = (e) => {
    e.preventDefault();
    if (!inputText.trim() || !socket || !isConnected) return;

    socket.emit('send_message', {
      groupId,
      content: inputText.trim()
    });

    socket.emit('typing', { groupId, isTyping: false });
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    setInputText('');
  };

  // 4. Handle input changes for typing status
  const handleInputChange = (e) => {
    setInputText(e.target.value);

    if (!socket || !isConnected) return;

    socket.emit('typing', { groupId, isTyping: true });

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing', { groupId, isTyping: false });
    }, 2000);
  };

  const formatTime = (dateString) => {
    try {
      const date = new Date(dateString);
      const today = new Date();
      const isToday = date.toDateString() === today.toDateString();

      const hours = date.getHours().toString().padStart(2, '0');
      const minutes = date.getMinutes().toString().padStart(2, '0');

      if (isToday) {
        return `${hours}:${minutes}`;
      }
      return `${date.getDate()}/${date.getMonth() + 1} ${hours}:${minutes}`;
    } catch {
      return '';
    }
  };

  const typingList = Object.values(typingUsers);
  const getTypingText = () => {
    if (typingList.length === 0) return '';
    if (typingList.length === 1) return `${typingList[0]} is typing...`;
    return `${typingList.join(', ')} are typing...`;
  };

  return (
    <div className="flex h-[550px] flex-col rounded-xl border border-slate-100 bg-surface shadow-premium">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
        <div className="flex items-center gap-2">
          <MessageSquare size={18} className="text-primary" />
          <span className="font-bold text-dark-bg">Group Chat</span>
        </div>
        <span 
          className={`h-2.5 w-2.5 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-400 animate-pulse'}`}
          title={isConnected ? 'Connected' : connectionError || 'Reconnecting...'}
        />
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {isLoading ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-400">
            <Loader2 className="animate-spin text-primary" size={24} />
            <span className="text-sm font-semibold">Loading history...</span>
          </div>
        ) : error ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-danger">
            <AlertCircle size={24} />
            <span className="text-sm font-semibold">{error}</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-slate-400 gap-1">
            <MessageSquare size={32} className="opacity-40" />
            <span className="text-sm">No messages yet. Start the conversation!</span>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isSelf = msg.sender === currentUserId;
            const isGrouped = index > 0 && messages[index - 1].sender === msg.sender;

            return (
              <div key={msg._id || index} className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}>
                {!isSelf && !isGrouped && (
                  <span className="text-[11px] font-bold text-slate-500 mb-1 ml-10">
                    {msg.senderName}
                  </span>
                )}
                <div className="flex items-end gap-2 max-w-[80%]">
                  {!isSelf && !isGrouped && (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-primary shrink-0 uppercase">
                      {msg.senderName ? msg.senderName.charAt(0) : '?'}
                    </div>
                  )}
                  {(!isSelf && isGrouped) && <div className="w-8 shrink-0"></div>}

                  <div className="flex flex-col">
                    <div
                      className={`rounded-2xl px-4 py-2 text-sm font-medium leading-relaxed ${
                        isSelf
                          ? 'bg-primary text-white rounded-tr-none'
                          : 'bg-slate-100 text-dark-bg rounded-tl-none'
                      }`}
                    >
                      <MessageContent content={msg.content} isSelf={isSelf} />
                    </div>
                    <span
                      className={`text-[10px] text-slate-400 mt-1 select-none whitespace-nowrap ${
                        isSelf ? 'text-right' : 'text-left'
                      }`}
                    >
                      {formatTime(msg.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Typing Indicators */}
      {typingList.length > 0 && (
        <div className="px-6 py-1.5 text-xs italic text-slate-400 bg-slate-50/50">
          {getTypingText()}
        </div>
      )}

      {/* Message Form Input */}
      <form onSubmit={handleSend} className="flex gap-2 border-t border-slate-100 p-4">
        <input
          type="text"
          value={inputText}
          onChange={handleInputChange}
          placeholder="Type a message..."
          className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-dark-bg focus:border-primary focus:bg-surface focus:outline-none"
          disabled={!isConnected}
        />
        <Button
          type="submit"
          disabled={!inputText.trim() || !isConnected}
          className="rounded-xl px-4 py-2"
        >
          <Send size={16} />
        </Button>
      </form>
    </div>
  );
};

export default GroupChat;
