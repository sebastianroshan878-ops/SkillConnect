import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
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
  Clock,
  ShieldCheck,
  ChevronRight,
  Image as ImageIcon,
  Paperclip,
  X,
  Mic,
  MicOff,
  Square,
  Play,
  Pause,
  Volume2,
  Languages
} from 'lucide-react';

const CustomerMessages = () => {
  const { token, user } = useAuth();
  const [searchParams] = useSearchParams();
  const partnerQueryId = searchParams.get('partner');
  const partnerQueryName = searchParams.get('partnerName');

  const [threads, setThreads] = useState([]);
  const [selectedThread, setSelectedThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [attachmentPreview, setAttachmentPreview] = useState('');
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);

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

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchThreads = async () => {
    try {
      const res = await fetch('/api/messages/threads', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        let loadedThreads = data.threads || [];

        // If user came via ?partner=<id>, check if that partner is already in threads
        if (partnerQueryId) {
          const existingThread = loadedThreads.find(
            (t) => (t.partnerId === partnerQueryId) || (t.otherUser?._id === partnerQueryId)
          );
          if (existingThread) {
            setSelectedThread(existingThread);
            selectThread(existingThread);
          } else {
            // Create a virtual inquiry thread
            const newThread = {
              partnerId: partnerQueryId,
              bookingId: null,
              otherUser: {
                _id: partnerQueryId,
                name: partnerQueryName || 'Service Provider'
              },
              serviceTitle: 'Pre-Booking Inquiry',
              lastMessage: 'Direct chat opened. Ask your questions!'
            };
            loadedThreads = [newThread, ...loadedThreads];
            setSelectedThread(newThread);
            selectThread(newThread);
          }
        } else if (loadedThreads.length > 0 && !selectedThread) {
          selectThread(loadedThreads[0]);
        }

        setThreads(loadedThreads);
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
  }, [partnerQueryId]);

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

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAttachment(file);
      setAttachmentPreview(URL.createObjectURL(file));
    }
  };

  const removeAttachment = () => {
    setAttachment(null);
    setAttachmentPreview('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if ((!newMessage.trim() && !attachment && !recordedAudioBlob) || !selectedThread) return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    }

    setSending(true);
    try {
      const recipientId = selectedThread.partnerId || selectedThread.otherUser?._id;
      const formData = new FormData();
      formData.append('content', newMessage.trim() || (recordedAudioBlob ? '🎤 Voice Message' : 'Photo Attachment'));
      if (selectedThread.bookingId) formData.append('bookingId', selectedThread.bookingId);
      if (recipientId) formData.append('recipientId', recipientId);
      if (attachment) formData.append('attachments', attachment);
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
        removeAttachment();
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

  const handleRespondQuotation = async (messageId, status) => {
    setActionLoading(messageId);
    try {
      const res = await fetch(`/api/messages/${messageId}/quotation`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      const data = await res.json();
      if (data.success && data.message) {
        setMessages((prev) =>
          prev.map((m) => (m._id === messageId ? data.message : m))
        );
        fetchThreads();
      } else {
        alert(data.message || 'Failed to update quotation');
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F7] dark:bg-[#0B0B0C] text-slate-900 dark:text-white flex transition-colors duration-200">
      <Sidebar role="customer" />

      <main className="flex-1 lg:pl-64 min-w-0 flex flex-col h-[calc(100vh-4rem)]">
        {/* Header */}
        <div className="bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl border-b border-slate-200/80 dark:border-neutral-800 px-6 py-4 flex-shrink-0 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              Direct Messages & Pre-Booking Inquiries
            </h1>
            <p className="text-xs text-slate-500 dark:text-neutral-400">
              Communicate directly with verified service professionals before and after booking
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 text-xs font-semibold border border-emerald-200/60 dark:border-emerald-900/40">
              <ShieldCheck className="w-3.5 h-3.5" />
              Direct Encrypted Chat
            </span>
          </div>
        </div>

        <div className="flex-1 flex overflow-hidden">
          {/* Threads Sidebar */}
          <div className="w-80 border-r border-slate-200/80 dark:border-neutral-800 bg-white/70 dark:bg-neutral-900/70 flex flex-col overflow-y-auto flex-shrink-0 backdrop-blur-md">
            <div className="p-4 border-b border-slate-100 dark:border-neutral-800">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-neutral-500">
                Conversation Channels
              </h3>
            </div>

            {loadingThreads ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-6 h-6 text-[#0071E3] animate-spin" />
              </div>
            ) : threads.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 dark:text-neutral-500">
                No active conversations yet. Click "Message Provider" on any provider profile to ask questions before booking.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-neutral-800">
                {threads.map((t, idx) => {
                  const threadId = t.bookingId || t.partnerId || idx;
                  const isSelected =
                    (selectedThread?.bookingId && selectedThread.bookingId === t.bookingId) ||
                    (selectedThread?.partnerId && selectedThread.partnerId === t.partnerId);

                  return (
                    <button
                      key={threadId}
                      onClick={() => selectThread(t)}
                      className={`w-full p-4 text-left transition flex items-start gap-3 ${
                        isSelected
                          ? 'bg-blue-50/80 dark:bg-blue-950/40 border-l-4 border-[#0071E3]'
                          : 'hover:bg-slate-50 dark:hover:bg-neutral-800/60'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#0071E3] to-[#2997FF] text-white font-bold flex items-center justify-center flex-shrink-0 text-sm shadow-apple-sm">
                        {t.otherUser?.name?.charAt(0) || 'P'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {t.otherUser?.name || 'Service Provider'}
                          </h4>
                          {t.bookingNumber && (
                            <span className="text-[10px] text-slate-400 dark:text-neutral-500">
                              #{t.bookingNumber}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#0071E3] font-medium truncate mt-0.5">
                          {t.serviceTitle || 'Inquiry & Consultation'}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-neutral-400 truncate mt-1">
                          {t.lastMessage || 'Open discussion'}
                        </p>
                      </div>
                    </button>
                  );
                })}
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
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-white font-bold flex items-center justify-center text-sm shadow-apple-sm">
                      {selectedThread.otherUser?.name?.charAt(0) || 'P'}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {selectedThread.otherUser?.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-neutral-400">
                        {selectedThread.bookingNumber
                          ? `Job: #${selectedThread.bookingNumber} • ${selectedThread.serviceTitle}`
                          : 'Pre-Booking Consultation & Trade Discussion'}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400 uppercase tracking-wider block">
                      Channel
                    </span>
                    <span className="text-xs font-bold text-emerald-600">
                      Live In-App
                    </span>
                  </div>
                </div>

                {/* Messages Stream */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {loadingMessages ? (
                    <div className="flex justify-center py-12">
                      <Loader2 className="w-6 h-6 text-[#0071E3] animate-spin" />
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="text-center py-16 text-slate-400 dark:text-neutral-500 text-xs">
                      No messages sent yet. Ask about availability, material costs, timing, or request a custom quote!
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

                            {/* Render Formal Quotation Card if present */}
                            {hasQuotation && (
                              <div className="mt-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-neutral-800 border border-slate-200/90 dark:border-neutral-700 text-slate-900 dark:text-white space-y-2">
                                <div className="flex items-center justify-between pb-2 border-b border-slate-200/60 dark:border-neutral-700">
                                  <div className="flex items-center gap-1.5 font-bold text-xs">
                                    <FileText className="w-4 h-4 text-[#0071E3]" />
                                    <span>Formal Job Quotation</span>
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

                                {/* Customer Actions for Quotation */}
                                {!isMe && m.quotation.status === 'pending' && (
                                  <div className="pt-2 flex items-center gap-2">
                                    <button
                                      onClick={() => handleRespondQuotation(m._id, 'accepted')}
                                      disabled={actionLoading === m._id}
                                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-1.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1 shadow-apple-sm transition"
                                    >
                                      <CheckCircle className="w-3.5 h-3.5" />
                                      Accept Quote
                                    </button>
                                    <button
                                      onClick={() => handleRespondQuotation(m._id, 'rejected')}
                                      disabled={actionLoading === m._id}
                                      className="flex-1 bg-rose-600 hover:bg-rose-700 text-white py-1.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1 shadow-apple-sm transition"
                                    >
                                      <XCircle className="w-3.5 h-3.5" />
                                      Decline
                                    </button>
                                  </div>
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
                  <div ref={messagesEndRef} />
                </div>

                {/* Attachment Preview Strip */}
                {attachmentPreview && (
                  <div className="px-4 py-2 bg-slate-50 dark:bg-neutral-800 border-t border-slate-200 dark:border-neutral-700 flex items-center gap-3">
                    <img
                      src={attachmentPreview}
                      alt="Attachment Preview"
                      className="w-12 h-12 object-cover rounded-xl border border-slate-300 dark:border-neutral-600 shadow-sm"
                    />
                    <div className="text-xs min-w-0 flex-1">
                      <p className="font-semibold truncate text-slate-900 dark:text-white">{attachment.name}</p>
                      <p className="text-[10px] text-slate-400">{(attachment.size / 1024).toFixed(1)} KB</p>
                    </div>
                    <button
                      type="button"
                      onClick={removeAttachment}
                      className="p-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-neutral-700 text-slate-500"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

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
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2 rounded-full text-slate-500 hover:text-[#0071E3] hover:bg-slate-100 dark:hover:bg-neutral-800 transition"
                    title="Attach Photo / Work Image"
                  >
                    <Paperclip className="w-4 h-4" />
                  </button>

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
                        : "Type message or use voice input..."
                    }
                    className="flex-1 px-4 py-2.5 rounded-full bg-slate-100 dark:bg-neutral-800 border-none text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
                  />

                  <button
                    type="submit"
                    disabled={sending || (!newMessage.trim() && !attachment && !recordedAudioBlob)}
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
                <span>Select a conversation thread to open the message history.</span>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default CustomerMessages;
