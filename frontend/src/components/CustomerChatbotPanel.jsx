import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  Bot,
  Send,
  Sparkles,
  MapPin,
  Star,
  ShieldCheck,
  Calendar,
  ChevronRight,
  Loader2,
  Globe
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function CustomerChatbotPanel({ className = '' }) {
  const { token } = useAuth();
  const { language, setLanguage } = useLanguage();
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'assistant',
      text:
        language === 'ml'
          ? 'നമസ്കാരം! 👋 ഞാൻ സ്കിൽകണക്റ്റ് AI അസിസ്റ്റന്റാണ്. പ്ലംബർ, ഇലക്ട്രീഷ്യൻ, ഡ്രൈവർ, അധ്യാപകൻ തുടങ്ങിയ ഏതൊരു സേവനവും കണ്ടെത്താൻ എന്നോട് ചോദിക്കാം.'
          : language === 'hi'
          ? 'नमस्ते! 👋 मैं स्किलकनेक्ट AI सहायक हूँ। प्लम्बर, इलेक्ट्रीशियन, ड्राइवर, शिक्षक आदि खोजने के लिए आप मुझसे पूछ सकते हैं।'
          : 'Hello! 👋 I am your SkillConnect AI Assistant. Ask me to find verified specialists (plumbers, drivers, tutors, developers), check your bookings, or guide you through the platform.',
      results: [],
      quickActions: []
    }
  ]);
  const [inputVal, setInputVal] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const quickPrompts = {
    en: [
      'Find an electrician near me',
      'I need a plumber',
      'What is my booking status?',
      'How to upload my resume?'
    ],
    ml: [
      'എന്റെ അടുത്തുള്ള പ്ലംബറെ കാണിക്കാമോ?',
      'ഇലക്ട്രീഷ്യൻ വേണം',
      'എന്റെ ബുക്കിംഗ് സ്റ്റാറ്റസ് എന്താണ്?',
      'റെസ്യുമെ എങ്ങനെ അപ്‌ലോഡ് ചെയ്യാം?'
    ],
    hi: [
      'मुझे इलेक्ट्रीशियन चाहिए',
      'प्लम्बर खोजें',
      'मेरी बुकिंग की स्थिति क्या है?',
      'रिज्यूमे कैसे अपलोड करें?'
    ]
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (customText = null) => {
    const textToSend = customText || inputVal;
    if (!textToSend || !textToSend.trim()) return;

    const userMsg = {
      id: String(Date.now()),
      sender: 'user',
      text: textToSend.trim(),
      results: [],
      quickActions: []
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputVal('');
    setLoading(true);

    try {
      const res = await fetch('/api/customer/chatbot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          message: textToSend.trim(),
          preferredLanguage: language
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error processing request');

      const botMsg = {
        id: String(Date.now() + 1),
        sender: 'assistant',
        text: data.replyText,
        results: data.results || [],
        quickActions: data.quickActions || []
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now() + 1),
          sender: 'assistant',
          text: 'Unable to reach search engine. Please check your network or try again.',
          results: [],
          quickActions: []
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`bg-white dark:bg-[#111827] rounded-3xl border border-slate-200/90 dark:border-[#1F2E45] shadow-apple-lg overflow-hidden flex flex-col ${className}`}>
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-[#1F2E45] flex items-center justify-between bg-gradient-to-r from-blue-50/50 via-white to-indigo-50/40 dark:from-[#111827] dark:to-[#151F32]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#0071E3] to-[#2997FF] text-white flex items-center justify-center shadow-apple-sm">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">SkillConnect AI Assistant</h3>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <Sparkles className="w-2.5 h-2.5" />
                <span>Live DB</span>
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Multilingual Service Discovery (EN / ML / HI)
            </p>
          </div>
        </div>

        {/* Language selector in Chat header */}
        <div className="flex items-center gap-1 text-[11px] bg-slate-100 dark:bg-[#151F32] p-1 rounded-full border border-slate-200/80 dark:border-[#1F2E45]">
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`px-2.5 py-1 rounded-full font-bold transition ${
              language === 'en' ? 'bg-[#0071E3] text-white shadow-apple-sm' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLanguage('ml')}
            className={`px-2.5 py-1 rounded-full font-bold transition ${
              language === 'ml' ? 'bg-[#0071E3] text-white shadow-apple-sm' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            മലയാളം
          </button>
          <button
            type="button"
            onClick={() => setLanguage('hi')}
            className={`px-2.5 py-1 rounded-full font-bold transition ${
              language === 'hi' ? 'bg-[#0071E3] text-white shadow-apple-sm' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            हिन्दी
          </button>
        </div>
      </div>

      {/* Messages Stream */}
      <div className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-4 max-h-[380px] min-h-[260px] bg-slate-50/50 dark:bg-[#0B0F19]/40">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'} space-y-2`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                m.sender === 'user'
                  ? 'bg-[#0071E3] text-white rounded-br-none shadow-apple-sm'
                  : 'bg-white dark:bg-[#111827] text-slate-800 dark:text-slate-200 border border-slate-200/80 dark:border-[#1F2E45] rounded-bl-none shadow-apple-sm'
              }`}
            >
              <p className="whitespace-pre-line">{m.text}</p>
            </div>

            {/* Render Matching Real Service Providers */}
            {m.results && m.results.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full pt-1">
                {m.results.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-[#1F2E45] shadow-apple-sm flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-[#0071E3] dark:text-[#2997FF] uppercase tracking-wider">
                          {item.categoryName}
                        </span>
                        <div className="flex items-center gap-1 text-[11px] font-bold text-amber-500">
                          <Star className="w-3 h-3 fill-amber-400" />
                          <span>{item.rating}</span>
                        </div>
                      </div>
                      <h4 className="font-bold text-xs text-slate-900 dark:text-white mt-1 line-clamp-1">
                        {item.title}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        By {item.providerName}
                      </p>
                      {item.location && (
                        <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-1">
                          <MapPin className="w-3 h-3" />
                          <span>{item.location} {item.distanceFormatted ? `(${item.distanceFormatted})` : ''}</span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 dark:border-[#1F2E45]">
                      <span className="font-bold text-xs text-slate-900 dark:text-white">
                        ₹{item.price} <span className="text-[10px] text-slate-400 font-normal">/{item.priceUnit}</span>
                      </span>
                      <Link
                        to={`/customer/services?search=${encodeURIComponent(item.title)}`}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#0071E3] text-white text-[10px] font-semibold hover:bg-[#0077ED] transition shadow-apple-sm"
                      >
                        <span>Book</span>
                        <ChevronRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Quick action buttons if provided */}
            {m.quickActions && m.quickActions.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {m.quickActions.map((qa, i) => (
                  <Link
                    key={i}
                    to={qa.link}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white dark:bg-[#151F32] border border-slate-200 dark:border-[#1F2E45] text-xs font-semibold text-[#0071E3] dark:text-[#2997FF] hover:border-[#0071E3] transition shadow-apple-sm"
                  >
                    <span>{qa.label}</span>
                    <ChevronRight className="w-3 h-3" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin text-[#0071E3]" />
            <span>Searching database in {language.toUpperCase()}...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Prompt Chips */}
      <div className="px-4 py-2 border-t border-slate-100 dark:border-[#1F2E45] bg-white dark:bg-[#111827] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        <span className="text-[10px] font-bold text-slate-400 shrink-0 uppercase tracking-wider">
          Suggested:
        </span>
        {(quickPrompts[language] || quickPrompts.en).map((chip, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleSend(chip)}
            className="whitespace-nowrap px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-[#151F32] text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950 hover:text-[#0071E3] dark:hover:text-[#2997FF] border border-slate-200/60 dark:border-[#1F2E45] transition shrink-0"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Input Field */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-3 sm:p-4 border-t border-slate-200/80 dark:border-[#1F2E45] bg-white dark:bg-[#111827] flex items-center gap-2"
      >
        <input
          type="text"
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          placeholder={
            language === 'ml'
              ? 'എന്തും ചോദിക്കാം (ഉദാ: കണ്ണൂരിൽ പ്ലംബറെ വേണം)...'
              : language === 'hi'
              ? 'कुछ भी पूछें (उदा: इलेक्ट्रीशियन खोजें)...'
              : 'Ask anything (e.g. Find electrician in Ulikkal, booking status)...'
          }
          className="flex-1 bg-slate-100 dark:bg-[#151F32] border-none rounded-full px-4 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
        />
        <button
          type="submit"
          disabled={!inputVal.trim() || loading}
          className="w-9 h-9 rounded-full bg-[#0071E3] hover:bg-[#0077ED] disabled:opacity-40 text-white flex items-center justify-center shadow-apple-sm transition"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

