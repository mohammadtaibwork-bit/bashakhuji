'use client';
import { useEffect, useState, Suspense } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTheme } from '@/lib/useTheme';
import Logo from '@/components/Logo';
import FacebookPhotoModal from '@/components/FacebookPhotoModal';
import CreatePostModal from '@/components/CreatePostModal';
import FacebookMessenger from '@/components/FacebookMessenger';
import NotificationBell from '@/components/NotificationBell';
import PostCard from '@/components/PostCard';
import {
  Home, BadgeCheck, Camera, Edit3, LogOut, MapPin, Briefcase, Phone,
  Settings, Save, PlusCircle, Moon, Sun, Image as ImageIcon, Calendar,
  Eye, Upload, X, Building2, List, LayoutGrid, Bookmark,
  UserPlus, UserCheck, UserMinus, MessageCircle, ChevronDown
} from 'lucide-react';
function ProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const viewUserId = searchParams.get('user');

  const { darkMode, toggleTheme } = useTheme();
  const [me, setMe] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [savedPosts, setSavedPosts] = useState<any[]>([]);
  const [myReactions, setMyReactions] = useState<Record<string, string>>({});
  const [reactionCounts, setReactionCounts] = useState<Record<string, number>>({});

  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [showFollowMenu, setShowFollowMenu] = useState(false);
  const [chatTarget, setChatTarget] = useState<any>(null);

  const [activeTab, setActiveTab] = useState<'looking_rent' | 'offering_rent' | 'buy_sell' | 'saved'>('offering_rent');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [visibleTabs, setVisibleTabs] = useState({ rent: true, buySell: true, saved: true });
  const [editingBio, setEditingBio] = useState(false);
  const [bioText, setBioText] = useState('');
  const [editingDetails, setEditingDetails] = useState(false);
  const [phone, setPhone] = useState('');
  const [hidePhone, setHidePhone] = useState(false);
  const [city, setCity] = useState('');
  const [profession, setProfession] = useState('');
  const [saving, setSaving] = useState(false);

  const [imgError, setImgError] = useState({ avatar: false, cover: false });
  const [photoMenu, setPhotoMenu] = useState<'avatar' | 'cover' | null>(null);
  const [photoModalType, setPhotoModalType] = useState<'avatar' | 'cover' | null>(null);
  const [viewPhotoUrl, setViewPhotoUrl] = useState<string | null>(null);
  const [showPostModal, setShowPostModal] = useState(false);
    const [showMobileDetails, setShowMobileDetails] = useState(false);
  useEffect(() => {
    const savedTabs = localStorage.getItem('bashakhuji_tabs');
    if (savedTabs) setVisibleTabs(JSON.parse(savedTabs));

    const loadData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push('/auth');

      const { data: myProf } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      if (myProf) setMe(myProf);

      const targetId = viewUserId || user.id;
      const { data: targetProf } = await supabase.from('profiles').select('*').eq('id', targetId).single();
      if (targetProf) {
        setProfile(targetProf);
        setBioText(targetProf.bio || '');
        setPhone(targetProf.phone || '');
        setHidePhone(targetProf.hide_phone || false);
        setCity(targetProf.city || 'Dhaka, Bangladesh');
        setProfession(targetProf.profession || '');
      }

      const { data: userPosts } = await supabase.from('posts').select('*').eq('user_id', targetId).order('created_at', { ascending: false });
      if (userPosts) setPosts(userPosts);

      if (targetId === user.id) {
        const { data: saved } = await supabase.from('saved_posts').select('posts(*)').eq('user_id', user.id);
        if (saved) setSavedPosts(saved.map((s: any) => s.posts).filter(Boolean));
      }

      const { data: followers } = await supabase.from('follows').select('*').eq('following_id', targetId);
      setFollowersCount(followers?.length || 0);
      setIsFollowing(Boolean(followers?.some((f: any) => f.follower_id === user.id)));

      const { data: following } = await supabase.from('follows').select('*').eq('follower_id', targetId);
      setFollowingCount(following?.length || 0);

      const { data: reacts } = await supabase.from('post_reactions').select('*');
      const counts: Record<string, number> = {};
      const mine: Record<string, string> = {};
      (reacts || []).forEach((r: any) => {
        counts[r.post_id] = (counts[r.post_id] || 0) + 1;
        if (r.user_id === user.id) mine[r.post_id] = r.reaction_type;
      });
      setReactionCounts(counts);
      setMyReactions(mine);
    };
    loadData();
  }, [router, viewUserId]);
  const handleToggleFollow = async () => {
    if (!me || !profile) return;
    setShowFollowMenu(false);
    if (isFollowing) {
      await supabase.from('follows').delete().eq('follower_id', me.id).eq('following_id', profile.id);
      setIsFollowing(false);
      setFollowersCount((c) => Math.max(0, c - 1));
    } else {
      await supabase.from('follows').insert([{ follower_id: me.id, following_id: profile.id }]);
      setIsFollowing(true);
      setFollowersCount((c) => c + 1);
    }
  };

  const handleSaveCropped = async (file: File) => {
    if (!profile || !photoModalType) return;
    const path = `${photoModalType}s/${profile.id}-${Date.now()}.jpg`;
    const { error } = await supabase.storage.from('media').upload(path, file);
    if (!error) {
      const url = supabase.storage.from('media').getPublicUrl(path).data.publicUrl;
      const field = photoModalType === 'avatar' ? 'avatar_url' : 'cover_url';
      await supabase.from('profiles').update({ [field]: url }).eq('id', profile.id);
      setProfile({ ...profile, [field]: url });
      setImgError((p) => ({ ...p, [photoModalType]: false }));
    }
    setPhotoModalType(null);
  };

  const handleSelectExisting = async (url: string) => {
    if (!profile || !photoModalType) return;
    const field = photoModalType === 'avatar' ? 'avatar_url' : 'cover_url';
    await supabase.from('profiles').update({ [field]: url }).eq('id', profile.id);
    setProfile({ ...profile, [field]: url });
    setPhotoModalType(null);
  };

  const handleSaveBio = async () => {
    if (!profile) return;
    await supabase.from('profiles').update({ bio: bioText }).eq('id', profile.id);
    setProfile({ ...profile, bio: bioText });
    setEditingBio(false);
  };

  const handleSaveDetails = async () => {
    if (!profile) return;
    setSaving(true);
    const updates = { phone, hide_phone: hidePhone, city, profession };
    await supabase.from('profiles').update(updates).eq('id', profile.id);
    setProfile({ ...profile, ...updates });
    setSaving(false);
    setEditingDetails(false);
  };

  const togglePostStatus = async (postId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'available' ? 'rented_sold' : 'available';
    await supabase.from('posts').update({ status: nextStatus }).eq('id', postId);
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, status: nextStatus } : p)));
  };

  const handleReact = async (postId: string, type: string) => {
    if (!me) return;
    const prev = myReactions[postId];
    if (prev === type) {
      await supabase.from('post_reactions').delete().eq('user_id', me.id).eq('post_id', postId);
      const copy = { ...myReactions }; delete copy[postId]; setMyReactions(copy);
      setReactionCounts((c) => ({ ...c, [postId]: Math.max(0, (c[postId] || 1) - 1) }));
    } else {
      await supabase.from('post_reactions').upsert({ user_id: me.id, post_id: postId, reaction_type: type });
      setMyReactions((m) => ({ ...m, [postId]: type }));
      if (!prev) setReactionCounts((c) => ({ ...c, [postId]: (c[postId] || 0) + 1 }));
    }
  };
  if (!profile || !me) return <div className="min-h-screen flex items-center justify-center font-bold text-lg text-[#2374E1]">Loading Profile...</div>;
  const isOwnProfile = me.id === profile.id;
  const fullName = [profile.first_name, profile.middle_name, profile.last_name].filter(Boolean).join(' ');
  const visiblePosts = isOwnProfile ? posts : posts.filter((p) => p.privacy !== 'only_me' && p.privacy !== 'hidden');
  const displayedPosts = activeTab === 'saved' ? savedPosts : visiblePosts.filter((p) => p.category === activeTab);
  const allPhotos = [profile.avatar_url, profile.cover_url, ...visiblePosts.flatMap((p) => p.media_urls || [])].filter(Boolean);

  const tabInfo: Record<string, { label: string }> = {
    looking_rent: { label: 'বাসা ভাড়া নেব' },
    offering_rent: { label: 'বাসা ভাড়া দেব' },
    buy_sell: { label: 'ফ্ল্যাট/বাড়ি বিক্রি' },
    saved: { label: 'Saved / Wishlist' },
  };

  return (
    <div onClick={() => { if (photoMenu) setPhotoMenu(null); if (showFollowMenu) setShowFollowMenu(false); }} className={`min-h-screen pb-24 md:pb-16 transition-colors w-full overflow-x-hidden ${darkMode ? 'bg-[#18191A] text-[#E4E6EB]' : 'bg-[#F0F2F5] text-slate-900'}`}>
      {photoModalType && isOwnProfile && (
        <FacebookPhotoModal type={photoModalType} previousPhotos={allPhotos} onSaveCropped={handleSaveCropped} onSelectExisting={handleSelectExisting} onClose={() => setPhotoModalType(null)} />
      )}
      {showPostModal && isOwnProfile && (
        <CreatePostModal darkMode={darkMode} userId={me.id} defaultCategory={activeTab === 'saved' ? 'offering_rent' : activeTab} onClose={() => setShowPostModal(false)} onPostCreated={(newPost) => setPosts([newPost, ...posts])} />
      )}
      {viewPhotoUrl && (
        <div onClick={() => setViewPhotoUrl(null)} className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4">
          <button onClick={() => setViewPhotoUrl(null)} className="absolute top-4 left-4 bg-[#3A3B3C] text-white p-2.5 rounded-full"><X className="w-6 h-6" /></button>
          <img src={viewPhotoUrl} alt="" className="max-w-full max-h-[90vh] object-contain" />
        </div>
      )}

            <header className={`sticky top-0 z-30 h-15 sm:h-16 px-2.5 sm:px-5 shadow-xs flex items-center justify-between gap-2 ${darkMode ? 'bg-[#242526] border-b border-[#3E4042]' : 'bg-white border-b border-slate-200'}`}>
        <div className="flex items-center lg:w-52 shrink-0">
          <div onClick={() => router.push('/')} className="cursor-pointer shrink-0">
            <Logo size="sm" />
          </div>
        </div>

        <nav className="hidden md:grid grid-cols-3 flex-1 h-full max-w-2xl lg:max-w-[1140px] mx-auto px-2">
          <button
            onClick={() => router.push('/')}
            className="w-full justify-center h-full border-b-[3px] border-transparent hover:bg-slate-500/10 rounded-t-lg flex items-center gap-1.5 lg:gap-2.5 font-extrabold text-xs lg:text-base whitespace-nowrap opacity-75 hover:opacity-100 transition-all"
          >
            <Home className="w-4 h-4 lg:w-5 lg:h-5 shrink-0" /> <span>Home Feed</span>
          </button>
          <button
            onClick={() => setActiveTab('offering_rent')}
            className={`w-full justify-center h-full border-b-[3px] flex items-center gap-1.5 lg:gap-2.5 font-extrabold text-xs lg:text-base whitespace-nowrap transition-all ${activeTab === 'offering_rent' || activeTab === 'looking_rent' ? 'border-[#2374E1] text-[#2374E1]' : 'border-transparent opacity-75 hover:opacity-100 hover:bg-slate-500/10 rounded-t-lg'}`}
          >
            <Building2 className="w-4 h-4 lg:w-5 lg:h-5 shrink-0" /> <span>Rent & Mess</span>
          </button>
          <button
            onClick={() => setActiveTab('buy_sell')}
            className={`w-full justify-center h-full border-b-[3px] flex items-center gap-1.5 lg:gap-2.5 font-extrabold text-xs lg:text-base whitespace-nowrap transition-all ${activeTab === 'buy_sell' ? 'border-[#2374E1] text-[#2374E1]' : 'border-transparent opacity-75 hover:opacity-100 hover:bg-slate-500/10 rounded-t-lg'}`}
          >
            <BadgeCheck className="w-4 h-4 lg:w-5 lg:h-5 shrink-0" /> <span>Buy & Sell</span>
          </button>
        </nav>

                <div className="flex items-center justify-end gap-1.5 sm:gap-2 lg:w-52 shrink-0">
          <button
            onClick={toggleTheme}
            className={`fb-btn w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center ${darkMode ? 'bg-[#3A3B3C] text-amber-400' : 'bg-slate-100 text-slate-700'}`}
          >
            {darkMode ? <Sun className="w-4 h-4 sm:w-5 sm:h-5" /> : <Moon className="w-4 h-4 sm:w-5 sm:h-5" />}
          </button>
          <FacebookMessenger
            darkMode={darkMode}
            currentUserId={me.id}
            externalChatUser={chatTarget}
            onClearExternal={() => setChatTarget(null)}
          />
          <NotificationBell darkMode={darkMode} currentUserId={me.id} />
          <button
            onClick={async () => { await supabase.auth.signOut(); router.push('/auth'); }}
            className={`fb-btn w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-rose-500 ${darkMode ? 'bg-[#3A3B3C]' : 'bg-slate-100'}`}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <nav className={`md:hidden fixed bottom-0 left-0 right-0 z-40 h-15 border-t flex items-center justify-around shadow-lg ${darkMode ? 'bg-[#242526] border-[#3E4042]' : 'bg-white border-slate-200'}`}>
        <button
          onClick={() => router.push('/')}
          className="flex-1 h-full flex flex-col items-center justify-center gap-0.5 text-xs font-extrabold opacity-70 hover:text-[#2374E1] transition-all"
        >
          <Home className="w-5 h-5" />
          <span>Home Feed</span>
        </button>
        <button
          onClick={() => setActiveTab('offering_rent')}
          className={`flex-1 h-full flex flex-col items-center justify-center gap-0.5 text-xs font-extrabold transition-all ${activeTab === 'offering_rent' || activeTab === 'looking_rent' ? 'text-[#2374E1] border-t-2 border-[#2374E1]' : 'opacity-65'}`}
        >
          <Building2 className="w-5 h-5" />
          <span>Rent & Mess</span>
        </button>
        <button
          onClick={() => setActiveTab('buy_sell')}
          className={`flex-1 h-full flex flex-col items-center justify-center gap-0.5 text-xs font-extrabold transition-all ${activeTab === 'buy_sell' ? 'text-[#2374E1] border-t-2 border-[#2374E1]' : 'opacity-65'}`}
        >
          <BadgeCheck className="w-5 h-5" />
          <span>Buy & Sell</span>
        </button>
      </nav>
      <div className={`shadow-xs ${darkMode ? 'bg-[#242526]' : 'bg-white'}`}>
        <div className="max-w-[1140px] mx-auto">
          <div onClick={(e) => { if (!isOwnProfile) { e.stopPropagation(); setPhotoMenu(photoMenu === 'cover' ? null : 'cover'); } }} className="relative h-52 sm:h-72 md:h-96 bg-gradient-to-r from-[#2374E1] via-sky-500 to-indigo-600 rounded-b-xl overflow-hidden cursor-pointer">
            {profile.cover_url && !imgError.cover && (
              <img src={profile.cover_url} alt="" onError={() => setImgError((p) => ({ ...p, cover: true }))} className="w-full h-full object-cover" />
            )}
            {isOwnProfile && (
              <button onClick={(e) => { e.stopPropagation(); setPhotoMenu(photoMenu === 'cover' ? null : 'cover'); }} className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 bg-white text-slate-900 px-3 sm:px-3.5 py-2 rounded-lg text-xs sm:text-[14px] font-semibold flex items-center gap-2 shadow-md">
                <Camera className="w-4 h-4" /> Edit cover photo
              </button>
            )}
            {photoMenu === 'cover' && isOwnProfile && (
              <div onClick={(e) => e.stopPropagation()} className={`fb-modal-animate absolute bottom-14 right-3 sm:right-4 z-40 w-60 rounded-xl shadow-2xl border p-1.5 space-y-1 ${darkMode ? 'bg-[#242526] border-[#3E4042]' : 'bg-white border-slate-200'}`}>
                {profile.cover_url && <button onClick={() => { setViewPhotoUrl(profile.cover_url); setPhotoMenu(null); }} className="w-full px-3 py-2 text-left text-[14px] font-medium rounded-lg hover:bg-slate-500/10 flex items-center gap-2.5"><Eye className="w-4 h-4" /> View cover photo</button>}
                <button onClick={() => { setPhotoModalType('cover'); setPhotoMenu(null); }} className="w-full px-3 py-2 text-left text-[14px] font-medium rounded-lg hover:bg-slate-500/10 flex items-center gap-2.5"><Upload className="w-4 h-4 text-[#2374E1]" /> Upload / Crop cover</button>
              </div>
            )}
          </div>

          <div className="px-3 sm:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between -mt-14 sm:-mt-16 md:-mt-8 pb-4 border-b border-[#3E4042]/40 gap-4">
              <div className="flex flex-col md:flex-row items-center md:items-end gap-4 sm:gap-5">
                <div className="relative">
                  <div onClick={(e) => { e.stopPropagation(); if (isOwnProfile) setPhotoMenu(photoMenu === 'avatar' ? null : 'avatar'); else if (profile.avatar_url) setViewPhotoUrl(profile.avatar_url); }} className={`w-32 h-32 sm:w-40 sm:h-40 md:w-44 md:h-44 rounded-full border-4 overflow-hidden flex items-center justify-center text-4xl font-bold bg-[#2374E1] text-white shadow-lg cursor-pointer ${darkMode ? 'border-[#242526]' : 'border-white'}`}>
                    {profile.avatar_url && !imgError.avatar ? <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" /> : (profile.first_name?.[0] || 'U')}
                  </div>
                  {isOwnProfile && (
                    <button onClick={(e) => { e.stopPropagation(); setPhotoMenu(photoMenu === 'avatar' ? null : 'avatar'); }} className={`absolute bottom-2 right-2 p-2.5 rounded-full shadow-md border ${darkMode ? 'bg-[#3A3B3C] border-[#4E4F50]' : 'bg-slate-100 border-slate-200'}`}>
                      <Camera className="w-5 h-5" />
                    </button>
                  )}
                  {photoMenu === 'avatar' && isOwnProfile && (
                    <div onClick={(e) => e.stopPropagation()} className={`fb-modal-animate absolute left-0 top-full mt-2 z-50 w-64 rounded-xl shadow-2xl border p-1.5 space-y-1 ${darkMode ? 'bg-[#242526] border-[#3E4042]' : 'bg-white border-slate-200'}`}>
                      {profile.avatar_url && <button onClick={() => { setViewPhotoUrl(profile.avatar_url); setPhotoMenu(null); }} className="w-full px-3 py-2 text-left text-[14px] font-medium rounded-lg hover:bg-slate-500/10 flex items-center gap-2.5"><Eye className="w-4 h-4" /> See profile picture</button>}
                      <button onClick={() => { setPhotoModalType('avatar'); setPhotoMenu(null); }} className="w-full px-3 py-2 text-left text-[14px] font-medium rounded-lg hover:bg-slate-500/10 flex items-center gap-2.5"><Upload className="w-4 h-4 text-[#2374E1]" /> Choose / Crop picture</button>
                    </div>
                  )}
                </div>
                <div className="text-center md:text-left pb-2 space-y-1">
                  <h1 className="text-[26px] sm:text-[28px] md:text-[32px] font-bold tracking-tight flex items-center justify-center md:justify-start gap-2">
                    {fullName} {profile.is_verified && <BadgeCheck className="w-6 h-6 text-[#2374E1] fill-[#2374E1]/20" />}
                  </h1>
                  <p className={`text-[13px] font-bold ${darkMode ? 'text-slate-200' : 'text-slate-900'}`}>
                    @{profile.username} • {followersCount} Followers • {followingCount} Following • {visiblePosts.length} Posts
                  </p>
                  {profile.bio && <p className="text-[15px] opacity-90 max-w-lg">{profile.bio}</p>}
                </div>
              </div>

                            <div className="flex flex-wrap items-center justify-center md:justify-end gap-1.5 lg:gap-2 pb-2 relative">
                <div className="relative" onClick={(e) => e.stopPropagation()}>
                  {!isFollowing ? (
                    <button
                      onClick={handleToggleFollow}
                      className="fb-btn px-4 py-2 rounded-lg bg-[#2374E1] hover:bg-[#1B64C8] text-white font-bold text-[14px] flex items-center gap-1.5"
                    >
                      <UserPlus className="w-4 h-4" /> Follow
                    </button>
                  ) : (
                    <button
                      onClick={() => setShowFollowMenu(!showFollowMenu)}
                      className={`fb-btn px-4 py-2 rounded-lg font-bold text-[14px] flex items-center gap-1.5 transition-all duration-200 ${darkMode ? 'bg-[#3A3B3C] hover:bg-[#4E4F50]' : 'bg-slate-200/80 hover:bg-slate-300/70'}`}
                    >
                      <UserCheck className="w-4 h-4 text-[#2374E1]" /> Following <ChevronDown className="w-4 h-4" />
                    </button>
                  )}

                  {showFollowMenu && isFollowing && (
                    <div className={`fb-modal-animate absolute right-0 top-full mt-2 z-50 w-48 rounded-xl shadow-2xl border p-1.5 space-y-1 ${darkMode ? 'bg-[#242526] border-[#3E4042]' : 'bg-white border-slate-200'}`}>
                      <button onClick={handleToggleFollow} className="w-full px-3 py-2.5 rounded-lg flex items-center gap-2 text-red-500 hover:bg-red-500/10 font-bold text-sm">
                        <UserMinus className="w-4 h-4" /> Unfollow {profile.first_name}
                      </button>
                    </div>
                  )}
                </div>

                {isOwnProfile ? (
                  <>
                    <button onClick={() => setShowPostModal(true)} className="fb-btn px-4 py-2 rounded-lg bg-[#2374E1] hover:bg-[#1B64C8] text-white font-semibold text-[14px] flex items-center gap-1.5"><PlusCircle className="w-4 h-4" /> Add Listing</button>
                   <button
  onClick={() => {
    const nextState = !editingDetails;
    setEditingDetails(nextState);
    if (nextState) setShowMobileDetails(true);
  }}
  className={`fb-btn px-3.5 py-2 rounded-lg font-semibold text-[14px] flex items-center gap-1.5 ${darkMode ? 'bg-[#3A3B3C] hover:bg-[#4E4F50]' : 'bg-slate-200/80 hover:bg-slate-300/70'}`}
>
  <Edit3 className="w-4 h-4" /> Edit profile
</button>
                    <button onClick={() => router.push('/settings')} className={`fb-btn p-2.5 rounded-lg ${darkMode ? 'bg-[#3A3B3C] hover:bg-[#4E4F50]' : 'bg-slate-200/80'}`}><Settings className="w-4 h-4" /></button>
                  </>
                ) : (
                  <button
                    onClick={() => setChatTarget(profile)}
                    className="fb-btn px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[14px] flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4" /> Message
                  </button>
                )}
              </div>
            </div>

                       <div className="grid grid-cols-4 sm:flex sm:items-center sm:gap-2 pt-1 text-[11px] sm:text-[15px] font-bold sm:font-semibold">
              {visibleTabs.rent && (
                <>
                  <button
                    onClick={() => setActiveTab('looking_rent')}
                    className={`fb-btn px-1 sm:px-4 py-2.5 sm:py-3.5 border-b-[3px] text-center leading-tight flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 ${
                      activeTab === 'looking_rent' ? 'border-[#2374E1] text-[#2374E1]' : 'border-transparent opacity-70 hover:bg-slate-500/10 rounded-t-lg'
                    }`}
                  >
                    <span>বাসা ভাড়া নেব</span>
                    <span className="text-[10px] sm:text-[14px]">({visiblePosts.filter((p) => p.category === 'looking_rent').length})</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('offering_rent')}
                    className={`fb-btn px-1 sm:px-4 py-2.5 sm:py-3.5 border-b-[3px] text-center leading-tight flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 ${
                      activeTab === 'offering_rent' ? 'border-[#2374E1] text-[#2374E1]' : 'border-transparent opacity-70 hover:bg-slate-500/10 rounded-t-lg'
                    }`}
                  >
                    <span>বাসা ভাড়া দেব</span>
                    <span className="text-[10px] sm:text-[14px]">({visiblePosts.filter((p) => p.category === 'offering_rent').length})</span>
                  </button>
                </>
              )}
              {visibleTabs.buySell && (
                <button
                  onClick={() => setActiveTab('buy_sell')}
                  className={`fb-btn px-1 sm:px-4 py-2.5 sm:py-3.5 border-b-[3px] text-center leading-tight flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 ${
                    activeTab === 'buy_sell' ? 'border-[#2374E1] text-[#2374E1]' : 'border-transparent opacity-70 hover:bg-slate-500/10 rounded-t-lg'
                  }`}
                >
                  <span>ফ্ল্যাট/বিক্রি</span>
                  <span className="text-[10px] sm:text-[14px]">({visiblePosts.filter((p) => p.category === 'buy_sell').length})</span>
                </button>
              )}
              {isOwnProfile && visibleTabs.saved && (
                <button
                  onClick={() => setActiveTab('saved')}
                  className={`fb-btn px-1 sm:px-4 py-2.5 sm:py-3.5 border-b-[3px] text-center leading-tight flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 ${
                    activeTab === 'saved' ? 'border-[#2374E1] text-[#2374E1]' : 'border-transparent opacity-70 hover:bg-slate-500/10 rounded-t-lg'
                  }`}
                >
                  <span className="flex items-center gap-1"><Bookmark className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> Saved</span>
                  <span className="text-[10px] sm:text-[14px]">({savedPosts.length})</span>
                </button>
              )}
            </div>
            
          </div>
        </div>
      </div>
      <div className="max-w-[1140px] mx-auto mt-4 px-2.5 sm:px-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* মোবাইল ও ট্যাবলেটের জন্য অ্যানিমেটেড Details & Photos বাটন (পিসিতে হাইড থাকবে) */}
        <div className="lg:hidden">
          <button
            type="button"
            onClick={() => setShowMobileDetails(!showMobileDetails)}
            className={`fb-btn w-full py-2.5 px-4 rounded-xl font-bold text-sm flex items-center justify-between shadow-xs border transition-all active:scale-98 ${
              darkMode
                ? 'bg-[#242526] border-[#3E4042] text-[#E4E6EB]'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <span className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#2374E1]" />
              <span>{showMobileDetails ? 'Hide About, Details & Photos' : 'See About, Details & Photos'}</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#2374E1] transition-transform duration-300 ${
                showMobileDetails ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>

        {/* বাম পাশের Details, Education & Photos (মোবাইল/ট্যাবে বাটনে ক্লিক করলে অ্যানিমেশন হয়ে আসবে, পিসিতে সবসময় থাকবে) */}
        <div className={`lg:col-span-5 space-y-4 transition-all duration-300 ${showMobileDetails ? 'block fb-modal-animate' : 'hidden lg:block'}`}>
          <div className={`p-4 rounded-xl shadow-xs space-y-3.5 ${darkMode ? 'bg-[#242526]' : 'bg-white'}`}>
            <div className="flex justify-between items-center">
              <h2 className="font-bold text-[20px]">Personal details</h2>
              {isOwnProfile && <button onClick={() => setEditingDetails(!editingDetails)} className="fb-btn opacity-70 hover:opacity-100 p-1.5 rounded-full"><Edit3 className="w-4 h-4" /></button>}
            </div>
            {isOwnProfile && (
              editingBio ? (
                <div className="space-y-2">
                  <textarea rows={2} placeholder="Describe who you are..." className={`w-full p-2.5 border rounded-lg text-sm text-center outline-none ${darkMode ? 'bg-[#3A3B3C] border-[#4E4F50]' : 'bg-[#F0F2F5] border-slate-200'}`} value={bioText} onChange={(e) => setBioText(e.target.value)} />
                  <div className="flex justify-end gap-2">
                    <button onClick={() => setEditingBio(false)} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-500/20">Cancel</button>
                    <button onClick={handleSaveBio} className="bg-[#2374E1] text-white px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1"><Save className="w-3.5 h-3.5" /> Save</button>
                  </div>
                </div>
              ) : (
                <button onClick={() => setEditingBio(true)} className={`fb-btn w-full py-2 rounded-lg text-[15px] font-semibold ${darkMode ? 'bg-[#3A3B3C] hover:bg-[#4E4F50]' : 'bg-[#E4E6EB]/70 hover:bg-[#E4E6EB]'}`}>{profile.bio ? 'Edit bio' : 'Add bio'}</button>
              )
            )}

            <div className="space-y-3.5 text-[15px] pt-1">
              <div className="flex items-center gap-3"><MapPin className="w-5 h-5 opacity-60 shrink-0" /><span>Lives in <b>{profile.city || 'Dhaka, Bangladesh'}</b></span></div>
              <div className="flex items-center gap-3"><Phone className="w-5 h-5 opacity-60 shrink-0" /><span>{profile.phone ? (profile.hide_phone && !isOwnProfile ? 'Contact hidden by owner' : `${profile.phone}`) : 'No contact number'}</span></div>
              <div className="flex items-center gap-3"><Calendar className="w-5 h-5 opacity-60 shrink-0" /><span>Joined BashaKhuji</span></div>
            </div>

            {editingDetails && isOwnProfile && (
              <div className={`fb-modal-animate p-3.5 rounded-xl border space-y-2.5 text-sm ${darkMode ? 'bg-[#18191A] border-[#3E4042]' : 'bg-slate-50 border-slate-200'}`}>
                <input type="text" placeholder="City" className={`w-full p-2.5 border rounded-lg ${darkMode ? 'bg-[#242526]' : 'bg-white'}`} value={city} onChange={(e) => setCity(e.target.value)} />
                <input type="text" placeholder="Profession / College" className={`w-full p-2.5 border rounded-lg ${darkMode ? 'bg-[#242526]' : 'bg-white'}`} value={profession} onChange={(e) => setProfession(e.target.value)} />
                <input type="text" placeholder="Phone (017XXXXXXXX)" className={`w-full p-2.5 border rounded-lg ${darkMode ? 'bg-[#242526]' : 'bg-white'}`} value={phone} onChange={(e) => setPhone(e.target.value)} />
                <label className="flex items-center gap-2 text-xs cursor-pointer"><input type="checkbox" checked={hidePhone} onChange={(e) => setHidePhone(e.target.checked)} /> Hide phone number from public</label>
                <button onClick={handleSaveDetails} disabled={saving} className="w-full bg-[#2374E1] text-white font-semibold py-2 rounded-lg">{saving ? 'Saving...' : 'Save Details'}</button>
              </div>
            )}
          </div>

          <div className={`p-4 rounded-xl shadow-xs space-y-2.5 ${darkMode ? 'bg-[#242526]' : 'bg-white'}`}>
            <h2 className="font-bold text-[20px]">Education & Work</h2>
            <div className="flex items-center gap-3 text-[15px]"><Briefcase className="w-5 h-5 opacity-60 shrink-0" /><span>{profile.profession || 'Add workplace or university'}</span></div>
          </div>

          <div className={`p-4 rounded-xl shadow-xs space-y-3 ${darkMode ? 'bg-[#242526]' : 'bg-white'}`}>
            <h2 className="font-bold text-[20px]">Photos</h2>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl overflow-hidden">
              {allPhotos.slice(0, 9).map((url, idx) => (
                <img key={idx} src={url} alt="" onClick={() => setViewPhotoUrl(url)} className="w-full h-28 object-cover cursor-pointer hover:opacity-90" />
              ))}
            </div>
          </div>
        </div>
        <div className="lg:col-span-7 space-y-4">
          {isOwnProfile && activeTab !== 'saved' && (
            <div onClick={() => setShowPostModal(true)} className={`fb-btn p-4 rounded-xl shadow-xs cursor-pointer space-y-3 ${darkMode ? 'bg-[#242526]' : 'bg-white'}`}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#2374E1] text-white font-bold flex items-center justify-center overflow-hidden shrink-0">
                  {profile.avatar_url && !imgError.avatar ? <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" /> : (profile.first_name?.[0] || 'U')}
                </div>
                <div className={`flex-1 px-4 py-2.5 rounded-full text-[15px] opacity-75 truncate ${darkMode ? 'bg-[#3A3B3C]' : 'bg-[#F0F2F5]'}`}>What's on your mind? Post in {tabInfo[activeTab]?.label}...</div>
              </div>
              <div className="border-t border-slate-500/20 pt-2.5 grid grid-cols-2 gap-2 text-[14px] font-semibold opacity-80">
                <div className="flex items-center justify-center gap-2 py-1.5"><ImageIcon className="w-5 h-5 text-[#45BD62]" /> Photo/video</div>
                <div className="flex items-center justify-center gap-2 py-1.5"><MapPin className="w-5 h-5 text-[#F3425F]" /> Location & Map Pin</div>
              </div>
            </div>
          )}

          <div className={`p-3 rounded-xl shadow-xs flex items-center justify-between ${darkMode ? 'bg-[#242526]' : 'bg-white'}`}>
            <h3 className="font-bold text-[18px] px-1">{tabInfo[activeTab]?.label} ({displayedPosts.length})</h3>
            <div className="flex gap-1 text-[14px] font-semibold">
              <button onClick={() => setViewMode('list')} className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 ${viewMode === 'list' ? 'bg-[#2374E1]/15 text-[#2374E1]' : 'opacity-70'}`}><List className="w-4 h-4" /> List</button>
              <button onClick={() => setViewMode('grid')} className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 ${viewMode === 'grid' ? 'bg-[#2374E1]/15 text-[#2374E1]' : 'opacity-70'}`}><LayoutGrid className="w-4 h-4" /> Grid</button>
            </div>
          </div>

          {displayedPosts.length === 0 ? (
            <div className={`p-10 text-center rounded-xl shadow-xs opacity-70 text-[15px] ${darkMode ? 'bg-[#242526]' : 'bg-white'}`}>{tabInfo[activeTab]?.label} এ কোনো পোস্ট নেই।</div>
          ) : (
            <div className={viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : 'space-y-4'}>
              {displayedPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={{ ...post, profiles: profile }}
                  currentUserId={me.id}
                  darkMode={darkMode}
                  isSaved={savedPosts.some((s) => s.id === post.id)}
                  myReaction={myReactions[post.id]}
                  reactionCount={reactionCounts[post.id] || 0}
                  isFollowing={isFollowing}
                  isOwnerView={isOwnProfile && activeTab !== 'saved'}
                  onReact={handleReact}
                  onToggleSave={async (pid) => {
                    await supabase.from('saved_posts').insert([{ user_id: me.id, post_id: pid }]);
                    setSavedPosts((prev) => [...prev, post]);
                  }}
                  onToggleFollow={handleToggleFollow}
                  onMessageOwner={(owner) => setChatTarget(owner)}
                  onViewPhoto={(url) => setViewPhotoUrl(url)}
                  onToggleStatus={togglePostStatus}
                  onDeletePost={(pid) => setPosts((prev) => prev.filter((p) => p.id !== pid))}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center font-bold text-blue-600">Loading Profile...</div>}>
      <ProfileContent />
    </Suspense>
  );
}
