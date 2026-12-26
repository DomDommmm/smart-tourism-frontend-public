import { useState, useEffect, useRef } from 'react';
import { X, Send, Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';
import { searchKnowledge } from '../../utils/supportSearch';
import { suggestedQuestions } from '../../data/supportKnowledge';
import { getStoredUser } from '../../utils/api';


const SupportLogoIcon = ({ className, size = 24 }) => {
  const maskId = "support-chat-logo-mask-v1";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <circle cx="10" cy="11.5" r="0.8" fill="black" />
          <circle cx="12" cy="11.5" r="0.8" fill="black" />
          <circle cx="14" cy="11.5" r="0.8" fill="black" />
        </mask>
      </defs>
      
      {/* Headband */}
      <path
        d="M 5 12 A 7 7 0 0 1 19 12"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
      
      {/* Left Cushion */}
      <rect x="3" y="9.5" width="2" height="5" rx="1" fill="currentColor" />
      
      {/* Right Cushion */}
      <rect x="19" y="9.5" width="2" height="5" rx="1" fill="currentColor" />
      
      {/* Mic Wire */}
      <path
        d="M 19.5 13.5 C 19.5 17, 16.5 18.5, 13.5 18.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
      />
      
      {/* Mic Tip */}
      <circle cx="13.5" cy="18.5" r="1.2" fill="currentColor" />
      
      {/* Chat Bubble */}
      <path
        d="M 12 7 C 9.2 7, 7 9, 7 11.5 C 7 12.7, 7.5 13.8, 8.4 14.6 L 7.5 16.7 L 10.1 15.7 C 10.7 15.9, 11.3 16, 12 16 C 14.8 16, 17 14, 17 11.5 C 17 9, 14.8 7, 12 7 Z"
        fill="currentColor"
        mask={`url(#${maskId})`}
      />
    </svg>
  );
};

const TYPING_DELAY_MS = 400;

const welcomeMessage = {
  id: 'welcome',
  sender: 'ai',
  text: 'Xin chào! Tôi là trợ lý hỗ trợ SmartPlace. Hãy hỏi tôi về cách sử dụng ứng dụng: tài khoản, tìm kiếm địa điểm, GPS, SOS, nhóm, cài đặt, hoặc thanh toán.\n\nHi! I\'m SmartPlace support assistant. Ask me about using the app: accounts, place search, GPS, SOS, groups, settings, or payments.',
  time: new Date()
};

