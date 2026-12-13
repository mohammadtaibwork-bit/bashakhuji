'use client';
import { useEffect, useState, Suspense } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTheme } from '@/lib/useTheme';
import Logo from '@/components/Logo';
import { Send, ArrowLeft, User, MessageCircle, CalendarCheck, ShieldAlert, Moon, Sun } from 'lucide-react';

function ChatContent() {
  const router = useRouter();
  const { darkMode, toggleTheme } = useTheme();
  const searchParams = useSearchParams();
  const initialTo = searchParams.get('to');

  const [me, setMe] = useState<any>(null);
  const [contacts, setContacts] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState('');
  const [reported, setReported] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push('/auth');
      setMe(user);

      const { data: allProfiles } = await supabase.from('profiles').select('*').neq('id', user.id);
      if (allProfiles) {
        setContacts(allProfiles);
        if (initialTo) {
          const target = allProfiles.find((p) => p.id === initialTo);
          if (target) setSelectedUser(target);
        } else if (allProfiles.length > 0) {
          setSelectedUser(allProfiles[0]);
        }
      }
    };
    load();
  }, [initialTo, router]);

  useEffect(() => {
    if (!me || !selectedUser) return;
    const fetchMsgs = async () => {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${me.id},receiver_id.eq.${selectedUser.id}),and(sender_id.eq.${selectedUser.id},receiver_id.eq.${me.id})`)
        .order('created_at', { ascending: true });
      if (data) setMessages(data);
    };
    fetchMsgs();
    const interval = setInterval(fetchMsgs, 3000);
    return () => clearInterval(interval);
  }, [me, selectedUser]);
  const sendText = async (msgContent: string) => {
    if (!msgContent.trim() || !me || !selectedUser) return;
    const newMsg = { sender_id: me.id, receiver_id: selectedUser.id, content: msgContent.trim() };
    setText('');
    const { data } = await supabase.from('messages').insert([newMsg]).select().single();
    if (data) setMessages((prev) => [...prev, data]);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    sendText(text);
  };

  const handleReportUser = async () => {
    if (!me || !selectedUser) return;
    await supabase.from('reports').insert([{
      reporter_id: me.id,
      reported_user_id: selectedUser.id,
      reason: 'Reported from Messenger chat for suspicious/fake listing'
    }]);
    setReported(true);
  };
  return (
    <div className={`min-h-screen flex flex-col transition-colors ${darkMode ? 'bg-[#18191A] text-[#E4E6EB]' : 'bg-[#F0F2F5] text-slate-900'}`}>
      <header className={`h-14 border-b px-4 flex items-center justify-between shadow-xs ${darkMode ? 'bg-[#242526] border-[#3E4042]' : 'bg-white border-slate-200'}`}>
        <div className="flex items-center gap-3">
          <button onClick={() => router.push('/')} className="p-2 rounded-full hover:bg-slate-500/15"><ArrowLeft className="w-5 h-5" /></button>
          <Logo size="sm" />
        </div>
        <div className="flex items-center gap-3">
          <span className="font-bold text-sm text-[#2374E1] hidden sm:flex items-center gap-1.5"><MessageCircle className="w-4 h-4" /> BashaKhuji Messenger</span>
          <button onClick={toggleTheme} className={`p-2 rounded-full ${darkMode ? 'bg-[#3A3B3C] text-yellow-400' : 'bg-[#E4E6EB]'}`}>
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <div className={`max-w-5xl w-full mx-auto flex-1 my-4 rounded-2xl shadow-sm border overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[76vh] ${darkMode ? 'bg-[#242526] border-[#3E4042]' : 'bg-white border-slate-200'}`}>
        <div className={`md:col-span-4 border-r p-3 space-y-2 ${darkMode ? 'border-[#3E4042] bg-[#18191A]/50' : 'bg-slate-50/70'}`}>
          <h2 className="font-bold text-base px-2 py-1">Chats & Owners</h2>
          {contacts.length === 0 ? (
            <p className="text-xs opacity-60 p-3">No other users registered yet. Open an Incognito tab to create a 2nd account and test live chat!</p>
          ) : (
            contacts.map((c) => (
              <div
                key={c.id}
                onClick={() => { setSelectedUser(c); setReported(false); }}
                className={`p-2.5 rounded-xl flex items-center gap-3 cursor-pointer transition ${selectedUser?.id === c.id ? 'bg-[#2374E1] text-white' : 'hover:bg-slate-500/10'}`}
              >
                <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center overflow-hidden shrink-0">
                  {c.avatar_url ? <img src={c.avatar_url} alt="" className="w-full h-full object-cover" /> : (c.first_name?.[0] || <User className="w-5 h-5" />)}
                </div>
                <div className="truncate">
                  <p className="font-bold text-sm truncate">{c.first_name} {c.last_name}</p>
                  <p className={`text-xs truncate ${selectedUser?.id === c.id ? 'text-blue-100' : 'opacity-60'}`}>@{c.username}</p>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="md:col-span-8 flex flex-col justify-between">
          {selectedUser ? (
            <>
              <div className={`p-3.5 border-b flex items-center justify-between ${darkMode ? 'border-[#3E4042]' : ''}`}>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#2374E1] text-white font-bold flex items-center justify-center overflow-hidden">
                    {selectedUser.avatar_url ? <img src={selectedUser.avatar_url} alt="" className="w-full h-full object-cover" /> : selectedUser.first_name?.[0]}
                  </div>
                  <div>
                    <p className="font-bold text-sm">{selectedUser.first_name} {selectedUser.last_name}</p>
                    <p className="text-[11px] text-emerald-500 font-semibold">● Active on BashaKhuji</p>
                  </div>
                </div>
                <button onClick={handleReportUser} className="px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-500 text-xs font-bold flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5" /> {reported ? 'Reported ✓' : 'Block & Report'}
                </button>
              </div>

              <div className={`flex-1 p-4 space-y-2.5 overflow-y-auto max-h-[48vh] ${darkMode ? 'bg-[#18191A]/40' : 'bg-[#F0F2F5]/60'}`}>
                {messages.length === 0 ? (
                  <p className="text-center text-xs opacity-60 my-10">Say hello or send a quick Visit Request below!</p>
                ) : (
                  messages.map((m) => {
                    const isMine = m.sender_id === me?.id;
                    return (
                      <div key={m.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                        <div className={`px-4 py-2 rounded-2xl max-w-xs text-sm shadow-xs ${isMine ? 'bg-[#2374E1] text-white rounded-br-none' : darkMode ? 'bg-[#3A3B3C] text-white rounded-bl-none' : 'bg-white text-slate-800 rounded-bl-none'}`}>
                          {m.content}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* ধাপ ৫: রেডিমেড "Schedule a Visit" বাটনসমূহ */}
              <div className={`px-3 pt-2 pb-1 border-t flex gap-1.5 overflow-x-auto text-[11px] font-bold ${darkMode ? 'border-[#3E4042]' : ''}`}>
                <button type="button" onClick={() => sendText('📅 ভিজিট রিকোয়েস্ট: আমি আগামীকাল বিকাল ৪টায় বাসাটি দেখতে আসতে চাই।')} className="px-2.5 py-1.5 rounded-lg bg-emerald-600/15 text-emerald-600 whitespace-nowrap flex items-center gap-1 shrink-0">
                  <CalendarCheck className="w-3.5 h-3.5" /> আগামীকাল বিকাল ৪টায় ভিজিট
                </button>
                <button type="button" onClick={() => sendText('📍 লোকেশন: বাসাটির সঠিক লোকেশন ও গুগল ম্যাপ লিংকটি শেয়ার করবেন?')} className="px-2.5 py-1.5 rounded-lg bg-blue-500/15 text-blue-500 whitespace-nowrap shrink-0">
                  📍 সঠিক লোকেশন চান
                </button>
                <button type="button" onClick={() => sendText('💰 ভাড়া ও অ্যাডভান্স: বাসাটি কি এখনো খালি আছে? সর্বনিম্ন ভাড়া কত হবে?')} className="px-2.5 py-1.5 rounded-lg bg-indigo-500/15 text-indigo-500 whitespace-nowrap shrink-0">
                  💰 খালি আছে কি না জানুন
                </button>
              </div>

              <form onSubmit={handleSend} className="p-3 flex gap-2">
                <input type="text" placeholder="Type a message..." className={`flex-1 px-4 py-2.5 rounded-full outline-none text-sm ${darkMode ? 'bg-[#3A3B3C] text-white' : 'bg-[#F0F2F5]'}`} value={text} onChange={(e) => setText(e.target.value)} />
                <button className="p-2.5 rounded-full bg-[#2374E1] hover:bg-[#1B64C8] text-white transition active:scale-95">
                  <Send className="w-5 h-5" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center opacity-60 text-sm">Select a person to start chatting</div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">Loading Messenger...</div>}>
      <ChatContent />
    </Suspense>
  );
}
