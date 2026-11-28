import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MessageCircle,
  X,
  Send,
  Sparkles,
  ShieldCheck,
  Zap,
  MapPin,
  CheckCircle,
  ChevronRight,
  Bot
} from 'lucide-react';

const FloatingChatSupport = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [unreadBadge, setUnreadBadge] = useState(1);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'Hi there! 👋 Welcome to SkillConnect. How can I help you find the right local professional today?',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputVal, setInputVal] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();

  const quickPrompts = [
    { label: '⚡ Electrician in Ulikkal', query: 'Electrician' },
    { label: '🚰 Emergency Plumber', query: 'Plumbing' },
    { label: '❄️ AC Repair & Service', query: 'AC' },
    { label: '🛡️ How verification works', query: 'verification' }
  ];

  useEffect(() => {
    if (isOpen) {
      setUnreadBadge(0);
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages]);

  const handleSend = async (textToSend) => {
    const text = textToSend || inputVal;
    if (!text || !text.trim()) return;

    const userMsg = {
      id: Date.now().toString(),
      sender: 'user',
      text: text.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputVal('');
    setIsTyping(true);

    try {
      const token = localStorage.getItem('skillconnect_token') || sessionStorage.getItem('skillconnect_token');
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/chatbot', {
        method: 'POST',
        headers,
        body: JSON.stringify({ query: text.trim() })
      });
      const data = await res.json();

      let replyText = data.replyText || 'Thank you for reaching out! Let me know if you need assistance booking a service.';
      let actionLink = data.quickActions?.[0]?.link || `/customer/services?search=${encodeURIComponent(text.trim())}`;
      let actionLabel = data.quickActions?.[0]?.label || 'Find Services';

      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'assistant',
          text: replyText,
          actionLink,
          actionLabel,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'assistant',
          text: 'SkillConnect connects you with top verified professionals across trades. You can explore available experts or check your bookings.',
          actionLink: '/customer/services',
          actionLabel: 'Browse Services',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="fixed bottom-20 lg:bottom-6 right-6 z-40">
      {/* Expanded Chat Window */}
      {isOpen && (
        <div className="mb-3 w-[360px] sm:w-[390px] h-[510px] rounded-3xl bg-[#12111D] shadow-[0_25px_60px_rgba(0,0,0,0.9)] border border-purple-500/25 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200">
          {/* Header */}
          <div className="p-4 bg-gradient-to-r from-purple-950 via-violet-950 to-[#12111D] border-b border-purple-500/20 text-white flex items-center justify-between shadow-apple-sm">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-purple-600/30 border border-purple-500/40 backdrop-blur-sm flex items-center justify-center shadow-[0_0_10px_rgba(147,51,234,0.3)]">
                <Bot className="w-5 h-5 text-purple-300" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-semibold text-sm leading-tight text-white">SkillConnect Assistant</h3>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-emerald-400/30" />
                </div>
                <p className="text-[11px] text-purple-200/80 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-emerald-400" />
                  Local Expert Guide & Instant Help
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="w-8 h-8 rounded-full bg-purple-950/50 hover:bg-purple-900/60 border border-purple-500/20 flex items-center justify-center text-slate-300 hover:text-white transition"
              aria-label="Close chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages Body */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#0B0B0F]/90 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed shadow-apple-sm ${
                    msg.sender === 'user'
                      ? 'bg-purple-600 text-white rounded-br-none shadow-[0_0_15px_rgba(147,51,234,0.3)]'
                      : 'bg-[#161524] text-slate-200 border border-purple-500/20 rounded-bl-none'
                  }`}
                >
                  <p>{msg.text}</p>

                  {msg.actionLink && (
                    <button
                      onClick={() => {
                        navigate(msg.actionLink);
                        setIsOpen(false);
                      }}
                      className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 btn-purple-glow text-white rounded-full text-[11px] font-semibold transition"
                    >
                      <span>{msg.actionLabel}</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <span className="text-[10px] text-slate-400 mt-1 px-1">
                  {msg.timestamp}
                </span>
              </div>
            ))}

            {isTyping && (
              <div className="flex items-center gap-1 px-3 py-2 bg-[#161524] rounded-2xl border border-purple-500/20 w-16 shadow-apple-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce" />
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce [animation-delay:0.2s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce [animation-delay:0.4s]" />
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts */}
          <div className="p-2 border-t border-purple-500/15 bg-[#12111D] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {quickPrompts.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(q.query)}
                className="whitespace-nowrap px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#161524] text-slate-300 hover:text-white hover:border-purple-400 transition shrink-0 border border-purple-500/20 cursor-pointer"
              >
                {q.label}
              </button>
            ))}
          </div>

          {/* Input Area */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 border-t border-purple-500/15 bg-[#12111D] flex items-center gap-2"
          >
            <input
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="Ask anything or describe your issue..."
              className="flex-1 bg-[#161524] border border-purple-500/20 rounded-full px-4 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
            />
            <button
              type="submit"
              disabled={!inputVal.trim()}
              className="w-8 h-8 rounded-full btn-purple-glow disabled:opacity-40 text-white flex items-center justify-center transition"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Launcher Button & Speech Bubble Tooltip */}
      <div className="flex flex-col items-start gap-2">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="relative w-12 h-12 rounded-full bg-gradient-to-tr from-purple-600 via-violet-600 to-indigo-600 text-white flex items-center justify-center shadow-[0_0_25px_rgba(147,51,234,0.45)] hover:shadow-[0_0_35px_rgba(168,85,247,0.6)] hover:scale-105 active:scale-95 transition-all group"
          aria-label="SkillConnect Support Chat"
        >
          <MessageCircle className="w-6 h-6 group-hover:rotate-6 transition-transform" />

          {unreadBadge > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center ring-2 ring-[#0B0B0F] shadow-[0_0_8px_rgba(244,63,94,0.7)]">
              {unreadBadge}
            </span>
          )}
        </button>

        {/* Speech Bubble Tooltip matching reference image */}
        {!isOpen && (
          <div
            onClick={() => setIsOpen(true)}
            className="relative cursor-pointer bg-[#13121F] text-white px-3.5 py-1.5 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.6)] border border-purple-500/30 text-[11px] font-semibold hover:border-purple-400 transition animate-in fade-in"
          >
            {/* Pointer Notch */}
            <div className="absolute -top-1 left-4 w-2 h-2 bg-[#13121F] border-t border-l border-purple-500/30 transform rotate-45" />
            <span>Need help? Chat with us!</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default FloatingChatSupport;

