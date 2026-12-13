'use client';
import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { useTheme } from '@/lib/useTheme';
import Logo from '@/components/Logo';
import PostCard from '@/components/PostCard';
import FacebookMessenger from '@/components/FacebookMessenger';
import NotificationBell from '@/components/NotificationBell';
import CreatePostModal from '@/components/CreatePostModal';
import UserSearchBar from '@/components/UserSearchBar';
import {
  Search, Home, Building2, BadgeCheck, Moon, Sun,
  LogOut, PlusCircle, SlidersHorizontal, X, Sparkles, Flame,
  Bookmark, ShieldCheck, Navigation, MapPin
} from 'lucide-react';

const BD_DIVISIONS: Record<string, string[]> = {
  'All Divisions': ['All Districts'],
  Dhaka: ['All Districts', 'Dhaka', 'Gazipur', 'Narayanganj', 'Tangail', 'Narsingdi', 'Manikganj', 'Munshiganj', 'Faridpur'],
  Chattogram: ['All Districts', 'Chattogram', "Cox's Bazar", 'Cumilla', 'Noakhali', 'Feni', 'Brahmanbaria', 'Rangamati'],
  Rajshahi: ['All Districts', 'Rajshahi', 'Bogura', 'Pabna', 'Sirajganj', 'Naogaon', 'Natore', 'Chapainawabganj'],
  Khulna: ['All Districts', 'Khulna', 'Jashore', 'Kushtia', 'Satkhira', 'Bagerhat', 'Jhenaidah', 'Magura'],
  Sylhet: ['All Districts', 'Sylhet', 'Moulvibazar', 'Habiganj', 'Sunamganj'],
  Barishal: ['All Districts', 'Barishal', 'Patuakhali', 'Bhola', 'Pirojpur', 'Jhalokati', 'Barguna'],
  Rangpur: ['All Districts', 'Rangpur', 'Dinajpur', 'Kurigram', 'Gaibandha', 'Nilphamari', 'Lalmonirhat', 'Thakurgaon'],
  Mymensingh: ['All Districts', 'Mymensingh', 'Jamalpur', 'Netrokona', 'Sherpur'],
};


