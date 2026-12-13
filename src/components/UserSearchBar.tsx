'use client';
import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { Search, X, UserCheck, Loader2 } from 'lucide-react';

interface UserSearchBarProps {
  darkMode: boolean;
  currentUserId?: string;
  hidden?: boolean; // Filter ওপেন থাকলে গায়েব হওয়ার জন্য
}

export default function UserSearchBar({ darkMode, currentUserId, hidden }: UserSearchBarProps) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Filter ওপেন হলে সার্চ বারটিও বন্ধ ও গায়েব হয়ে যাবে
  useEffect(() => {
    if (hidden) setExpanded(false);
  }, [hidden]);

  // বাইরে ক্লিক করলে সার্চ বার ছোট হয়ে যাবে
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setExpanded(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleOpenSearch = () => {
    setExpanded(true);
    setTimeout(() => {
      inputRef.current?.focus();
    }, 150);
  };

  useEffect(() => {
    if (!expanded) return;

    const timer = setTimeout(async () => {
      setLoading(true);
      const clean = query.trim();

      let req = supabase
        .from('profiles')
        .select('id, first_name, last_name, username, avatar_url, city, profession')
        .limit(50);

      if (clean) {
        req = req.or(`first_name.ilike.%${clean}%,last_name.ilike.%${clean}%,username.ilike.%${clean}%`);
      }

      const { data } = await req;
      setResults(data || []);
      setLoading(false);
    }, 200);

    return () => clearTimeout(timer);
  }, [query, expanded]);

  // Filter খোলা থাকলে কিছুই দেখাবে না (গায়েব থাকবে)
  if (hidden) return null;

  return (
    <div
      ref={containerRef}
     className="fixed top-[56px] sm:top-[68px] left-2.5 sm:left-4 z-30 flex flex-col items-start"
    >
      {/* ছোট গোল আইকন যা ক্লিক করলে ডান দিকে লম্বা হবে */}
      <div
        onClick={() => {
          if (!expanded) handleOpenSearch();
        }}
        className={`flex items-center transition-all duration-300 ease-out rounded-full border shadow-lg overflow-hidden ${
          expanded
            ? 'w-[88vw] sm:w-80 md:w-96 px-3.5 py-2'
            : 'w-10 h-10 sm:w-11 sm:h-11 justify-center cursor-pointer hover:scale-105 active:scale-95'
        } ${
          darkMode
            ? 'bg-[#242526] border-[#3E4042] text-[#E4E6EB]'
            : 'bg-white border-slate-200 text-slate-800'
        }`}
      >
        <Search className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 text-[#2374E1] ${expanded ? 'mr-2.5' : ''}`} />

        {expanded && (
          <>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search people by name..."
              className="w-full bg-transparent text-xs sm:text-sm font-semibold outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setQuery('');
                  inputRef.current?.focus();
                }}
                className="p-1 rounded-full hover:bg-slate-500/20 mr-1"
              >
                <X className="w-3.5 h-3.5 opacity-70" />
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setExpanded(false);
              }}
              className="text-xs font-bold text-[#2374E1] hover:underline pl-1.5 shrink-0"
            >
              Close
            </button>
          </>
        )}
      </div>

      {/* নিচে লম্বা সিরিয়াল ইউজার সাজেশন লিস্ট */}
      {expanded && (
        <div
          className={`mt-2 w-[88vw] sm:w-80 md:w-96 max-h-[72vh] overflow-y-auto rounded-2xl shadow-2xl border p-2 space-y-1 transition-all duration-200 ${
            darkMode
              ? 'bg-[#242526] border-[#3E4042] text-[#E4E6EB]'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div className="px-2.5 py-1.5 flex items-center justify-between border-b border-slate-500/15">
            <span className="text-xs font-extrabold opacity-75">
              {query.trim() ? `Matching People (${results.length})` : 'People on BashaKhuji'}
            </span>
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2374E1]" />}
          </div>

          {results.length === 0 && !loading ? (
            <div className="py-8 text-center text-xs opacity-60 font-semibold">
              "{query}" নামে কোনো ইউজার পাওয়া যায়নি
            </div>
          ) : (
            results.map((u) => {
              const fullName = `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.username || 'BashaKhuji User';
              const isMe = u.id === currentUserId;

              return (
                <div
                  key={u.id}
                  onClick={() => {
                    setExpanded(false);
                    router.push(isMe ? '/profile' : `/profile?user=${u.id}`);
                  }}
                  className={`flex items-center justify-between gap-2.5 p-2 rounded-xl cursor-pointer transition ${
                    darkMode ? 'hover:bg-[#3A3B3C]' : 'hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-[#2374E1] text-white font-bold flex items-center justify-center overflow-hidden shrink-0">
                      {u.avatar_url ? (
                        <img src={u.avatar_url} alt={fullName} className="w-full h-full object-cover" />
                      ) : (
                        fullName[0]?.toUpperCase() || 'U'
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate flex items-center gap-1">
                        {fullName}
                        {isMe && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#2374E1]/15 text-[#2374E1]">
                            You
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] opacity-65 truncate">
                        {u.profession || u.city || 'BashaKhuji Member'}
                      </p>
                    </div>
                  </div>

                  {!isMe && (
                    <span className="text-[11px] font-bold text-[#2374E1] bg-[#2374E1]/10 px-2.5 py-1 rounded-full shrink-0 flex items-center gap-1">
                      <UserCheck className="w-3 h-3" /> Profile
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
