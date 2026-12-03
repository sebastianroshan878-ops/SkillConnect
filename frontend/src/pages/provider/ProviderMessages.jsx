import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import {
  MessageSquare,
  Send,
  User,
  Loader2,
  Calendar,
  FileText,
  CheckCircle,
  XCircle,
  Plus,
  ShieldCheck,
  DollarSign,
  Mic,
  MicOff,
  Square,
  Volume2,
  X
} from 'lucide-react';

const ProviderMessages = () => {
  const { token, user } = useAuth();
  const [threads, setThreads] = useState([]);
  const [selectedThread, setSelectedThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);

  // Speech-to-Text State
  const [isListening, setIsListening] = useState(false);
  const [speechLang, setSpeechLang] = useState('en-IN'); // 'en-IN' or 'ml-IN'
  const recognitionRef = useRef(null);

  // Audio Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordedAudioBlob, setRecordedAudioBlob] = useState(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState('');
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordTimerRef = useRef(null);

  // Quotation Modal State
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [visitCharge, setVisitCharge] = useState(200);
  const [labourCost, setLabourCost] = useState(500);
  const [materialCost, setMaterialCost] = useState(0);
  const [quoteNotes, setQuoteNotes] = useState('');
  const [submittingQuote, setSubmittingQuote] = useState(false);

  const fetchThreads = async () => {
    try {
      const res = await fetch('/api/messages/threads', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setThreads(data.threads || []);
        if (data.threads && data.threads.length > 0 && !selectedThread) {
          selectThread(data.threads[0]);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingThreads(false);
    }
  };

  const selectThread = async (thread) => {
    setSelectedThread(thread);
    setLoadingMessages(true);
    try {
      let endpoint = '';
      if (thread.bookingId) {
        endpoint = `/api/messages/${thread.bookingId}`;
      } else {
        const pId = thread.partnerId || thread.otherUser?._id;
        endpoint = `/api/messages/thread/${pId}`;
      }
      const res = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setMessages(data.messages || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMessages(false);
    }
  };

  useEffect(() => {
    fetchThreads();
  }, []);

  // Speech-to-Text Toggle (English & Malayalam)
  const toggleSpeechRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech Recognition is not supported by your browser. Please try Google Chrome or Microsoft Edge.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = speechLang;
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setNewMessage((prev) => (prev ? `${prev} ${transcript}` : transcript));
      };

      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error(err);
      setIsListening(false);
    }
  };

  // Audio Voice Note Recording
  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream);

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setRecordedAudioBlob(audioBlob);
        setRecordedAudioUrl(URL.createObjectURL(audioBlob));
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch (err) {
      alert('Microphone access denied. Please enable microphone permissions in your browser.');
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(recordTimerRef.current);
    }
  };

  const cancelVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    clearInterval(recordTimerRef.current);
    setRecordedAudioBlob(null);
    setRecordedAudioUrl('');
    setRecordSeconds(0);
  };

  // Real-time automatic incremental message polling (zero duplicates, pauses when tab hidden)
  const lastMsgTimestampRef = useRef(null);
  useEffect(() => {
    lastMsgTimestampRef.current = messages.length > 0 ? messages[messages.length - 1]?.createdAt : null;
  }, [messages]);

  useEffect(() => {
    if (!selectedThread) return;
    const interval = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      const pId = selectedThread.partnerId || selectedThread.otherUser?._id;
      const baseEndpoint = selectedThread.bookingId
        ? `/api/messages/${selectedThread.bookingId}`
        : `/api/messages/thread/${pId}`;
      const afterQuery = lastMsgTimestampRef.current
        ? `?after=${encodeURIComponent(lastMsgTimestampRef.current)}`
        : '';

      fetch(`${baseEndpoint}${afterQuery}`, { headers: { Authorization: `Bearer ${token}` } })
        .then((res) => res.json())
        .then((data) => {
          if (data.success && Array.isArray(data.messages) && data.messages.length > 0) {
            setMessages((prev) => {
              if (!data.incremental) return data.messages;
              const existingIds = new Set(prev.map((m) => String(m._id)));
              const fresh = data.messages.filter((m) => !existingIds.has(String(m._id)));
              return fresh.length > 0 ? [...prev, ...fresh] : prev;
            });
          }
        })
        .catch(() => {});
    }, 2500);

    return () => clearInterval(interval);
  }, [selectedThread, token]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if ((!newMessage.trim() && !recordedAudioBlob) || !selectedThread) return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    }

    setSending(true);
    try {
      const recipientId = selectedThread.partnerId || selectedThread.otherUser?._id;
      const formData = new FormData();
      formData.append('content', newMessage.trim() || (recordedAudioBlob ? '🎤 Voice Message' : ''));
      if (selectedThread.bookingId) formData.append('bookingId', selectedThread.bookingId);
      if (recipientId) formData.append('recipientId', recipientId);
      if (recordedAudioBlob) {
        formData.append('audio', recordedAudioBlob, 'voice-message.webm');
        formData.append('audioDuration', recordSeconds);
        formData.append('messageType', 'audio');
      }

      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });
      const data = await res.json();
      if (data.success && data.message) {
        setMessages((prev) => {
          const exists = prev.some((m) => String(m._id) === String(data.message._id));
          return exists ? prev : [...prev, data.message];
        });
        setNewMessage('');
        cancelVoiceRecording();
      } else {
        throw new Error(data.message || 'Failed to send message');
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setSending(false);
    }
  };

  const handleCreateQuotation = async (e) => {
    e.preventDefault();
    if (!selectedThread) return;

    setSubmittingQuote(true);
    const totalAmount = Number(visitCharge) + Number(labourCost) + Number(materialCost);
    const quotationPayload = {
      visitCharge: Number(visitCharge),
      labourCost: Number(labourCost),
      materialCost: Number(materialCost),
      totalAmount,
      notes: quoteNotes
    };

    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          bookingId: selectedThread.bookingId,
          content: `I have prepared a price quotation for your job #${selectedThread.bookingNumber} totaling ₹${totalAmount}. Please review the breakdown below.`,
          quotation: quotationPayload
        })
      });
      const data = await res.json();
      if (data.success && data.message) {
        setMessages((prev) => {
          const exists = prev.some((m) => String(m._id) === String(data.message._id));
          return exists ? prev : [...prev, data.message];
        });
        setQuoteModalOpen(false);
        setQuoteNotes('');
      } else {
        alert(data.message || 'Failed to submit quotation');
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmittingQuote(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F7] dark:bg-[#0B0B0C] text-slate-900 dark:text-white flex transition-colors duration-200">
      <Sidebar role="provider" />

      <main className="flex-1 lg:pl-64 min-w-0 flex flex-col h-[calc(100vh-4rem)]">
        {/* Header */}
        <div className="bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl border-b border-slate-200/80 dark:border-neutral-800 px-6 py-4 flex-shrink-0 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              Customer Conversations & Quotations
            </h1>
            <p className="text-xs text-slate-500 dark:text-neutral-400">
              Coordinate requirements and issue formal price estimates
            </p>
          </div>
          {selectedThread && (
            <button
              onClick={() => setQuoteModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0071E3] hover:bg-[#0077ED] text-white rounded-full text-xs font-semibold shadow-apple-sm transition active:scale-95"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Create Quotation</span>
            </button>
          )}
        </div>

        <div className="flex-1 flex overflow-hidden">
          {/* Threads Sidebar */}
          <div className="w-80 border-r border-slate-200/80 dark:border-neutral-800 bg-white/70 dark:bg-neutral-900/70 flex flex-col overflow-y-auto flex-shrink-0 backdrop-blur-md">
            <div className="p-4 border-b border-slate-100 dark:border-neutral-800">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-neutral-500">
                Customer Chats
              </h3>
            </div>

            {loadingThreads ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-6 h-6 text-[#0071E3] animate-spin" />
              </div>
            ) : threads.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 dark:text-neutral-500">
                No active bookings. When customers book your services, chats will appear here.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-neutral-800">
                {threads.map((t) => (
                  <button
                    key={t.bookingId}
                    onClick={() => selectThread(t)}
                    className={`w-full p-4 text-left transition flex items-start gap-3 ${
                      selectedThread?.bookingId === t.bookingId
                        ? 'bg-blue-50/80 dark:bg-blue-950/40 border-l-4 border-[#0071E3]'
                        : 'hover:bg-slate-50 dark:hover:bg-neutral-800/60'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#0071E3] to-[#2997FF] text-white font-bold flex items-center justify-center flex-shrink-0 text-sm shadow-apple-sm">
                      {t.otherUser?.name?.charAt(0) || 'C'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {t.otherUser?.name}
                        </h4>
                        <span className="text-[10px] text-slate-400 dark:text-neutral-500">
                          #{t.bookingNumber}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#0071E3] font-medium truncate mt-0.5">
                        {t.serviceTitle}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-neutral-400 truncate mt-1">
                        {t.lastMessage}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Active Chat Window */}
          <div className="flex-1 flex flex-col bg-[#F5F5F7] dark:bg-[#0B0B0C]">
            {selectedThread ? (
              <>
                {/* Chat Header */}
                <div className="p-4 bg-white/90 dark:bg-neutral-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-neutral-800 flex items-center justify-between flex-shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-white font-bold flex items-center justify-center text-sm shadow-apple-sm">
                      {selectedThread.otherUser?.name?.charAt(0) || 'C'}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {selectedThread.otherUser?.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-neutral-400">
                        Booking: #{selectedThread.bookingNumber} • {selectedThread.serviceTitle}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => setQuoteModalOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 dark:hover:bg-neutral-750 text-slate-700 dark:text-neutral-200 rounded-full text-xs font-medium transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Send Quote</span>
                  </button>
                </div>

                {/* Messages Stream */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {loadingMessages ? (
                    <div className="flex justify-center py-12">
                      <Loader2 className="w-6 h-6 text-[#0071E3] animate-spin" />
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="text-center py-16 text-slate-400 dark:text-neutral-500 text-xs">
                      No messages yet. Greet the customer and offer scheduling availability.
                    </div>
                  ) : (
                    messages.map((m) => {
                      const isMe = String(m.sender?._id || m.sender) === String(user.id);
                      const hasQuotation = m.quotation && m.quotation.totalAmount > 0;

                      return (
                        <div
                          key={m._id}
                          className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-md p-4 rounded-3xl text-xs leading-relaxed shadow-apple-sm ${
                              isMe
                                ? 'bg-[#0071E3] text-white rounded-br-none'
                                : 'bg-white dark:bg-neutral-900 text-slate-900 dark:text-white border border-slate-200/80 dark:border-neutral-800 rounded-bl-none'
                            }`}
                          >
                            <p className="whitespace-pre-wrap">{m.content}</p>

                            {/* Voice Audio Message Player */}
                            {(m.audioUrl || m.messageType === 'audio') && (
                              <div className={`mt-2 p-2.5 rounded-2xl flex items-center gap-2 ${
                                isMe ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-neutral-800 text-slate-800 dark:text-slate-200'
                              }`}>
                                <Volume2 className="w-4 h-4 flex-shrink-0 text-emerald-400" />
                                <audio controls src={m.audioUrl} className="h-8 max-w-[210px] sm:max-w-[260px]" />
                                {m.audioDuration > 0 && (
                                  <span className="text-[10px] font-mono opacity-80">{m.audioDuration}s</span>
                                )}
                              </div>
                            )}

                            {/* Image Attachment Rendering */}
                            {m.attachments && m.attachments.length > 0 && (
                              <div className="mt-2.5 rounded-2xl overflow-hidden border border-black/10">
                                {m.attachments.map((att, i) => (
                                  <img
                                    key={i}
                                    src={att.url || att}
                                    alt="Chat Attachment"
                                    className="max-h-60 w-full object-cover cursor-pointer hover:opacity-95 transition"
                                    onClick={() => window.open(att.url || att, '_blank')}
                                  />
                                ))}
                              </div>
                            )}

                            {/* Quotation Itemized Card */}
                            {hasQuotation && (
                              <div className="mt-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-neutral-800 border border-slate-200/90 dark:border-neutral-700 text-slate-900 dark:text-white space-y-2">
                                <div className="flex items-center justify-between pb-2 border-b border-slate-200/60 dark:border-neutral-700">
                                  <div className="flex items-center gap-1.5 font-bold text-xs">
                                    <FileText className="w-4 h-4 text-[#0071E3]" />
                                    <span>Quotation Estimate</span>
                                  </div>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                      m.quotation.status === 'accepted'
                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                        : m.quotation.status === 'rejected'
                                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                                    }`}
                                  >
                                    {m.quotation.status}
                                  </span>
                                </div>

                                <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-600 dark:text-neutral-300">
                                  <span>Visiting Charge:</span>
                                  <span className="text-right font-medium">₹{m.quotation.visitCharge}</span>
                                  <span>Labour Cost:</span>
                                  <span className="text-right font-medium">₹{m.quotation.labourCost}</span>
                                  <span>Materials / Parts:</span>
                                  <span className="text-right font-medium">₹{m.quotation.materialCost}</span>
                                </div>

                                <div className="pt-2 border-t border-slate-200/60 dark:border-neutral-700 flex items-center justify-between font-bold text-xs">
                                  <span>Total Amount:</span>
                                  <span className="text-[#0071E3] dark:text-[#2997FF] text-sm">
                                    ₹{m.quotation.totalAmount}
                                  </span>
                                </div>

                                {m.quotation.notes && (
                                  <p className="text-[10px] text-slate-500 italic mt-1">
                                    "{m.quotation.notes}"
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 dark:text-neutral-500 mt-1 px-1">
                            {new Date(m.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Audio Voice Note Preview Strip */}
                {recordedAudioUrl && (
                  <div className="px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/40 border-t border-emerald-200 dark:border-emerald-800/50 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Volume2 className="w-4 h-4 text-emerald-600 animate-pulse" />
                      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        Voice Message Ready ({recordSeconds}s)
                      </span>
                      <audio controls src={recordedAudioUrl} className="h-7 max-w-[200px]" />
                    </div>
                    <button
                      type="button"
                      onClick={cancelVoiceRecording}
                      className="text-xs text-rose-600 dark:text-rose-400 font-semibold hover:underline flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      Discard
                    </button>
                  </div>
                )}

                {/* Active Audio Recording Visualizer Strip */}
                {isRecording && (
                  <div className="px-4 py-3 bg-rose-50 dark:bg-rose-950/50 border-t border-rose-200 dark:border-rose-900 flex items-center justify-between animate-pulse">
                    <div className="flex items-center gap-2.5">
                      <span className="w-3 h-3 rounded-full bg-rose-600 animate-ping"></span>
                      <span className="text-xs font-bold text-rose-700 dark:text-rose-300">
                        Recording Voice Note: {Math.floor(recordSeconds / 60)}:{String(recordSeconds % 60).padStart(2, '0')}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={cancelVoiceRecording}
                        className="px-3 py-1 bg-white dark:bg-neutral-800 text-slate-700 dark:text-slate-200 rounded-full text-xs font-semibold shadow-sm"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={stopVoiceRecording}
                        className="px-3.5 py-1 bg-rose-600 text-white rounded-full text-xs font-bold shadow-sm hover:bg-rose-700 flex items-center gap-1"
                      >
                        <Square className="w-3 h-3 fill-current" />
                        Finish & Preview
                      </button>
                    </div>
                  </div>
                )}

                {/* Speech-to-Text Listening Visualizer */}
                {isListening && (
                  <div className="px-4 py-2 bg-blue-50 dark:bg-blue-950/40 border-t border-blue-200 dark:border-blue-800 flex items-center justify-between text-xs text-[#0071E3] dark:text-[#2997FF] font-semibold animate-pulse">
                    <div className="flex items-center gap-2">
                      <Mic className="w-4 h-4 animate-bounce" />
                      <span>Listening... Speak now ({speechLang === 'ml-IN' ? 'Malayalam / മലയാളം' : 'English'}). Transcription will appear in box.</span>
                    </div>
                    <button
                      type="button"
                      onClick={toggleSpeechRecognition}
                      className="text-xs font-bold text-rose-600 hover:underline"
                    >
                      Stop
                    </button>
                  </div>
                )}

                {/* Input Bar */}
                <form
                  onSubmit={handleSendMessage}
                  className="p-3.5 bg-white/90 dark:bg-neutral-900/90 backdrop-blur-md border-t border-slate-200/80 dark:border-neutral-800 flex items-center gap-2 flex-shrink-0"
                >
                  {/* Speech-to-Text Language Toggle (EN / ML) */}
                  <button
                    type="button"
                    onClick={() => setSpeechLang((prev) => (prev === 'en-IN' ? 'ml-IN' : 'en-IN'))}
                    className="px-2 py-1 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 transition"
                    title={`Speech Language: ${speechLang === 'en-IN' ? 'English (Click for Malayalam)' : 'Malayalam (Click for English)'}`}
                  >
                    {speechLang === 'en-IN' ? 'EN' : 'മല'}
                  </button>

                  {/* Speech-to-Text Mic Button */}
                  <button
                    type="button"
                    onClick={toggleSpeechRecognition}
                    className={`p-2 rounded-full transition ${
                      isListening
                        ? 'bg-rose-500 text-white animate-pulse shadow-md'
                        : 'text-slate-500 hover:text-[#0071E3] hover:bg-slate-100 dark:hover:bg-neutral-800'
                    }`}
                    title={isListening ? 'Stop listening' : 'Speech-to-Text (Voice input)'}
                  >
                    {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>

                  {/* Audio Voice Note Recorder Button */}
                  <button
                    type="button"
                    onClick={isRecording ? stopVoiceRecording : startVoiceRecording}
                    className={`p-2 rounded-full transition ${
                      isRecording
                        ? 'bg-rose-600 text-white animate-pulse'
                        : 'text-slate-500 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-neutral-800'
                    }`}
                    title={isRecording ? 'Stop Recording' : 'Record Voice Note'}
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>

                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder={
                      isListening
                        ? `Listening (${speechLang === 'ml-IN' ? 'Malayalam' : 'English'})...`
                        : "Type message to customer or use voice input..."
                    }
                    className="flex-1 px-4 py-2.5 rounded-full bg-slate-100 dark:bg-neutral-800 border-none text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
                  />

                  <button
                    type="submit"
                    disabled={sending || (!newMessage.trim() && !recordedAudioBlob)}
                    className="px-4 py-2.5 bg-[#0071E3] hover:bg-[#0077ED] disabled:opacity-40 text-white rounded-full text-xs font-bold shadow-apple-sm active:scale-95 transition-all flex items-center gap-1.5"
                  >
                    {sending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>Send</span>
                  </button>
                </form>
                </>
              ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400 dark:text-neutral-500 text-xs p-6 text-center">
                <MessageSquare className="w-10 h-10 mb-2 text-slate-300 dark:text-neutral-700" />
                <span>Select a customer conversation thread to begin.</span>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Create Quotation Modal */}
      {quoteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-neutral-900 rounded-3xl p-6 max-w-md w-full shadow-apple-xl border border-slate-200 dark:border-neutral-800 animate-in fade-in zoom-in-95">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Create Formal Quotation
            </h3>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
              Provide an itemized cost estimate for booking #{selectedThread?.bookingNumber}
            </p>

            <form onSubmit={handleCreateQuotation} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
                  Visit / Inspection Charge (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={visitCharge}
                  onChange={(e) => setVisitCharge(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-slate-50 dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
                  Labour / Service Charge (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={labourCost}
                  onChange={(e) => setLabourCost(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-slate-50 dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
                  Material / Hardware Cost (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={materialCost}
                  onChange={(e) => setMaterialCost(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-slate-50 dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-900/60 flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white">
                <span>Calculated Total:</span>
                <span className="text-[#0071E3] dark:text-[#2997FF] text-base">
                  ₹{Number(visitCharge || 0) + Number(labourCost || 0) + Number(materialCost || 0)}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
                  Notes / Work Description
                </label>
                <textarea
                  rows="2"
                  value={quoteNotes}
                  onChange={(e) => setQuoteNotes(e.target.value)}
                  placeholder="Includes 2 hours on-site repair, wire replacement, testing..."
                  className="w-full px-4 py-2 rounded-xl bg-slate-50 dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuoteModalOpen(false)}
                  className="flex-1 py-2.5 rounded-full border border-slate-200 dark:border-neutral-700 text-xs font-medium text-slate-600 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingQuote}
                  className="flex-1 py-2.5 rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-bold shadow-apple-sm transition"
                >
                  {submittingQuote ? 'Sending...' : 'Send Quotation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProviderMessages;

