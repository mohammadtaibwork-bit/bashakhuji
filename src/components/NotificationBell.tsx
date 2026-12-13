'use client';
import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { Bell, Heart, MessageSquare, UserPlus, Sparkles, X, CheckCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface Props {
  darkMode: boolean;
  currentUserId: string;
}

export default function NotificationBell({ darkMode, currentUserId }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [ringing, setRinging] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!currentUserId) return;

    const loadNotifications = async () => {
      const { data: profiles } = await supabase.from('profiles').select('id, first_name, last_name, avatar_url');
      const profMap: Record<string, any> = {};
      (profiles || []).forEach((p: any) => { profMap[p.id] = p; });

      const { data: myPosts } = await supabase.from('posts').select('id, title').eq('user_id', currentUserId);
      const myPostIds = (myPosts || []).map((p: any) => p.id);
      const postTitleMap: Record<string, string> = {};
      (myPosts || []).forEach((p: any) => { postTitleMap[p.id] = p.title || 'your property post'; });

      const allNotifs: any[] = [];

      if (myPostIds.length > 0) {
        const { data: reacts } = await supabase
          .from('post_reactions')
          .select('*')
          .in('post_id', myPostIds)
          .neq('user_id', currentUserId)
          .order('created_at', { ascending: false })
          .limit(10);

        (reacts || []).forEach((r: any) => {
          allNotifs.push({
            id: `react-${r.id || `${r.user_id}-${r.post_id}`}`,
            type: 'like',
            actor: profMap[r.user_id],
            text: `reacted (${r.reaction_type || '❤️'}) on "${postTitleMap[r.post_id]}"`,
            time: r.created_at || new Date().toISOString(),
            link: '/profile',
          });
        });

        const { data: comms } = await supabase
          .from('post_comments')
          .select('*')
          .in('post_id', myPostIds)
          .neq('user_id', currentUserId)
          .order('created_at', { ascending: false })
          .limit(10);

        (comms || []).forEach((c: any) => {
          allNotifs.push({
            id: `comm-${c.id}`,
            type: 'comment',
            actor: profMap[c.user_id],
            text: `commented: "${(c.content || '').slice(0, 35)}..."`,
            time: c.created_at || new Date().toISOString(),
            link: '/profile',
          });
        });
      }

      const { data: follows } = await supabase
        .from('follows')
        .select('*')
        .eq('following_id', currentUserId)
        .order('created_at', { ascending: false })
        .limit(10);

      (follows || []).forEach((f: any) => {
        allNotifs.push({
          id: `follow-${f.follower_id}`,
          type: 'follow',
          actor: profMap[f.follower_id],
          text: 'started following you on BashaKhuji',
          time: f.created_at || new Date().toISOString(),
          link: `/profile?user=${f.follower_id}`,
        });
      });

      const { data: latestPosts } = await supabase
        .from('posts')
        .select('*')
        .neq('user_id', currentUserId)
        .order('created_at', { ascending: false })
        .limit(5);

      (latestPosts || []).forEach((lp: any) => {
        allNotifs.push({
          id: `post-${lp.id}`,
          type: 'update',
          actor: profMap[lp.user_id],
          text: `posted new property: "${(lp.title || 'New House Listing').slice(0, 35)}"`,
          time: lp.created_at,
          link: '/',
        });
      });

      allNotifs.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
      const finalItems = allNotifs.slice(0, 20);

      setItems((prev) => {
        if (finalItems.length > prev.length) {
          setRinging(true);
          setTimeout(() => setRinging(false), 1800);
        }
        return finalItems;
      });

      const lastSeen = Number(localStorage.getItem(`bk_notif_seen_${currentUserId}`) || 0);
      const fresh = finalItems.filter((n) => new Date(n.time).getTime() > lastSeen).length;
      setUnreadCount(fresh);
    };

    loadNotifications();
    const timer = setInterval(loadNotifications, 5000);
    return () => clearInterval(timer);
  }, [currentUserId]);

  const handleToggleOpen = () => {
    const nextState = !open;
    setOpen(nextState);
    if (nextState && currentUserId) {
      localStorage.setItem(`bk_notif_seen_${currentUserId}`, String(Date.now()));
      setUnreadCount(0);
    }
  };

  const getBadgeIcon = (type: string) => {
    if (type === 'like') return <span className="w-5 h-5 rounded-full bg-gradient-to-tr from-rose-500 to-pink-500 text-white flex items-center justify-center shadow"><Heart className="w-3 h-3 fill-current" /></span>;
    if (type === 'comment') return <span className="w-5 h-5 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-500 text-white flex items-center justify-center shadow"><MessageSquare className="w-3 h-3 fill-current" /></span>;
    if (type === 'follow') return <span className="w-5 h-5 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 text-white flex items-center justify-center shadow"><UserPlus className="w-3 h-3" /></span>;
    return <span className="w-5 h-5 rounded-full bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center shadow"><Sparkles className="w-3 h-3" /></span>;
  };

  return (
    <div ref={dropdownRef} className="relative">
      <style>{`
        @keyframes bellShake {
          0%, 100% { transform: rotate(0deg); }
          15% { transform: rotate(18deg); }
          30% { transform: rotate(-16deg); }
          45% { transform: rotate(12deg); }
          60% { transform: rotate(-10deg); }
          75% { transform: rotate(6deg); }
        }
        .animate-bell-ring {
          animation: bellShake 1.1s ease-in-out infinite;
          transform-origin: top center;
        }
        @keyframes popScale {
          0% { opacity: 0; transform: scale(0.9) translateY(-8px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        .notif-popup-card {
          animation: popScale 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>

      <button
        type="button"
        onClick={handleToggleOpen}
        className={`fb-btn w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center relative transition-all active:scale-90 ${
          open
            ? 'bg-gradient-to-tr from-pink-500 via-rose-500 to-amber-500 text-white shadow-lg shadow-rose-500/30'
            : unreadCount > 0
            ? 'bg-gradient-to-tr from-rose-500/15 to-amber-500/15 text-rose-500 border border-rose-500/30'
            : darkMode
            ? 'bg-[#3A3B3C] text-amber-400 hover:bg-[#4E4F50]'
            : 'bg-gradient-to-tr from-pink-50 to-amber-50 text-rose-600 border border-rose-200/70'
        }`}
        title="Notifications"
      >
        <Bell className={`w-5 h-5 ${unreadCount > 0 || ringing ? 'animate-bell-ring' : ''}`} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-gradient-to-r from-rose-600 via-pink-600 to-orange-500 text-white text-[11px] font-extrabold flex items-center justify-center border-2 border-white shadow-md animate-bounce">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className={`notif-popup-card fixed sm:absolute right-2 left-2 sm:left-auto sm:right-0 top-15 sm:top-12 z-50 sm:w-[390px] max-w-[96vw] rounded-2xl shadow-2xl border overflow-hidden ${
            darkMode ? 'bg-[#242526] border-[#3E4042] text-[#E4E6EB]' : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div className="px-4 py-3.5 bg-gradient-to-r from-rose-500 via-pink-600 to-amber-500 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 animate-bell-ring" />
              <h3 className="font-extrabold text-lg tracking-tight">Notifications</h3>
            </div>
            <button onClick={() => setOpen(false)} className="p-1.5 rounded-full bg-white/20 hover:bg-white/30 transition">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="max-h-[62vh] sm:max-h-[410px] overflow-y-auto divide-y divide-slate-500/10">
            {items.length === 0 ? (
              <div className="py-12 px-4 text-center space-y-2">
                <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
                  <CheckCheck className="w-6 h-6" />
                </div>
                <p className="font-bold text-base">All caught up!</p>
                <p className="text-xs opacity-65">Likes, comments, followers & new property alerts will pop up here.</p>
              </div>
            ) : (
              items.map((n) => (
                <div
                  key={n.id}
                  onClick={() => { setOpen(false); router.push(n.link); }}
                  className="p-3.5 flex items-start gap-3 cursor-pointer hover:bg-rose-500/5 transition"
                >
                  <div className="relative shrink-0">
                    <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-[#2374E1] to-indigo-500 text-white font-bold text-base flex items-center justify-center overflow-hidden">
                      {n.actor?.avatar_url ? (
                        <img src={n.actor.avatar_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        n.actor?.first_name?.[0] || 'B'
                      )}
                    </div>
                    <div className="absolute -bottom-1 -right-1">
                      {getBadgeIcon(n.type)}
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm leading-snug">
                      <span className="font-extrabold">
                        {n.actor ? `${n.actor.first_name || ''} ${n.actor.last_name || ''}`.trim() : 'BashaKhuji Member'}
                      </span>{' '}
                      <span className="opacity-85">{n.text}</span>
                    </p>
                    <p className="text-[11px] font-semibold text-rose-500 mt-1">
                      {new Date(n.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • Tap to view
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

