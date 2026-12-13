'use client';
import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import {
  MessageCircle, Search, X, Minus, Send, Mic, Square,
  Image as ImageIcon, Paperclip, Smile, Heart, CalendarCheck, User,
  Play, Pause, CheckCheck
} from 'lucide-react';

const EMOJI_LIST = ['❤️', '😍', '😂', '😮', '😢', '😡', '👍', '🙏', '🔥', '🎉', '🏠', '🏢', '📍', '💰', '📞', '🤝', '✨', '😊', '👌', '💯'];

interface Props {
  darkMode: boolean;
  currentUserId: string;
  externalChatUser?: any;
  onClearExternal?: () => void;
}

export default function FacebookMessenger({ darkMode, currentUserId, externalChatUser, onClearExternal }: Props) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'following' | 'unread' | 'spam'>('all');
  const [allProfiles, setAllProfiles] = useState<any[]>([]);
  const [followedIds, setFollowedIds] = useState<string[]>([]);
  const [chattedIds, setChattedIds] = useState<string[]>([]);
  const [activeChat, setActiveChat] = useState<any>(null);
  const [minimized, setMinimized] = useState(false);

  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (externalChatUser) {
      setActiveChat(externalChatUser);
      setMinimized(false);
      setDropdownOpen(false);
      if (onClearExternal) onClearExternal();
    }
  }, [externalChatUser]);

  useEffect(() => {
    let timer: any;
    if (recording) {
      setRecordSeconds(0);
      timer = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    }
    return () => clearInterval(timer);
  }, [recording]);

  useEffect(() => {
    if (!currentUserId) return;
    const loadData = async () => {
      const { data: profilesData } = await supabase.from('profiles').select('*').neq('id', currentUserId);
      const { data: followsData } = await supabase.from('follows').select('following_id').eq('follower_id', currentUserId);
      const { data: msgsData } = await supabase
        .from('messages')
        .select('sender_id, receiver_id')
        .or(`sender_id.eq.${currentUserId},receiver_id.eq.${currentUserId}`);

      const fIds = (followsData || []).map((f: any) => f.following_id);
      const cSet = new Set<string>();
      (msgsData || []).forEach((m: any) => {
        if (m.sender_id !== currentUserId) cSet.add(m.sender_id);
        if (m.receiver_id !== currentUserId) cSet.add(m.receiver_id);
      });

      setFollowedIds(fIds);
      setChattedIds(Array.from(cSet));
      if (profilesData) setAllProfiles(profilesData);
    };
    loadData();
  }, [currentUserId, dropdownOpen, activeChat]);

  useEffect(() => {
    if (!currentUserId || !activeChat) return;
    const fetchMessages = async () => {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${currentUserId},receiver_id.eq.${activeChat.id}),and(sender_id.eq.${activeChat.id},receiver_id.eq.${currentUserId})`)
        .order('created_at', { ascending: true });
      if (data) {
        setMessages((prev) => {
          if (prev.length !== data.length) {
            setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
          }
          return data;
        });
      }
    };
    fetchMessages();
    const interval = setInterval(fetchMessages, 2500);
    return () => clearInterval(interval);
  }, [currentUserId, activeChat]);

  const sendMessage = async (content: string, mediaUrl = '', mediaType = '') => {
    if ((!content.trim() && !mediaUrl) || !currentUserId || !activeChat) return;
    const payload = {
      sender_id: currentUserId,
      receiver_id: activeChat.id,
      content: content.trim(),
      media_url: mediaUrl,
      media_type: mediaType,
    };
    setText('');
    setShowEmoji(false);
    const { data } = await supabase.from('messages').insert([payload]).select().single();
    if (data) {
      setMessages((prev) => [...prev, data]);
      if (!chattedIds.includes(activeChat.id)) {
        setChattedIds((prev) => [...prev, activeChat.id]);
      }
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }
  };

  const handleFileUpload = async (file: File, type: 'image' | 'file') => {
    const path = `chat/${currentUserId}-${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from('media').upload(path, file);
    if (!error) {
      const url = supabase.storage.from('media').getPublicUrl(path).data.publicUrl;
      await sendMessage(type === 'image' ? 'Sent a photo' : file.name, url, type);
    }
  };

  const toggleVoiceRecord = async () => {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => audioChunksRef.current.push(e.data);
      recorder.onstop = async () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const path = `voice/${currentUserId}-${Date.now()}.webm`;
        const { error } = await supabase.storage.from('media').upload(path, blob);
        if (!error) {
          const url = supabase.storage.from('media').getPublicUrl(path).data.publicUrl;
          await sendMessage('Voice message', url, 'audio');
        }
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
    } catch {
      alert('Microphone permission denied!');
    }
  };

  const togglePlayVoice = (msgId: string, url: string) => {
    if (playingAudioId === msgId) {
      audioPlayerRef.current?.pause();
      setPlayingAudioId(null);
      return;
    }
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
    }
    const audio = new Audio(url);
    audioPlayerRef.current = audio;
    setPlayingAudioId(msgId);
    audio.play();
    audio.onended = () => setPlayingAudioId(null);
  };

  const visibleContacts = allProfiles.filter((c) => {
    if (filterTab === 'spam' && !c.is_blocked) return false;
    if (filterTab === 'following' && !followedIds.includes(c.id)) return false;

    const q = searchTerm.trim().toLowerCase();
    if (q) {
      const full = `${c.first_name || ''} ${c.last_name || ''} ${c.username || ''} @${c.username || ''}`.toLowerCase();
      return full.includes(q);
    }
    return followedIds.includes(c.id) || chattedIds.includes(c.id);
  });

  const lastSentMsgId = [...messages].reverse().find((m) => m.sender_id === currentUserId)?.id;

  return (
    <>
      <style>{`
        @keyframes fbWavePulse {
          0%, 100% { transform: scaleY(0.35); }
          50% { transform: scaleY(1); }
        }
        .fb-wave-bar {
          animation: fbWavePulse 0.7s ease-in-out infinite;
          transform-origin: center;
        }
        @keyframes smsSlideFromTop {
          0% { opacity: 0; transform: translateY(-100%); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .sms-edge-drawer {
          animation: smsSlideFromTop 0.36s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes smsIconFloat {
          0%, 100% { transform: scale(1) rotate(0deg); }
          50% { transform: scale(1.08) rotate(-6deg); }
        }
        .sms-icon-anim {
          animation: smsIconFloat 2.4s ease-in-out infinite;
        }
      `}</style>

      <div className="relative">
        {/* কালারফুল অ্যানিমেটেড SMS / Messenger বাটন */}
        <button
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className={`fb-btn w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center relative transition-all active:scale-90 shadow-md ${
            dropdownOpen
              ? 'bg-gradient-to-tr from-[#00B2FF] via-[#006AFF] to-[#A033FF] text-white ring-2 ring-[#006AFF]/40'
              : 'bg-gradient-to-tr from-[#00B2FF]/15 via-[#006AFF]/15 to-[#A033FF]/15 text-[#006AFF] border border-[#006AFF]/30 hover:from-[#00B2FF] hover:to-[#A033FF] hover:text-white'
          }`}
          title="SMS / Messenger"
        >
          <MessageCircle className="w-5 h-5 sms-icon-anim fill-current/15" />
          {(followedIds.length > 0 || chattedIds.length > 0) && (
            <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 border-2 border-white animate-pulse shadow" />
          )}
        </button>

        {dropdownOpen && (
          <>
            <div onClick={() => setDropdownOpen(false)} className="fixed inset-0 z-40 bg-black/25 sm:bg-black/10" />
            <div
              className={`sms-edge-drawer fixed right-0 top-14 sm:top-16 z-50 w-full sm:w-[410px] h-[calc(100vh-3.5rem)] sm:h-[calc(100vh-4rem)] shadow-2xl border-l flex flex-col overflow-hidden ${
                darkMode ? 'bg-[#242526] border-[#3E4042] text-[#E4E6EB]' : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              {/* কালারফুল হেডার */}
              <div className="p-4 pb-3 space-y-3 bg-gradient-to-r from-[#00B2FF]/10 via-[#006AFF]/10 to-[#A033FF]/10 border-b border-slate-500/15 shrink-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#00B2FF] via-[#006AFF] to-[#A033FF] text-white flex items-center justify-center shadow">
                      <MessageCircle className="w-4 h-4 fill-current" />
                    </span>
                    <h3 className="font-extrabold text-2xl tracking-tight bg-gradient-to-r from-[#006AFF] to-[#A033FF] bg-clip-text text-transparent">
                      Chats & SMS
                    </h3>
                  </div>
                  <button onClick={() => setDropdownOpen(false)} className="p-2 rounded-full bg-slate-500/10 hover:bg-slate-500/20 transition">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-full text-base border ${darkMode ? 'bg-[#3A3B3C] border-[#4E4F50]' : 'bg-white border-slate-200 shadow-2xs'}`}>
                  <Search className="w-5 h-5 text-[#006AFF] shrink-0" />
                  <input
                    type="text"
                    placeholder="Search @username or name to SMS..."
                    className="bg-transparent outline-none w-full text-[15px] font-medium"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  {searchTerm && (
                    <button onClick={() => setSearchTerm('')} className="opacity-60 hover:opacity-100">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 text-sm font-bold overflow-x-auto pb-0.5">
                  {(['all', 'following', 'unread', 'spam'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setFilterTab(t)}
                      className={`px-3.5 py-1.5 rounded-full capitalize transition shrink-0 ${
                        filterTab === t
                          ? 'bg-gradient-to-r from-[#006AFF] to-[#A033FF] text-white shadow-xs'
                          : 'opacity-75 hover:bg-slate-500/10'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-1.5 pb-20 sm:pb-6">
                {visibleContacts.length === 0 ? (
                  <div className="text-center py-16 px-5 space-y-2">
                    <p className="text-base font-extrabold opacity-80">
                      {searchTerm ? `No user found for "${searchTerm}"` : 'No chats or followed users yet'}
                    </p>
                    <p className="text-xs opacity-65 leading-relaxed">
                      {searchTerm
                        ? 'Check spelling or search with exact @username'
                        : 'Only people you Follow, people you SMS, or users you search by @username appear here!'}
                    </p>
                  </div>
                ) : (
                  visibleContacts.map((c) => {
                    const isFollowed = followedIds.includes(c.id);
                    const hasChatted = chattedIds.includes(c.id);
                    return (
                      <div
                        key={c.id}
                        onClick={() => { setActiveChat(c); setMinimized(false); setDropdownOpen(false); }}
                        className="p-2.5 rounded-xl flex items-center gap-3.5 cursor-pointer hover:bg-[#006AFF]/10 active:scale-[0.99] transition"
                      >
                        <div className="relative w-14 h-14 rounded-full bg-gradient-to-tr from-[#00B2FF] to-[#A033FF] text-white font-bold text-xl flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
                          {c.avatar_url ? <img src={c.avatar_url} alt="" className="w-full h-full object-cover" /> : (c.first_name?.[0] || <User className="w-6 h-6" />)}
                          <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white" />
                        </div>
                        <div className="truncate flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="font-bold text-base truncate">{c.first_name} {c.last_name}</p>
                            {isFollowed && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#006AFF]/15 text-[#006AFF] shrink-0">
                                Following
                              </span>
                            )}
                            {!isFollowed && hasChatted && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600 shrink-0">
                                SMS
                              </span>
                            )}
                          </div>
                          <p className="text-sm opacity-75 truncate">@{c.username || 'member'} • Tap to SMS</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </>
        )}

        {activeChat && (
          <div className="fixed bottom-15 md:bottom-0 right-0 left-0 sm:left-auto sm:right-0 z-50 flex items-end justify-end">
            {minimized ? (
              <div onClick={() => setMinimized(false)} className="m-3 relative cursor-pointer group">
                <div className="w-15 h-15 rounded-full border-2 border-[#006AFF] shadow-xl overflow-hidden bg-gradient-to-tr from-[#00B2FF] to-[#A033FF] text-white font-bold text-xl flex items-center justify-center transition-transform group-hover:scale-105">
                  {activeChat.avatar_url ? <img src={activeChat.avatar_url} alt="" className="w-full h-full object-cover" /> : activeChat.first_name?.[0]}
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); setActiveChat(null); }}
                  className="absolute -top-1 -right-1 bg-slate-800 text-white rounded-full p-1 shadow"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className={`sms-edge-drawer w-full sm:w-[400px] max-w-full rounded-t-2xl sm:rounded-tr-none shadow-2xl border flex flex-col overflow-hidden ${darkMode ? 'bg-[#242526] border-[#3E4042] text-[#E4E6EB]' : 'bg-white border-slate-200 text-slate-900'}`}>
                <div className={`px-4 py-3 border-b flex items-center justify-between bg-gradient-to-r from-[#00B2FF]/10 to-[#A033FF]/10 ${darkMode ? 'border-[#3E4042]' : 'border-slate-100'}`}>
                  <div className="flex items-center gap-3 truncate">
                    <div className="relative w-11 h-11 rounded-full bg-gradient-to-tr from-[#00B2FF] to-[#A033FF] text-white font-bold text-base flex items-center justify-center overflow-hidden shrink-0">
                      {activeChat.avatar_url ? <img src={activeChat.avatar_url} alt="" className="w-full h-full object-cover" /> : activeChat.first_name?.[0]}
                      <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
                    </div>
                    <div className="truncate">
                      <p className="font-bold text-base truncate">{activeChat.first_name} {activeChat.last_name}</p>
                      <p className="text-xs text-emerald-500 font-semibold">Active now</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setMinimized(true)} className="p-2 rounded-full hover:bg-slate-500/15 text-[#006AFF]"><Minus className="w-5 h-5" /></button>
                    <button onClick={() => setActiveChat(null)} className="p-2 rounded-full hover:bg-slate-500/15 text-[#006AFF]"><X className="w-5 h-5" /></button>
                  </div>
                </div>

                <div className={`h-80 sm:h-96 p-3.5 overflow-y-auto space-y-2.5 ${darkMode ? 'bg-[#18191A]' : 'bg-[#F0F2F5]/60'}`}>
                  {messages.length === 0 && (
                    <p className="text-center text-sm opacity-60 mt-20">Send a voice note, photo, file, or visit request!</p>
                  )}
                  {messages.map((m) => {
                    const isMine = m.sender_id === currentUserId;
                    const isLastSent = m.id === lastSentMsgId;
                    const isPlaying = playingAudioId === m.id;

                    return (
                      <div key={m.id} className="space-y-1">
                        <div className={`flex items-end gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}>
                          {!isMine && (
                            <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#00B2FF] to-[#A033FF] text-white text-xs font-bold flex items-center justify-center overflow-hidden shrink-0">
                              {activeChat.avatar_url ? <img src={activeChat.avatar_url} alt="" className="w-full h-full object-cover" /> : activeChat.first_name?.[0]}
                            </div>
                          )}

                          <div className={`px-3.5 py-2.5 rounded-2xl max-w-[80%] text-[15px] leading-relaxed space-y-1.5 shadow-2xs ${isMine ? 'bg-gradient-to-r from-[#006AFF] to-[#7A33FF] text-white rounded-br-sm' : darkMode ? 'bg-[#3A3B3C] text-white rounded-bl-sm' : 'bg-white text-slate-900 rounded-bl-sm'}`}>
                            {m.media_type === 'image' && m.media_url && (
                              <img src={m.media_url} alt="" className="rounded-xl max-h-48 object-cover" />
                            )}

                            {m.media_type === 'audio' && m.media_url && (
                              <div className="flex items-center gap-2.5 py-1 min-w-[195px]">
                                <button
                                  type="button"
                                  onClick={() => togglePlayVoice(m.id, m.media_url)}
                                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition active:scale-90 ${isMine ? 'bg-white text-[#006AFF]' : 'bg-[#006AFF] text-white'}`}
                                >
                                  {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                                </button>
                                <div className="flex items-center gap-[3px] h-7 flex-1">
                                  {[45, 85, 60, 100, 50, 90, 70, 40, 95, 65, 80, 55, 75, 45].map((h, idx) => (
                                    <span
                                      key={idx}
                                      style={{ height: `${h}%`, animationDelay: `${idx * 0.08}s` }}
                                      className={`w-[3px] rounded-full transition-all ${isPlaying ? 'fb-wave-bar' : ''} ${isMine ? 'bg-white/90' : 'bg-[#006AFF]'}`}
                                    />
                                  ))}
                                </div>
                              </div>
                            )}

                            {m.media_type === 'file' && m.media_url && (
                              <a href={m.media_url} target="_blank" rel="noreferrer" className="underline font-bold block text-sm">
                                📎 {m.content}
                              </a>
                            )}

                            {m.media_type !== 'file' && m.media_type !== 'audio' && m.content && (
                              <p className="break-words">{m.content}</p>
                            )}
                          </div>
                        </div>

                        {isMine && isLastSent && (
                          <div className="flex items-center justify-end gap-1 pr-0.5">
                            <span className="text-[11px] opacity-60 font-medium">Sent</span>
                            <div className="w-4 h-4 rounded-full bg-[#006AFF] text-white text-[9px] font-bold flex items-center justify-center overflow-hidden border border-white shadow-2xs">
                              {activeChat.avatar_url ? (
                                <img src={activeChat.avatar_url} alt="" className="w-full h-full object-cover" />
                              ) : (
                                activeChat.first_name?.[0] || <CheckCheck className="w-2.5 h-2.5" />
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <div ref={chatEndRef} />
                </div>

                <div className="px-2.5 py-2 border-t border-slate-500/15 flex gap-1.5 overflow-x-auto text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => sendMessage('আমি আগামীকাল বিকাল ৫টায় বাসাটি দেখতে আসতে চাই।')}
                    className="px-2.5 py-1.5 rounded-lg bg-[#006AFF]/15 text-[#006AFF] flex items-center gap-1 shrink-0 hover:bg-[#006AFF]/25 transition"
                  >
                    <CalendarCheck className="w-3.5 h-3.5" /> আগামীকাল ফ্ল্যাট ভিজিট
                  </button>
                  <button
                    type="button"
                    onClick={() => sendMessage('বাসাটির গুগল ম্যাপ লোকেশন দেবেন?')}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-600 shrink-0 hover:bg-emerald-500/25 transition"
                  >
                    📍 লোকেশন চান
                  </button>
                </div>

                {showEmoji && (
                  <div className={`p-2.5 border-t grid grid-cols-10 gap-1 text-xl ${darkMode ? 'bg-[#242526] border-[#3E4042]' : 'bg-slate-50'}`}>
                    {EMOJI_LIST.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setText((prev) => prev + em)}
                        className="hover:scale-125 active:scale-95 transition p-0.5 rounded"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => { e.preventDefault(); sendMessage(text); }}
                  className="p-2.5 border-t border-slate-500/20 flex items-center gap-1.5"
                >
                  <button
                    type="button"
                    onClick={toggleVoiceRecord}
                    className={`p-2 rounded-full transition shrink-0 ${recording ? 'bg-rose-500 text-white animate-pulse' : 'text-[#006AFF] hover:bg-slate-500/15'}`}
                    title={recording ? 'Stop & Send Voice' : 'Record Voice Message'}
                  >
                    {recording ? <Square className="w-4 h-4 fill-current" /> : <Mic className="w-5 h-5" />}
                  </button>

                  {!recording && (
                    <>
                      <label className="p-2 rounded-full text-[#006AFF] hover:bg-slate-500/15 cursor-pointer shrink-0">
                        <ImageIcon className="w-5 h-5" />
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => { if (e.target.files?.[0]) handleFileUpload(e.target.files[0], 'image'); }} />
                      </label>
                      <label className="p-2 rounded-full text-[#006AFF] hover:bg-slate-500/15 cursor-pointer shrink-0">
                        <Paperclip className="w-5 h-5" />
                        <input type="file" className="hidden" onChange={(e) => { if (e.target.files?.[0]) handleFileUpload(e.target.files[0], 'file'); }} />
                      </label>
                    </>
                  )}

                  {recording ? (
                    <div className="flex-1 flex items-center justify-between px-3.5 py-2 rounded-full bg-rose-500/15 text-rose-500 font-bold text-sm">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                        <span>0:{recordSeconds < 10 ? `0${recordSeconds}` : recordSeconds}</span>
                      </div>
                      <div className="flex items-center gap-[3px] h-5">
                        {[40, 90, 55, 100, 70, 85, 45, 95, 60, 80].map((h, i) => (
                          <span
                            key={i}
                            style={{ height: `${h}%`, animationDelay: `${i * 0.07}s` }}
                            className="w-[3px] bg-rose-500 rounded-full fb-wave-bar"
                          />
                        ))}
                      </div>
                      <span className="text-xs">Tap ■ to send</span>
                    </div>
                  ) : (
                    <div className={`flex-1 flex items-center rounded-full px-3.5 py-2 ${darkMode ? 'bg-[#3A3B3C]' : 'bg-[#F0F2F5]'}`}>
                      <input
                        type="text"
                        placeholder="Aa / লিখুন..."
                        className="bg-transparent outline-none w-full text-[15px]"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => setShowEmoji(!showEmoji)}
                        className="text-[#006AFF] ml-1.5 hover:scale-110 transition"
                      >
                        <Smile className="w-5 h-5" />
                      </button>
                    </div>
                  )}

                  {!recording && (
                    text.trim() ? (
                      <button type="submit" className="p-2 text-[#006AFF] hover:scale-110 transition shrink-0">
                        <Send className="w-5 h-5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => sendMessage('❤️')}
                        className="p-2 text-rose-500 hover:scale-125 active:scale-95 transition shrink-0"
                      >
                        <Heart className="w-5 h-5 fill-current" />
                      </button>
                    )
                  )}
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}