const AiChatWidget = () => {
  const currentUser = getStoredUser();
  const isPremiumOrAdmin = currentUser?.role === 'premium' || currentUser?.role === 'admin';

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([welcomeMessage]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [isOpen, messages, isTyping]);

  const handleSuggestedQuestion = (query) => {
    if (isTyping) return;
    setInputText(query);
    // Trigger send with the suggested query
    processQuery(query);
  };

  const processQuery = (queryText) => {
    const messageText = queryText.trim();
    if (!messageText || isTyping) return;

    const userMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: messageText,
      time: new Date()
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsTyping(true);

    // Simulate brief typing delay for natural feel
    setTimeout(() => {
      const result = searchKnowledge(messageText);

      const aiMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: result.answer,
        category: result.category,
        time: new Date()
      };

      setMessages((prev) => [...prev, aiMessage]);
      setIsTyping(false);
    }, TYPING_DELAY_MS);
  };

  const handleSend = (e) => {
    e.preventDefault();
    processQuery(inputText);
  };

  // Check if there are only the welcome message (show suggestions)
  const showSuggestions = messages.length <= 1;

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-premium transition-all duration-300 hover:scale-110 active:scale-95",
          isOpen ? "rotate-90 bg-slate-800" : ""
        )}
        title="AI Assistant"
        aria-label="Toggle AI Assistant Chat"
      >
        {isOpen ? (
          <X size={24} />
        ) : (
          <SupportLogoIcon size={24} />
        )}
      </button>

      {/* Chat Window Popup */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 z-50 flex h-[500px] w-[320px] md:w-[360px] flex-col rounded-2xl border border-slate-100 bg-surface shadow-2xl overflow-hidden animate-in slide-in-from-bottom-6 duration-200">
          {/* Header */}
          <div className="flex items-center justify-between bg-primary p-4 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                <SupportLogoIcon size={22} className="text-white" />
              </div>
              <div>
                <h4 className="font-bold text-sm">SmartPlace AI</h4>
                <div className="flex items-center gap-1.5 pt-0.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
                  <span className="text-[11px] text-white/80 font-semibold">
                    Hỗ trợ sẵn sàng
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="rounded-lg p-1.5 hover:bg-white/10 transition-colors"
              aria-label="Close Chat"
            >
              <X size={18} />
            </button>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
            {messages.map((msg) => {
              const isAi = msg.sender === 'ai';
              return (
                <div key={msg.id} className={cn("flex gap-2.5", isAi ? "justify-start" : "justify-end")}>
                  {isAi && (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-primary shrink-0">
                      <SupportLogoIcon size={15} />
                    </div>
                  )}
                  <div className="flex flex-col max-w-[80%]">
                    <div
                      className={cn(
                        "whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm font-medium leading-relaxed shadow-sm",
                        isAi 
                          ? "bg-surface text-dark-bg rounded-tl-none border border-slate-100" 
                          : "bg-primary text-white rounded-tr-none"
                      )}
                    >
                      {msg.text}
                    </div>
                    <span className={cn("text-[9px] text-slate-400 mt-1 px-1", isAi ? "text-left" : "text-right")}>
                      {msg.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              );
            })}

            {/* Premium Lock Alert Banner */}
            {!isPremiumOrAdmin && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-800 space-y-2 shadow-sm animate-in fade-in duration-200">
                <p className="font-semibold flex items-center gap-1.5">
                  ⭐ Tính năng dành riêng cho Premium
                </p>
                <p className="text-amber-700/90 leading-relaxed font-medium">
                  Chatbot hỗ trợ RAG chỉ khả dụng cho tài khoản Premium. Vui lòng nâng cấp để nhận hỗ trợ giải đáp trực tiếp từ AI.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    window.location.href = '/pricing';
                  }}
                  className="w-full py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold transition-all text-center"
                >
                  Nâng cấp Premium ngay
                </button>
              </div>
            )}

            {/* Suggested Questions */}
            {showSuggestions && !isTyping && (
              <div className="space-y-2 pt-1">
                <p className="text-[11px] text-slate-400 font-semibold px-1">Gợi ý câu hỏi / Suggested questions:</p>
                <div className="flex flex-wrap gap-1.5">
                  {suggestedQuestions.map((sq) => (
                    <button
                      key={sq.query}
                      type="button"
                      onClick={() => handleSuggestedQuestion(sq.query)}
                      disabled={!isPremiumOrAdmin}
                      className={cn(
                        "rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition-all active:scale-95",
                        isPremiumOrAdmin 
                          ? "hover:border-primary/30 hover:bg-primary/5 hover:text-primary" 
                          : "opacity-40 cursor-not-allowed"
                      )}
                    >
                      {sq.text}
                    </button>
                  ))}
                </div>
              </div>
            )}
            
            {/* AI Typing Indicator */}
            {isTyping && (
              <div className="flex gap-2.5 justify-start">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-primary shrink-0">
                  <SupportLogoIcon size={15} />
                </div>
                <div className="bg-surface text-slate-400 rounded-2xl rounded-tl-none border border-slate-100 px-4 py-3 shadow-sm flex items-center gap-1">
                  <Loader2 size={14} className="animate-spin text-primary" />
                  <span className="text-xs italic font-semibold">Đang tìm câu trả lời...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <form onSubmit={handleSend} className="flex gap-2 border-t border-slate-100 p-3 bg-surface">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={isPremiumOrAdmin ? "Hỏi về cách sử dụng SmartPlace..." : "Vui lòng nâng cấp Premium để sử dụng chat..."}
              disabled={isTyping || !isPremiumOrAdmin}
              maxLength={2000}
              className={cn(
                "flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium focus:border-primary focus:bg-surface focus:outline-none",
                isPremiumOrAdmin ? "text-dark-bg" : "text-slate-400 cursor-not-allowed"
              )}
            />
            <button
              type="submit"
              disabled={!inputText.trim() || isTyping || !isPremiumOrAdmin}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-soft transition hover:scale-105 active:scale-95 disabled:pointer-events-none disabled:opacity-50"
              aria-label="Send message"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}
    </>
  );
};

export default AiChatWidget;