export default function HomeFeedPage() {
  const router = useRouter();
  const { darkMode, toggleTheme } = useTheme();

  const [me, setMe] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeNav, setActiveNav] = useState<'all' | 'rent' | 'buy_sell'>('all');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);

  const [desiredGoogleLoc, setDesiredGoogleLoc] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDiv, setSelectedDiv] = useState('All Divisions');
  const [selectedDist, setSelectedDist] = useState('All Districts');
  const [areaFilter, setAreaFilter] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [roomFilter, setRoomFilter] = useState('Any');
  const [tenantType, setTenantType] = useState<'all' | 'family' | 'bachelor' | 'mess'>('all');
  const [rentSubFilter, setRentSubFilter] = useState<'all' | 'looking_rent' | 'offering_rent'>('all');
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [myReactions, setMyReactions] = useState<Record<string, string>>({});
  const [reactionCounts, setReactionCounts] = useState<Record<string, number>>({});
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({});
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [preferredCategory, setPreferredCategory] = useState<string>('');

  const [visibleCount, setVisibleCount] = useState(6);
  const loaderRef = useRef<HTMLDivElement | null>(null);

  const [showPostModal, setShowPostModal] = useState(false);
  const [viewPhotoUrl, setViewPhotoUrl] = useState<string | null>(null);
  const [chatTarget, setChatTarget] = useState<any>(null);


  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push('/auth');

      const { data: allProfiles } = await supabase.from('profiles').select('*');
      const profMap: Record<string, any> = {};
      (allProfiles || []).forEach((pr: any) => { profMap[pr.id] = pr; });
      if (profMap[user.id]) setMe(profMap[user.id]);

      const { data: rawPosts } = await supabase.from('posts').select('*').order('created_at', { ascending: false });
      if (rawPosts) {
        const merged = rawPosts.map((p: any) => ({
          ...p,
          profiles: profMap[p.user_id] || { id: p.user_id, first_name: 'BashaKhuji', last_name: 'Member' }
        }));
        setPosts(merged);
      }

      const { data: saved } = await supabase.from('saved_posts').select('post_id').eq('user_id', user.id);
      if (saved) setSavedIds(saved.map((s: any) => s.post_id));

      const { data: follows } = await supabase.from('follows').select('following_id').eq('follower_id', user.id);
      if (follows) setFollowingIds(follows.map((f: any) => f.following_id));

      const { data: reacts } = await supabase.from('post_reactions').select('*');
      const rCounts: Record<string, number> = {};
      const mine: Record<string, string> = {};
      const catAffinity: Record<string, number> = {};

      (reacts || []).forEach((r: any) => {
        rCounts[r.post_id] = (rCounts[r.post_id] || 0) + 1;
        if (r.user_id === user.id) {
          mine[r.post_id] = r.reaction_type;
          const likedPost = (rawPosts || []).find((p: any) => p.id === r.post_id);
          if (likedPost?.category) catAffinity[likedPost.category] = (catAffinity[likedPost.category] || 0) + 1;
        }
      });
      setReactionCounts(rCounts);
      setMyReactions(mine);

      const topCat = Object.entries(catAffinity).sort((a, b) => b[1] - a[1])[0]?.[0];
      if (topCat) setPreferredCategory(topCat);

      const { data: comms } = await supabase.from('post_comments').select('post_id');
      const cCounts: Record<string, number> = {};
      (comms || []).forEach((c: any) => { cCounts[c.post_id] = (cCounts[c.post_id] || 0) + 1; });
      setCommentCounts(cCounts);
      setLoading(false);
    };
    init();
  }, [router]);


  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) setVisibleCount((prev) => prev + 5); },
      { threshold: 0.2 }
    );
    if (loaderRef.current) observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [posts.length, activeNav]);

  const handleDetectDesiredGoogleLoc = () => {
    if (!navigator.geolocation) return alert('GPS not supported');
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude.toFixed(4);
        const lon = pos.coords.longitude.toFixed(4);
        try {
          const host = 'nominatim' + '.openstreetmap.org';
          const apiUrl = `https://${host}/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`;
          const res = await fetch(apiUrl);
          const geo = await res.json();
          const detected = geo.address?.suburb || geo.address?.neighbourhood || geo.address?.city_district || geo.address?.city;
          if (detected) {
            setAreaFilter(detected);
            setDesiredGoogleLoc(`${detected} (${lat}, ${lon})`);
          } else {
            setDesiredGoogleLoc(`${lat}, ${lon}`);
          }
        } catch {
          setDesiredGoogleLoc(`${lat}, ${lon}`);
        }
        setGpsLoading(false);
      },
      () => { setGpsLoading(false); alert('Please allow Location permission in browser!'); }
    );
  };

  const handleReact = async (postId: string, type: string) => {
    if (!me) return;
    const prev = myReactions[postId];
    const targetPost = posts.find((p) => p.id === postId);

    if (prev === type) {
      await supabase.from('post_reactions').delete().eq('user_id', me.id).eq('post_id', postId);
      const copy = { ...myReactions }; delete copy[postId]; setMyReactions(copy);
      setReactionCounts((c) => ({ ...c, [postId]: Math.max(0, (c[postId] || 1) - 1) }));
    } else {
      await supabase.from('post_reactions').upsert({ user_id: me.id, post_id: postId, reaction_type: type });
      setMyReactions((m) => ({ ...m, [postId]: type }));
      if (!prev) setReactionCounts((c) => ({ ...c, [postId]: (c[postId] || 0) + 1 }));
      if (targetPost?.category) setPreferredCategory(targetPost.category);
    }
  };


  const handleToggleSave = async (postId: string) => {
    if (!me) return;
    if (savedIds.includes(postId)) {
      await supabase.from('saved_posts').delete().eq('user_id', me.id).eq('post_id', postId);
      setSavedIds((prev) => prev.filter((id) => id !== postId));
    } else {
      await supabase.from('saved_posts').insert([{ user_id: me.id, post_id: postId }]);
      setSavedIds((prev) => [...prev, postId]);
    }
  };

  const handleToggleFollow = async (targetUserId: string) => {
    if (!me || targetUserId === me.id) return;
    if (followingIds.includes(targetUserId)) {
      await supabase.from('follows').delete().eq('follower_id', me.id).eq('following_id', targetUserId);
      setFollowingIds((prev) => prev.filter((id) => id !== targetUserId));
    } else {
      await supabase.from('follows').insert([{ follower_id: me.id, following_id: targetUserId }]);
      setFollowingIds((prev) => [...prev, targetUserId]);
    }
  };

  const clearAllFilters = () => {
    setDesiredGoogleLoc('');
    setSearchQuery('');
    setSelectedDiv('All Divisions');
    setSelectedDist('All Districts');
    setAreaFilter('');
    setMaxPrice('');
    setRoomFilter('Any');
    setTenantType('all');
    setRentSubFilter('all');
  };

  const calculateAlgoScore = (p: any) => {
    let score = 0;
    const textBlob = `${p.title || ''} ${p.description || ''}`;
    const hoursOld = (Date.now() - new Date(p.created_at).getTime()) / (1000 * 60 * 60);
    if (hoursOld < 24) score += 45;
    else if (hoursOld < 72) score += 20;

    const hashtags = textBlob.match(/#[a-zA-Z0-9_\u0980-\u09FF]+/g);
    if (hashtags && hashtags.length > 0) score += hashtags.length * 15;

    const likes = reactionCounts[p.id] || 0;
    const comms = commentCounts[p.id] || 0;
    score += likes * 10 + comms * 15;

    if (p.media_urls?.length > 0) score += 12;
    if (p.video_url) score += 15;
    if (preferredCategory && p.category === preferredCategory) score += 35;
    if (followingIds.includes(p.user_id)) score += 25;
    return score;
  };


  const rankedPosts = posts
    .filter((p) => {
      if (p.privacy === 'only_me' || p.privacy === 'hidden') return false;

      if (activeNav === 'rent') {
        if (p.category !== 'looking_rent' && p.category !== 'offering_rent') return false;
        if (rentSubFilter !== 'all' && p.category !== rentSubFilter) return false;
      } else if (activeNav === 'buy_sell') {
        if (p.category !== 'buy_sell') return false;
      }

      const fullBlob = `${p.title || ''} ${p.location || ''} ${p.landmark || ''} ${p.map_url || ''} ${p.description || ''} ${JSON.stringify(p.property_details || {})}`.toLowerCase();

      if (desiredGoogleLoc.trim()) {
        const cleanPlace = desiredGoogleLoc.split('(')[0].trim().toLowerCase();
        if (cleanPlace && !fullBlob.includes(cleanPlace)) return false;
      }

      if (selectedDiv !== 'All Divisions' && p.division !== selectedDiv) return false;
      if (selectedDist !== 'All Districts' && p.district !== selectedDist) return false;
      if (areaFilter.trim() && !`${p.area || ''} ${p.location || ''}`.toLowerCase().includes(areaFilter.toLowerCase())) return false;
      if (maxPrice && Number(p.price) > Number(maxPrice)) return false;

      if (roomFilter !== 'Any') {
        const roomVal = String(p.property_details?.rooms || p.title || '');
        if (!roomVal.includes(roomFilter)) return false;
      }

      if (tenantType !== 'all') {
        if (tenantType === 'mess' && p.property_details?.subType !== 'mess' && !fullBlob.includes('mess') && !fullBlob.includes('seat')) return false;
        if (tenantType === 'family' && !fullBlob.includes('family')) return false;
        if (tenantType === 'bachelor' && !fullBlob.includes('bachelor')) return false;
      }

      if (searchQuery.trim() && !fullBlob.includes(searchQuery.toLowerCase())) return false;
      return true;
    })
    .sort((a, b) => calculateAlgoScore(b) - calculateAlgoScore(a));

  const feedSlice = rankedPosts.slice(0, visibleCount);
  if (loading && !me) {
    return <div className="min-h-screen flex items-center justify-center font-bold text-lg text-[#2374E1]">Loading BashaKhuji Smart Feed...</div>;
  }

  const activeFilterCount = [
    Boolean(desiredGoogleLoc),
    selectedDiv !== 'All Divisions',
    selectedDist !== 'All Districts',
    Boolean(areaFilter),
    Boolean(maxPrice),
    roomFilter !== 'Any',
    tenantType !== 'all',
    Boolean(searchQuery),
  ].filter(Boolean).length;


  return (
    <div className={`min-h-screen pb-24 md:pb-16 transition-colors w-full overflow-x-hidden ${darkMode ? 'bg-[#18191A] text-[#E4E6EB]' : 'bg-[#F0F2F5] text-slate-900'}`}>
      {showPostModal && (
        <CreatePostModal
          darkMode={darkMode}
          userId={me.id}
          defaultCategory={activeNav === 'buy_sell' ? 'buy_sell' : 'offering_rent'}
          onClose={() => setShowPostModal(false)}
          onPostCreated={(newPost) => setPosts([{ ...newPost, profiles: me }, ...posts])}
        />
      )}

      {viewPhotoUrl && (
        <div onClick={() => setViewPhotoUrl(null)} className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4">
          <button onClick={() => setViewPhotoUrl(null)} className="absolute top-4 left-4 bg-[#3A3B3C] text-white p-2.5 rounded-full"><X className="w-6 h-6" /></button>
          <img src={viewPhotoUrl} alt="" className="max-w-full max-h-[90vh] object-contain" />
        </div>
      )}

      {drawerOpen && (
        <div onClick={() => setDrawerOpen(false)} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex">
          <aside
            onClick={(e) => e.stopPropagation()}
            className={`fb-drawer-left w-[85vw] sm:w-96 max-w-full h-full overflow-y-auto p-4 space-y-4 shadow-2xl ${darkMode ? 'bg-[#242526]' : 'bg-white'}`}
          >
            <div className="flex items-center justify-between border-b pb-3 border-slate-500/20">
              <div className="flex items-center gap-2 font-extrabold text-lg text-[#2374E1]">
                <SlidersHorizontal className="w-5 h-5" /> Filter Desired House
              </div>
              <button onClick={() => setDrawerOpen(false)} className="p-1.5 rounded-full bg-slate-500/15 hover:bg-slate-500/25">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-xs font-bold">
              <button onClick={() => router.push('/profile')} className="p-2.5 rounded-xl bg-slate-500/10 hover:bg-slate-500/20 flex items-center justify-center gap-1.5">
                <Bookmark className="w-4 h-4 text-amber-500 shrink-0" /> Wishlist ({savedIds.length})
              </button>
              <button onClick={() => router.push('/admin')} className="p-2.5 rounded-xl bg-slate-500/10 hover:bg-slate-500/20 flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-rose-500 shrink-0" /> Admin Panel
              </button>
            </div>


            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold uppercase opacity-75">কোন লোকেশনে বাসা ভাড়া নিতে চাচ্ছেন?</p>
                <button type="button" onClick={clearAllFilters} className="text-xs font-bold text-red-500 hover:underline">Reset</button>
              </div>
              <div className={`p-3 rounded-xl border space-y-2 ${darkMode ? 'bg-[#18191A] border-[#3E4042]' : 'bg-blue-50/60 border-blue-200'}`}>
                <label className="text-[11px] font-bold text-[#2374E1] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> Desired Google Location / Maps Link
                </label>
                <input
                  type="text"
                  placeholder="যে লোকেশনে বাসা চান তা লিখুন বা Google Maps লিংক দিন..."
                  className={`w-full p-2.5 rounded-lg border text-xs font-semibold outline-none ${darkMode ? 'bg-[#242526] border-[#4E4F50]' : 'bg-white border-blue-200'}`}
                  value={desiredGoogleLoc}
                  onChange={(e) => setDesiredGoogleLoc(e.target.value)}
                />
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={handleDetectDesiredGoogleLoc}
                    className="fb-btn flex-1 py-2 px-2 rounded-lg bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-600 font-bold text-[11px] flex items-center justify-center gap-1"
                  >
                    <Navigation className="w-3.5 h-3.5" /> {gpsLoading ? 'Locating...' : 'My Google Location'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const q = encodeURIComponent(desiredGoogleLoc || areaFilter || 'Dhaka Bangladesh');
                      const mapsDomain = 'www.google' + '.com';
                      window.open(`https://${mapsDomain}/maps/search/?api=1&query=${q}`, '_blank');
                    }}
                    className="fb-btn py-2 px-2.5 rounded-lg bg-blue-600/15 hover:bg-blue-600/25 text-[#2374E1] font-bold text-[11px] flex items-center gap-1"
                  >
                    Open Maps
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  className={`p-2.5 rounded-xl border text-xs font-bold outline-none ${darkMode ? 'bg-[#3A3B3C] border-[#4E4F50]' : 'bg-[#F0F2F5] border-slate-200'}`}
                  value={selectedDiv}
                  onChange={(e) => { setSelectedDiv(e.target.value); setSelectedDist('All Districts'); }}
                >
                  {Object.keys(BD_DIVISIONS).map((div) => <option key={div} value={div}>{div}</option>)}
                </select>
                <select
                  className={`p-2.5 rounded-xl border text-xs font-bold outline-none ${darkMode ? 'bg-[#3A3B3C] border-[#4E4F50]' : 'bg-[#F0F2F5] border-slate-200'}`}
                  value={selectedDist}
                  onChange={(e) => setSelectedDist(e.target.value)}
                >
                  {(BD_DIVISIONS[selectedDiv] || ['All Districts']).map((dist) => <option key={dist} value={dist}>{dist}</option>)}
                </select>
              </div>

              <input
                type="text"
                placeholder="এলাকার নাম (Area / Thana e.g. Jatrabari)"
                className={`w-full p-2.5 rounded-xl border text-xs font-bold outline-none ${darkMode ? 'bg-[#3A3B3C] border-[#4E4F50]' : 'bg-[#F0F2F5] border-slate-200'}`}
                value={areaFilter}
                onChange={(e) => setAreaFilter(e.target.value)}
              />

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="বাজেট (Max Budget ৳)"
                  className={`p-2.5 rounded-xl border text-xs font-bold outline-none ${darkMode ? 'bg-[#3A3B3C] border-[#4E4F50]' : 'bg-[#F0F2F5] border-slate-200'}`}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                />
                <select
                  className={`p-2.5 rounded-xl border text-xs font-bold outline-none ${darkMode ? 'bg-[#3A3B3C] border-[#4E4F50]' : 'bg-[#F0F2F5] border-slate-200'}`}
                  value={roomFilter}
                  onChange={(e) => setRoomFilter(e.target.value)}
                >
                  <option value="Any">কত রুম চান (Any)</option>
                  <option value="1">1 Room</option>
                  <option value="2">2 Rooms</option>
                  <option value="3">3 Rooms</option>
                  <option value="4">4+ Rooms</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-bold opacity-70">Family না Bachelor / Mess:</p>
                <div className="grid grid-cols-2 gap-1.5 text-xs font-bold">
                  <button type="button" onClick={() => setTenantType('all')} className={`py-2 rounded-lg border ${tenantType === 'all' ? 'bg-[#2374E1] text-white border-[#2374E1]' : 'border-slate-500/25'}`}>All</button>
                  <button type="button" onClick={() => setTenantType('family')} className={`py-2 rounded-lg border ${tenantType === 'family' ? 'bg-[#2374E1] text-white border-[#2374E1]' : 'border-slate-500/25'}`}>Family</button>
                  <button type="button" onClick={() => setTenantType('bachelor')} className={`py-2 rounded-lg border ${tenantType === 'bachelor' ? 'bg-[#2374E1] text-white border-[#2374E1]' : 'border-slate-500/25'}`}>Bachelor</button>
                  <button type="button" onClick={() => setTenantType('mess')} className={`py-2 rounded-lg border ${tenantType === 'mess' ? 'bg-[#2374E1] text-white border-[#2374E1]' : 'border-slate-500/25'}`}>Mess / Seat</button>
                </div>
              </div>

              <input
                type="text"
                placeholder="Keyword or #hashtag..."
                className={`w-full p-2.5 rounded-xl border text-xs font-bold outline-none ${darkMode ? 'bg-[#3A3B3C] border-[#4E4F50]' : 'bg-[#F0F2F5] border-slate-200'}`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />

              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="fb-btn w-full py-3 rounded-xl bg-[#2374E1] hover:bg-[#1B64C8] text-white font-extrabold text-sm flex items-center justify-center gap-2"
              >
                <Search className="w-4 h-4" /> Search ({rankedPosts.length} Properties)
              </button>
            </div>
          </aside>
        </div>
      )}


      <header className={`sticky top-0 z-30 h-14 sm:h-16 px-1.5 lg:px-6 shadow-xs flex items-center justify-between gap-1 ${darkMode ? 'bg-[#242526] border-b border-[#3E4042]' : 'bg-white border-b border-slate-200'}`}>
        <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
        
          <button
            onClick={() => setDrawerOpen(true)}
            className={`filter-rgb-btn px-1.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl font-bold text-[11px] sm:text-sm flex items-center gap-1 border shrink-0 ${activeFilterCount > 0 ? 'bg-[#2374E1] text-white border-[#2374E1]' : darkMode ? 'bg-[#3A3B3C] border-[#4E4F50]' : 'bg-slate-100 border-slate-200'}`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Filter</span>
            {activeFilterCount > 0 && <span className="px-1 bg-white text-[#2374E1] rounded-full text-[10px]">{activeFilterCount}</span>}
          </button>
          <div onClick={() => { setActiveNav('all'); setVisibleCount(6); }} className="cursor-pointer shrink-0">
            <Logo size="sm" />
          </div>
        </div>

                 <nav className="hidden md:flex items-center justify-around flex-1 h-full max-w-2xl lg:max-w-4xl mx-auto px-1 lg:px-6">
          <button
            onClick={() => { setActiveNav('all'); setVisibleCount(6); }}
            className={`px-2 lg:px-6 justify-center h-full border-b-[3px] flex items-center gap-1 lg:gap-2.5 font-extrabold text-[11px] lg:text-base whitespace-nowrap transition-all ${activeNav === 'all' ? 'border-[#2374E1] text-[#2374E1]' : 'border-transparent opacity-75 hover:opacity-100 hover:bg-slate-500/10 rounded-t-lg'}`}
          >
            <Home className="w-3.5 h-3.5 lg:w-5 lg:h-5 shrink-0" /> <span>Home Feed</span>
          </button>
          <button
            onClick={() => { setActiveNav('rent'); setVisibleCount(6); }}
            className={`px-2 lg:px-6 justify-center h-full border-b-[3px] flex items-center gap-1 lg:gap-2.5 font-extrabold text-[11px] lg:text-base whitespace-nowrap transition-all ${activeNav === 'rent' ? 'border-[#2374E1] text-[#2374E1]' : 'border-transparent opacity-75 hover:opacity-100 hover:bg-slate-500/10 rounded-t-lg'}`}
          >
            <Building2 className="w-3.5 h-3.5 lg:w-5 lg:h-5 shrink-0" /> <span>Rent & Mess</span>
          </button>
          <button
            onClick={() => { setActiveNav('buy_sell'); setVisibleCount(6); }}
            className={`px-2 lg:px-6 justify-center h-full border-b-[3px] flex items-center gap-1 lg:gap-2.5 font-extrabold text-[11px] lg:text-base whitespace-nowrap transition-all ${activeNav === 'buy_sell' ? 'border-[#2374E1] text-[#2374E1]' : 'border-transparent opacity-75 hover:opacity-100 hover:bg-slate-500/10 rounded-t-lg'}`}
          >
            <BadgeCheck className="w-3.5 h-3.5 lg:w-5 lg:h-5 shrink-0" /> <span>Buy & Sell</span>
          </button>
        </nav>

                <div className="flex items-center justify-end gap-1 lg:gap-2 shrink-0">
          <button
            onClick={toggleTheme}
            className={`fb-btn w-7 h-7 sm:w-10 sm:h-10 rounded-full flex items-center justify-center ${darkMode ? 'bg-[#3A3B3C] text-amber-400' : 'bg-slate-100 text-slate-700'}`}
          >
            {darkMode ? <Sun className="w-3.5 h-3.5 sm:w-5 sm:h-5" /> : <Moon className="w-3.5 h-3.5 sm:w-5 sm:h-5" />}
          </button>
          <FacebookMessenger
            darkMode={darkMode}
            currentUserId={me?.id}
            externalChatUser={chatTarget}
            onClearExternal={() => setChatTarget(null)}
          />
          <NotificationBell darkMode={darkMode} currentUserId={me?.id} />
          <button
            onClick={() => router.push('/profile')}
            className="hidden md:flex fb-btn items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#2374E1]/10 text-[#2374E1] font-bold text-sm"
          >
            <div className="w-7 h-7 rounded-full bg-[#2374E1] text-white flex items-center justify-center overflow-hidden">
              {me?.avatar_url ? <img src={me.avatar_url} alt="" className="w-full h-full object-cover" /> : (me?.first_name?.[0] || 'U')}
            </div>
            <span className="hidden xl:inline">Profile</span>
          </button>
          <button
            onClick={async () => { await supabase.auth.signOut(); router.push('/auth'); }}
            className={`fb-btn w-7 h-7 md:w-8 md:h-8 lg:w-10 lg:h-10 rounded-full flex items-center justify-center text-rose-500 ${darkMode ? 'bg-[#3A3B3C]' : 'bg-slate-100'}`}
            title="Logout"
          >
            <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>
      </header>
      <UserSearchBar darkMode={darkMode} currentUserId={me?.id} hidden={drawerOpen} />

      <nav className={`md:hidden fixed bottom-0 left-0 right-0 z-40 h-15 border-t grid grid-cols-4 shadow-lg ${darkMode ? 'bg-[#242526] border-[#3E4042]' : 'bg-white border-slate-200'}`}>
        <button
          onClick={() => { setActiveNav('all'); setVisibleCount(6); }}
          className={`w-full h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold transition-all ${activeNav === 'all' ? 'text-[#2374E1] border-t-2 border-[#2374E1]' : 'opacity-65'}`}
        >
          <Home className="w-5 h-5" />
          <span>Home</span>
        </button>
        <button
          onClick={() => { setActiveNav('rent'); setVisibleCount(6); }}
          className={`w-full h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold transition-all ${activeNav === 'rent' ? 'text-[#2374E1] border-t-2 border-[#2374E1]' : 'opacity-65'}`}
        >
          <Building2 className="w-5 h-5" />
          <span>Rent & Mess</span>
        </button>
        <button
          onClick={() => { setActiveNav('buy_sell'); setVisibleCount(6); }}
          className={`w-full h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold transition-all ${activeNav === 'buy_sell' ? 'text-[#2374E1] border-t-2 border-[#2374E1]' : 'opacity-65'}`}
        >
          <BadgeCheck className="w-5 h-5" />
          <span>Buy & Sell</span>
        </button>
        <button
          onClick={() => router.push('/profile')}
          className="w-full h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold opacity-75 hover:text-[#2374E1] transition-all"
        >
          <div className="w-5 h-5 rounded-full bg-[#2374E1] text-white text-[10px] flex items-center justify-center overflow-hidden">
            {me?.avatar_url ? <img src={me.avatar_url} alt="" className="w-full h-full object-cover" /> : (me?.first_name?.[0] || 'U')}
          </div>
          <span>Profile</span>
        </button>
      </nav>


      <main className="w-full max-w-4xl mx-auto mt-11 sm:mt-4 px-2.5 sm:px-6 space-y-4 text-[15px] sm:text-base">
        <div className={`p-3.5 sm:p-5 rounded-2xl shadow-xs flex items-center justify-between gap-3 ${darkMode ? 'bg-[#242526]' : 'bg-white'}`}>
          <div onClick={() => setShowPostModal(true)} className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#2374E1] text-white font-bold text-lg flex items-center justify-center overflow-hidden shrink-0">
              {me?.avatar_url ? <img src={me.avatar_url} alt="" className="w-full h-full object-cover" /> : (me?.first_name?.[0] || 'U')}
            </div>
            <div className={`flex-1 px-4 py-2.5 sm:py-3 rounded-full text-sm sm:text-base opacity-80 truncate ${darkMode ? 'bg-[#3A3B3C]' : 'bg-[#F0F2F5]'}`}>
              Want to rent out or sell a property? Use <b>#hashtags</b>...
            </div>
          </div>
          <button
            onClick={() => setShowPostModal(true)}
            className="fb-btn px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-[#2374E1] hover:bg-[#1B64C8] text-white font-extrabold text-sm sm:text-base flex items-center gap-2 shrink-0"
          >
            <PlusCircle className="w-5 h-5" />
            <span className="hidden sm:inline">Create Post</span>
            <span className="sm:hidden">Post</span>
          </button>
        </div>

        {activeNav === 'rent' && (
          <div className={`p-2.5 rounded-2xl shadow-xs flex gap-2 text-sm sm:text-base font-extrabold ${darkMode ? 'bg-[#242526]' : 'bg-white'}`}>
            <button onClick={() => setRentSubFilter('all')} className={`flex-1 py-2.5 rounded-xl transition ${rentSubFilter === 'all' ? 'bg-[#2374E1] text-white' : 'hover:bg-slate-500/10'}`}>All Rent & Mess</button>
            <button onClick={() => setRentSubFilter('offering_rent')} className={`flex-1 py-2.5 rounded-xl transition ${rentSubFilter === 'offering_rent' ? 'bg-[#2374E1] text-white' : 'hover:bg-slate-500/10'}`}>বাসা ভাড়া দেব</button>
            <button onClick={() => setRentSubFilter('looking_rent')} className={`flex-1 py-2.5 rounded-xl transition ${rentSubFilter === 'looking_rent' ? 'bg-[#2374E1] text-white' : 'hover:bg-slate-500/10'}`}>বাসা ভাড়া নেব</button>
          </div>
        )}

        <div className="flex items-center justify-between px-1 text-sm font-bold opacity-80">
          <span className="flex items-center gap-1.5 text-[#2374E1]">
            <Sparkles className="w-4 h-4" />
            {activeNav === 'all' ? 'Smart Personalized Feed' : activeNav === 'rent' ? 'Rent & Mess Feed' : 'Buy & Sell Feed'}
          </span>
          <div className="flex items-center gap-3">
            {activeFilterCount > 0 && (
              <button onClick={clearAllFilters} className="text-red-500 hover:underline">Clear Filter ({activeFilterCount})</button>
            )}
            <span className="flex items-center gap-1"><Flame className="w-4 h-4 text-amber-500" /> {rankedPosts.length} Listings</span>
          </div>
        </div>

        {feedSlice.length === 0 ? (
          <div className={`p-12 text-center rounded-2xl shadow-xs space-y-2 ${darkMode ? 'bg-[#242526]' : 'bg-white'}`}>
            <p className="font-bold text-lg">No matching properties found!</p>
            <p className="text-sm opacity-70">Click <b>Filter</b> on top-left to search by Google Location, Budget, Rooms & Family/Bachelor</p>
          </div>
        ) : (
          <div className="space-y-4">
            {feedSlice.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                currentUserId={me?.id}
                darkMode={darkMode}
                isSaved={savedIds.includes(post.id)}
                myReaction={myReactions[post.id]}
                reactionCount={reactionCounts[post.id] || 0}
                isFollowing={followingIds.includes(post.user_id)}
                onReact={handleReact}
                onToggleSave={handleToggleSave}
                onToggleFollow={handleToggleFollow}
                onMessageOwner={(owner) => setChatTarget(owner)}
                onViewPhoto={(url) => setViewPhotoUrl(url)}
                onDeletePost={(pid) => setPosts((prev) => prev.filter((p) => p.id !== pid))}
              />
            ))}
          </div>
        )}

        <div ref={loaderRef} className="py-5 text-center text-sm font-bold opacity-60">
          {visibleCount < rankedPosts.length ? 'Loading more listings...' : 'You have reached the end of the feed ✓'}
        </div>
      </main>
    </div>
  );
}


