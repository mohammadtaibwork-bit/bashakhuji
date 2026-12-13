'use client';
import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import {
  BadgeCheck, MapPin, ThumbsUp, MessageSquare,
  Share2, Bookmark, Phone, User, MessageCircle, ExternalLink,
  CheckCircle2, UserPlus, UserCheck, Send, Flame, CornerDownRight,
  Image as ImageIcon, Smile, Link2, Repeat2,
  MoreHorizontal, Globe, Lock, EyeOff, Trash2, Flag, ShieldAlert, Navigation, X
} from 'lucide-react';

const REACTIONS = [
  { id: 'like', emoji: '👍', label: 'Like', color: 'text-[#2374E1]' },
  { id: 'love', emoji: '❤️', label: 'Love', color: 'text-rose-500' },
  { id: 'care', emoji: '🥰', label: 'Care', color: 'text-amber-500' },
  { id: 'haha', emoji: '😂', label: 'Haha', color: 'text-yellow-500' },
  { id: 'wow', emoji: '😮', label: 'Wow', color: 'text-amber-500' },
  { id: 'useful', emoji: '🏠', label: 'Useful', color: 'text-emerald-500' },
  { id: 'interested', emoji: '🤝', label: 'Interested', color: 'text-indigo-500' },
];

const REPORT_REASONS = [
  { id: 'Fake Broker / Fraud', title: 'Fake Broker or Fraud', desc: 'Asking for advance money without showing the house' },
  { id: 'Wrong Price / Location', title: 'False Price or Location', desc: 'Rent or address does not match reality' },
  { id: 'Spam or Duplicate', title: 'Spam or Repeated Listing', desc: 'Posting the same ad repeatedly' },
  { id: 'Inappropriate Content', title: 'Inappropriate or Abusive', desc: 'Offensive photos, video, or language' },
];

const COMMENT_EMOJIS = ['❤️', '😍', '😂', '👍', '🙏', '🔥', '🏠', '🏢', '📍', '💰', '🤝', '✨', '😮', '😢', '👌', '🎉'];
interface Props {
  post: any;
  currentUserId: string;
  darkMode: boolean;
  isSaved: boolean;
  myReaction?: string;
  reactionCount: number;
  isFollowing?: boolean;
  isOwnerView?: boolean;
  onReact: (postId: string, type: string) => void;
  onToggleSave: (postId: string) => void;
  onToggleFollow?: (targetUserId: string) => void;
  onMessageOwner: (owner: any) => void;
  onViewPhoto: (url: string) => void;
  onToggleStatus?: (postId: string, currentStatus: string) => void;
  onDeletePost?: (postId: string) => void;
}

export default function PostCard({
  post, currentUserId, darkMode, isSaved, myReaction, reactionCount,
  isFollowing, isOwnerView, onReact, onToggleSave, onToggleFollow,
  onMessageOwner, onViewPhoto, onToggleStatus, onDeletePost
}: Props) {
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);

  const [showReactionTray, setShowReactionTray] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<any[]>([]);
  const [commentReacts, setCommentReacts] = useState<Record<string, number>>({});
  const [myCommentReacts, setMyCommentReacts] = useState<Record<string, boolean>>({});
  const [commentText, setCommentText] = useState('');
  const [commentImg, setCommentImg] = useState<File | null>(null);
  const [showCommentEmoji, setShowCommentEmoji] = useState(false);
  const [replyTo, setReplyTo] = useState<any>(null);
  const [loadingComments, setLoadingComments] = useState(false);

  const [showShareModal, setShowShareModal] = useState(false);
  const [shareCaption, setShareCaption] = useState('');
  const [friends, setFriends] = useState<any[]>([]);
  const [sentToIds, setSentToIds] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [reposted, setReposted] = useState(false);
  const [askedOwner, setAskedOwner] = useState(false);

  const [showPostMenu, setShowPostMenu] = useState(false);
  const [postPrivacy, setPostPrivacy] = useState<string>(post.privacy || 'public');
  const [isDeleted, setIsDeleted] = useState(false);

  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedReportReason, setSelectedReportReason] = useState('Fake Broker / Fraud');
  const [reportNote, setReportNote] = useState('');
  const [reportSent, setReportSent] = useState(false);
  const [navLoading, setNavLoading] = useState(false);
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowPostMenu(false);
      }
    };
    if (showPostMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showPostMenu]);

  const owner = post.profiles;
  const ownerName = owner ? [owner.first_name, owner.middle_name, owner.last_name].filter(Boolean).join(' ') : 'BashaKhuji Member';
  const isTrending = reactionCount >= 2 || (post.media_urls?.length > 0 && post.landmark);
  const photos: string[] = post.media_urls || [];
  const activeReactObj = REACTIONS.find((r) => r.id === myReaction);

  const catLabels: any = {
    looking_rent: { text: 'বাসা ভাড়া নেব', color: 'bg-blue-500/15 text-blue-600 border border-blue-500/20' },
    offering_rent: { text: 'বাসা ভাড়া দেব', color: 'bg-emerald-500/15 text-emerald-600 border border-emerald-500/20' },
    buy_sell: { text: 'ফ্ল্যাট/বাড়ি বিক্রি', color: 'bg-indigo-500/15 text-indigo-600 border border-indigo-500/20' },
  };
  const badge = catLabels[post.category] || catLabels.offering_rent;

  const handleLiveRouteToProperty = () => {
    let dest = `${post.landmark || ''} ${post.location || ''}`.trim() || 'Dhaka Bangladesh';
    if (post.map_url) {
      const qMatch = post.map_url.match(/[?&](?:q|query)=([^&]+)/);
      if (qMatch && qMatch[1]) {
        dest = decodeURIComponent(qMatch[1]);
      } else {
        const atMatch = post.map_url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
        if (atMatch) dest = `${atMatch[1]},${atMatch[2]}`;
      }
    }

    const mapsBase = 'https://www.google' + '.com/maps/dir/?api=1';
    if (!navigator.geolocation) {
      window.open(`${mapsBase}&destination=${encodeURIComponent(dest)}&travelmode=driving`, '_blank');
      return;
    }

    setNavLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setNavLoading(false);
        const origin = `${pos.coords.latitude},${pos.coords.longitude}`;
        window.open(`${mapsBase}&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(dest)}&travelmode=driving`, '_blank');
      },
      () => {
        setNavLoading(false);
        window.open(`${mapsBase}&destination=${encodeURIComponent(dest)}&travelmode=driving`, '_blank');
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  const loadComments = async () => {
    const next = !showComments;
    setShowComments(next);
    if (next) {
      setLoadingComments(true);
      const { data } = await supabase
        .from('post_comments')
        .select('*, profiles(first_name, last_name, avatar_url)')
        .eq('post_id', post.id)
        .order('created_at', { ascending: true });
      if (data) setComments(data);

      const { data: cr } = await supabase.from('comment_reactions').select('*');
      const counts: Record<string, number> = {};
      const mine: Record<string, boolean> = {};
      (cr || []).forEach((r: any) => {
        counts[r.comment_id] = (counts[r.comment_id] || 0) + 1;
        if (r.user_id === currentUserId) mine[r.comment_id] = true;
      });
      setCommentReacts(counts);
      setMyCommentReacts(mine);
      setLoadingComments(false);
    }
  };
  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!commentText.trim() && !commentImg) || !currentUserId) return;
    const text = commentText.trim();
    const parentId = replyTo?.id || null;
    const imgFile = commentImg;

    setCommentText('');
    setCommentImg(null);
    setReplyTo(null);
    setShowCommentEmoji(false);

    let uploadedImgUrl = '';
    if (imgFile) {
      const p = `comments/${currentUserId}-${Date.now()}`;
      const { error } = await supabase.storage.from('media').upload(p, imgFile);
      if (!error) uploadedImgUrl = supabase.storage.from('media').getPublicUrl(p).data.publicUrl;
    }

    const { data } = await supabase
      .from('post_comments')
      .insert([{ post_id: post.id, user_id: currentUserId, content: text, parent_id: parentId, image_url: uploadedImgUrl }])
      .select('*, profiles(first_name, last_name, avatar_url)')
      .single();
    if (data) setComments((prev) => [...prev, data]);
  };

  const toggleCommentReact = async (commentId: string) => {
    if (!currentUserId) return;
    if (myCommentReacts[commentId]) {
      await supabase.from('comment_reactions').delete().eq('comment_id', commentId).eq('user_id', currentUserId);
      setMyCommentReacts((m) => ({ ...m, [commentId]: false }));
      setCommentReacts((c) => ({ ...c, [commentId]: Math.max(0, (c[commentId] || 1) - 1) }));
    } else {
      await supabase.from('comment_reactions').insert([{ comment_id: commentId, user_id: currentUserId, reaction_type: 'like' }]);
      setMyCommentReacts((m) => ({ ...m, [commentId]: true }));
      setCommentReacts((c) => ({ ...c, [commentId]: (c[commentId] || 0) + 1 }));
    }
  };

  const openShareDialog = async () => {
    setShowShareModal(true);
    const { data } = await supabase.from('profiles').select('*').neq('id', currentUserId);
    if (data) setFriends(data);
  };

  const sendPostToFriend = async (friendId: string) => {
    if (sentToIds.includes(friendId)) return;
    const shareMsg = `🏠 Shared Listing: "${post.title}" (${post.location}) - ৳${post.price || 0}`;
    await supabase.from('messages').insert([{ sender_id: currentUserId, receiver_id: friendId, content: shareMsg }]);
    setSentToIds((prev) => [...prev, friendId]);
  };

  const handleAskOwnerDirectly = async () => {
    const targetId = owner?.id || post.user_id;
    const inquiryMsg = `🏠 আসসালামু আলাইকুম! আপনার "${post.title}" (${post.location}) পোস্টটি শেয়ার করে বিস্তারিত জানতে চাচ্ছি বা বাসাটি দেখতে আসতে চাচ্ছি।`;
    await supabase.from('messages').insert([{ sender_id: currentUserId, receiver_id: targetId, content: inquiryMsg }]);
    setAskedOwner(true);
    setTimeout(() => {
      setShowShareModal(false);
      setAskedOwner(false);
      onMessageOwner(owner || { id: targetId, first_name: ownerName });
    }, 800);
  };

  const handleShareToFeed = async () => {
    await supabase.from('posts').insert([{
      user_id: currentUserId,
      category: post.category,
      title: shareCaption ? `${shareCaption} — [Shared: ${post.title}]` : `Shared: ${post.title}`,
      location: post.location,
      landmark: post.landmark,
      map_url: post.map_url,
      price: post.price,
      description: post.description,
      media_urls: post.media_urls,
      video_url: post.video_url,
      privacy: 'public',
      status: 'available'
    }]);
    setReposted(true);
    setTimeout(() => { setShowShareModal(false); setReposted(false); setShareCaption(''); }, 1200);
  };

  const handlePrivacyChange = async (newPrivacy: string) => {
    setPostPrivacy(newPrivacy);
    setShowPostMenu(false);
    await supabase.from('posts').update({ privacy: newPrivacy }).eq('id', post.id);
  };

  const handleDeletePost = async () => {
    setShowPostMenu(false);
    if (!confirm('Are you sure you want to delete this post permanently?')) return;
    await supabase.from('posts').delete().eq('id', post.id);
    setIsDeleted(true);
    if (onDeletePost) onDeletePost(post.id);
  };

  const handleSubmitFbReport = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullReason = reportNote ? `${selectedReportReason} - Note: ${reportNote}` : selectedReportReason;
    await supabase.from('reports').insert([{ reporter_id: currentUserId, post_id: post.id, reason: fullReason }]);

    const { data: admins } = await supabase.from('profiles').select('id').order('created_at', { ascending: true }).limit(1);
    const adminId = admins?.[0]?.id || currentUserId;
    await supabase.from('messages').insert([{
      sender_id: currentUserId,
      receiver_id: adminId,
      content: `🚨 NEW POST REPORT: "${post.title}" (${post.location}) | Reason: ${fullReason}`
    }]);

    setReportSent(true);
    setTimeout(() => {
      setShowReportModal(false);
      setReportSent(false);
      setReportNote('');
    }, 1300);
  };
  if (isDeleted) return null;
  return (
    <div className={`fb-modal-animate rounded-2xl shadow-sm border space-y-3 relative overflow-visible transition-all hover:shadow-md ${darkMode ? 'bg-[#242526] border-[#3E4042]/70' : 'bg-white border-slate-200/80'}`}>
      <div className="p-3.5 sm:p-5 pb-0 space-y-3">
        <div className="flex items-start sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => router.push(post.user_id === currentUserId ? '/profile' : `/profile?user=${post.user_id}`)}
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-tr from-[#2374E1] to-indigo-500 text-white font-bold text-base flex items-center justify-center overflow-hidden shrink-0 cursor-pointer hover:scale-105 transition shadow-xs"
            >
              {owner?.avatar_url ? <img src={owner.avatar_url} alt="" className="w-full h-full object-cover" /> : ownerName[0]}
            </button>
            <div className="min-w-0">
              <div className="font-bold text-[15px] sm:text-base flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => router.push(post.user_id === currentUserId ? '/profile' : `/profile?user=${post.user_id}`)}
                  className="hover:underline text-left cursor-pointer truncate"
                >
                  {ownerName}
                </button>
                {owner?.is_verified && <BadgeCheck className="w-4 h-4 text-[#2374E1] shrink-0" />}
                {post.user_id !== currentUserId && (
                  <button
                    type="button"
                    onClick={() => onToggleFollow && onToggleFollow(post.user_id)}
                    className={`fb-btn text-xs px-3 py-1 rounded-full font-bold flex items-center gap-1 transition-all duration-200 hover:scale-105 active:scale-95 ${
                      isFollowing
                        ? 'bg-slate-500/20 text-slate-600 dark:text-slate-200 hover:bg-red-500/15 hover:text-red-500'
                        : 'bg-[#2374E1] text-white shadow-xs'
                    }`}
                  >
                    {isFollowing ? <><UserCheck className="w-3 h-3" /> Following</> : <><UserPlus className="w-3 h-3" /> Follow</>}
                  </button>
                )}
                                {/* মালিকের প্রোফাইলে ক্লিকযোগ্য বাটন + রেন্ট/সোল্ড হলে সবার সামনে লাল ব্যাজ */}
                {isOwnerView && post.user_id === currentUserId ? (
                  <button
                    type="button"
                    onClick={() => onToggleStatus && onToggleStatus(post.id, post.status || 'available')}
                    title="Click to toggle Rented / Sold status"
                    className={`fb-btn text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full font-extrabold uppercase cursor-pointer transition hover:scale-105 active:scale-95 ${
                      post.status === 'rented_sold'
                        ? 'bg-red-500 text-white shadow-xs'
                        : 'bg-emerald-500/15 text-emerald-600 border border-emerald-500/30 hover:bg-emerald-500/25'
                    }`}
                  >
                    {post.status === 'rented_sold'
                      ? (post.category === 'buy_sell' ? '✓ SOLD (Click to Undo)' : '✓ RENTED (Click to Undo)')
                      : (post.category === 'buy_sell' ? 'Mark as Sold' : 'Mark as Rented')}
                  </button>
                ) : (
                  post.status === 'rented_sold' && (
                    <span className="text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full bg-red-500/15 text-red-500 border border-red-500/30 font-extrabold uppercase">
                      {post.category === 'buy_sell' ? 'SOLD' : 'RENTED'}
                    </span>
                  )
                )}
              </div>
              <p className="text-xs sm:text-[13px] opacity-75 flex flex-wrap items-center gap-1.5 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" /> <span>{post.location}</span>
                <span>•</span>
                {postPrivacy === 'only_me' ? (
                  <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold"><Lock className="w-3 h-3" /> Only Me</span>
                ) : postPrivacy === 'hidden' ? (
                  <span className="inline-flex items-center gap-0.5 text-purple-500 font-bold"><EyeOff className="w-3 h-3" /> Hidden</span>
                ) : (
                  <span className="inline-flex items-center gap-0.5"><Globe className="w-3 h-3" /> Public</span>
                )}
                {isTrending && <span className="text-[11px] text-amber-500 font-bold flex items-center gap-0.5"><Flame className="w-3.5 h-3.5" /> Boosted</span>}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2 shrink-0">
            <div className="text-right">
              <span className={`text-[10px] sm:text-xs font-bold px-2.5 py-1 rounded-full ${badge.color}`}>{badge.text}</span>
              <p className="font-extrabold text-[#2374E1] text-base sm:text-xl mt-0.5">৳{post.price?.toLocaleString()}</p>
            </div>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setShowPostMenu(!showPostMenu)}
                className="p-1.5 rounded-full hover:bg-slate-500/15 transition"
                title="More Options"
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>

              {showPostMenu && (
                <div className={`fb-modal-animate absolute right-0 top-full mt-1 z-50 w-56 rounded-xl shadow-2xl border p-1.5 space-y-1 text-xs font-bold ${darkMode ? 'bg-[#242526] border-[#3E4042]' : 'bg-white border-slate-200'}`}>
                  {isOwnerView && post.user_id === currentUserId ? (
                    <>
                      <button type="button" onClick={() => handlePrivacyChange('public')} className={`w-full px-3 py-2 rounded-lg flex items-center gap-2 hover:bg-slate-500/15 ${postPrivacy === 'public' ? 'text-[#2374E1]' : ''}`}>
                        <Globe className="w-4 h-4" /> Public (Everyone)
                      </button>
                      <button type="button" onClick={() => handlePrivacyChange('only_me')} className={`w-full px-3 py-2 rounded-lg flex items-center gap-2 hover:bg-slate-500/15 ${postPrivacy === 'only_me' ? 'text-amber-500' : ''}`}>
                        <Lock className="w-4 h-4" /> Only Me
                      </button>
                      <button type="button" onClick={() => handlePrivacyChange('hidden')} className={`w-full px-3 py-2 rounded-lg flex items-center gap-2 hover:bg-slate-500/15 ${postPrivacy === 'hidden' ? 'text-purple-500' : ''}`}>
                        <EyeOff className="w-4 h-4" /> Hide Post
                      </button>
                      <div className="border-t border-slate-500/20 my-1" />
                      <button type="button" onClick={handleDeletePost} className="w-full px-3 py-2 rounded-lg flex items-center gap-2 text-rose-500 hover:bg-rose-500/15">
                        <Trash2 className="w-4 h-4" /> Delete Post
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { setShowPostMenu(false); setShowReportModal(true); }}
                      className="w-full px-3 py-2.5 rounded-lg flex items-start gap-2.5 text-left hover:bg-rose-500/15 text-rose-500"
                    >
                      <Flag className="w-4 h-4 mt-0.5 shrink-0" />
                      <div>
                        <p>Report Post</p>
                        <p className="text-[10px] font-normal opacity-75">Send report & SMS directly to Admin.</p>
                      </div>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        <h3 className="font-bold text-base sm:text-lg">{post.title}</h3>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          {post.landmark && (
            <span className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-600">
              📍 {post.landmark}
            </span>
          )}
          {post.map_url && (
            <a
              href={post.map_url}
              target="_blank"
              rel="noreferrer"
              className="px-2.5 py-1.5 rounded-lg bg-blue-500/15 text-[#2374E1] hover:underline inline-flex items-center gap-1"
            >
              <ExternalLink className="w-3.5 h-3.5" /> View Map Pin
            </a>
          )}
          {(post.location || post.map_url) && (
            <button
              type="button"
              onClick={handleLiveRouteToProperty}
              className="fb-btn px-3 py-1.5 rounded-lg bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-700 hover:to-cyan-700 text-white font-extrabold inline-flex items-center gap-1.5 shadow-sm transition active:scale-95"
            >
              <Navigation className={`w-3.5 h-3.5 ${navLoading ? 'animate-spin' : ''}`} />
              <span>{navLoading ? 'Locating GPS...' : 'Live Route (এখান থেকে যান)'}</span>
            </button>
          )}
        </div>

        {post.property_details && Object.keys(post.property_details).length > 0 && (
          <div className={`p-3 rounded-xl border grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs ${darkMode ? 'bg-[#18191A] border-[#3E4042]' : 'bg-slate-50 border-slate-200'}`}>
            {post.property_details.rooms && <div><span className="opacity-65">Rooms/Bath:</span> <b>{post.property_details.rooms}</b></div>}
            {post.property_details.advance && <div><span className="opacity-65">Advance:</span> <b>৳{Number(post.property_details.advance).toLocaleString()}</b></div>}
            {post.property_details.serviceCharge && <div><span className="opacity-65">Service Charge:</span> <b>৳{Number(post.property_details.serviceCharge).toLocaleString()}</b></div>}
            {post.property_details.sqft && <div><span className="opacity-65">Area Size:</span> <b>{post.property_details.sqft} Sq. Ft.</b></div>}
            {post.property_details.floor && <div><span className="opacity-65">Floor/Lift:</span> <b>{post.property_details.floor}</b></div>}
            {post.property_details.totalMembers && <div><span className="opacity-65">Members:</span> <b>{post.property_details.totalMembers}</b></div>}
            {post.property_details.emptySeats && <div><span className="opacity-65">Empty Seats:</span> <b className="text-emerald-500">{post.property_details.emptySeats}</b></div>}
            {post.property_details.facilities && <div className="col-span-2 sm:col-span-3"><span className="opacity-65">Facilities:</span> <b>{post.property_details.facilities}</b></div>}
          </div>
        )}

        {post.description && <p className="text-[14px] sm:text-[15px] opacity-90 leading-relaxed">{post.description}</p>}
      </div>

      {(photos.length > 0 || post.video_url) && (
        <div className={`grid gap-0.5 bg-black/10 ${photos.length > 0 && post.video_url ? 'grid-cols-1 sm:grid-cols-2' : photos.length >= 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {photos.slice(0, post.video_url ? 1 : 4).map((src, idx) => (
            <div key={idx} onClick={() => onViewPhoto(src)} className="relative h-64 sm:h-80 cursor-pointer overflow-hidden bg-black">
              <img src={src} alt="" className="w-full h-full object-cover hover:scale-[1.02] transition duration-300" />
              {!post.video_url && idx === 3 && photos.length > 4 && (
                <div className="absolute inset-0 bg-black/60 text-white font-extrabold text-2xl flex items-center justify-center">+{photos.length - 4}</div>
              )}
            </div>
          ))}
          {post.video_url && (
            <div className="h-64 sm:h-80 bg-black flex items-center justify-center overflow-hidden">
              <video src={post.video_url} controls className="w-full h-full object-contain" />
            </div>
          )}
        </div>
      )}
      <div className="px-3.5 sm:px-5 pb-4 space-y-2.5">
        <div className="flex items-center justify-between text-xs opacity-75 pt-1">
          <div className="flex items-center gap-1.5">
            {reactionCount > 0 && (
              <>
                <span className="flex -space-x-1 text-sm"><span>👍</span><span>❤️</span><span>🏠</span></span>
                <span className="font-semibold">{reactionCount}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-3 font-medium">
            <button type="button" onClick={loadComments} className="hover:underline">{comments.length > 0 ? `${comments.length} Comments` : 'Comments'}</button>
            <button type="button" onClick={openShareDialog} className="hover:underline">Share</button>
          </div>
        </div>

        <div className="border-t border-b border-slate-500/20 py-1 grid grid-cols-3 gap-1 text-[13px] sm:text-sm font-bold relative">
          <div className="relative" onMouseEnter={() => setShowReactionTray(true)} onMouseLeave={() => setShowReactionTray(false)}>
            {showReactionTray && (
              <div className="absolute bottom-full left-0 pb-2 z-50">
                <div className={`fb-reaction-dock px-3 py-2 rounded-full shadow-2xl border flex items-center gap-2 sm:gap-3 ${darkMode ? 'bg-[#242526] border-[#3E4042]' : 'bg-white border-slate-200'}`}>
                  {REACTIONS.map((item) => (
                    <button key={item.id} type="button" onClick={() => { onReact(post.id, item.id); setShowReactionTray(false); }} className="fb-reaction-item group relative flex flex-col items-center cursor-pointer">
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-7 px-2 py-0.5 rounded-full bg-black/85 text-white text-[10px] font-bold whitespace-nowrap pointer-events-none">{item.label}</span>
                      <span className="text-xl sm:text-2xl leading-none select-none">{item.emoji}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            <button type="button" onClick={() => setShowReactionTray((prev) => !prev)} className={`w-full py-2 rounded-lg hover:bg-slate-500/10 flex items-center justify-center gap-1.5 transition ${activeReactObj ? activeReactObj.color : 'opacity-80'}`}>
              {activeReactObj ? <span className="text-base leading-none">{activeReactObj.emoji}</span> : <ThumbsUp className="w-4 h-4" />}
              <span>{activeReactObj ? activeReactObj.label : 'Like'}</span>
            </button>
          </div>

          <button type="button" onClick={loadComments} className="w-full py-2 rounded-lg hover:bg-slate-500/10 flex items-center justify-center gap-1.5 opacity-80">
            <MessageSquare className="w-4 h-4" /> Comment
          </button>

          <button type="button" onClick={openShareDialog} className="w-full py-2 rounded-lg hover:bg-slate-500/10 flex items-center justify-center gap-1.5 opacity-80">
            <Share2 className="w-4 h-4" /> Share
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <button onClick={() => onToggleSave(post.id)} className={`fb-btn px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${isSaved ? 'bg-indigo-600 text-white shadow-xs' : 'bg-slate-500/10'}`}>
            <Bookmark className="w-3.5 h-3.5" /> {isSaved ? 'Saved in Wishlist' : 'Save Wishlist'}
          </button>

          {isOwnerView && onToggleStatus ? (
            <button onClick={() => onToggleStatus(post.id, post.status || 'available')} className={`fb-btn px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${post.status === 'rented_sold' ? 'bg-emerald-600 text-white' : 'bg-amber-500/15 text-amber-600'}`}>
              <CheckCircle2 className="w-4 h-4" />
              {post.status === 'rented_sold' ? 'Re-open Listing (Available)' : 'Mark as Rented / Sold'}
            </button>
          ) : (
            <div className="flex items-center gap-2 flex-1 justify-end">
              {owner?.phone && !owner?.hide_phone ? (
                <a href={`tel:${owner.phone}`} className="fb-btn px-3.5 py-2 rounded-xl bg-blue-600/15 text-[#2374E1] font-bold text-xs flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" /> Call
                </a>
              ) : (
                <span className="text-xs opacity-60 flex items-center gap-1"><User className="w-3.5 h-3.5" /> Private</span>
              )}
              <button onClick={() => onMessageOwner(owner || { id: post.user_id, first_name: ownerName })} className="fb-btn px-4 py-2 rounded-xl bg-[#2374E1] hover:bg-[#1B64C8] text-white font-bold text-xs flex items-center gap-1.5 shadow-xs">
                <MessageCircle className="w-3.5 h-3.5" /> Message Owner
              </button>
            </div>
          )}
        </div>
        {showComments && (
          <div className={`pt-3 border-t border-slate-500/20 space-y-2.5 ${darkMode ? 'text-white' : 'text-slate-900'}`}>
            {loadingComments ? <p className="text-xs opacity-60">Loading comments...</p> : comments.length === 0 ? <p className="text-xs opacity-60">No comments yet. Write a comment!</p> : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto">
                {comments.filter((c) => !c.parent_id).map((c) => (
                  <div key={c.id} className="space-y-1.5">
                    <div className={`p-2.5 rounded-2xl text-xs inline-block max-w-[90%] ${darkMode ? 'bg-[#3A3B3C]' : 'bg-[#F0F2F5]'}`}>
                      <p className="font-bold">{c.profiles?.first_name} {c.profiles?.last_name}</p>
                      {c.content && <p className="mt-0.5 opacity-95">{c.content}</p>}
                      {c.image_url && <img src={c.image_url} alt="" onClick={() => onViewPhoto(c.image_url)} className="mt-1.5 max-h-36 rounded-lg cursor-pointer" />}
                      <div className="flex items-center gap-3 mt-1.5 text-[11px] font-bold opacity-75">
                        <button type="button" onClick={() => toggleCommentReact(c.id)} className={myCommentReacts[c.id] ? 'text-[#2374E1]' : ''}>Like ({commentReacts[c.id] || 0})</button>
                        <button type="button" onClick={() => setReplyTo(c)} className="hover:underline">Reply</button>
                      </div>
                    </div>
                    {comments.filter((r) => r.parent_id === c.id).map((rep) => (
                      <div key={rep.id} className={`ml-6 p-2.5 rounded-2xl text-xs flex items-start gap-1.5 ${darkMode ? 'bg-[#3A3B3C]/75' : 'bg-[#F0F2F5]/80'}`}>
                        <CornerDownRight className="w-3.5 h-3.5 mt-0.5 opacity-60 shrink-0" />
                        <div>
                          <p className="font-bold">{rep.profiles?.first_name} {rep.profiles?.last_name}</p>
                          {rep.content && <p className="opacity-95">{rep.content}</p>}
                          <button type="button" onClick={() => toggleCommentReact(rep.id)} className={`mt-1 text-[10px] font-bold ${myCommentReacts[rep.id] ? 'text-[#2374E1]' : 'opacity-70'}`}>Like ({commentReacts[rep.id] || 0})</button>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}

            {replyTo && (
              <div className="flex items-center justify-between px-3 py-1 rounded-lg bg-blue-500/15 text-[#2374E1] text-[11px] font-bold">
                <span>Replying to {replyTo.profiles?.first_name}...</span>
                <button type="button" onClick={() => setReplyTo(null)}>Cancel</button>
              </div>
            )}
            {commentImg && (
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-500">
                <span>🖼️ Photo attached: {commentImg.name}</span>
                <button type="button" onClick={() => setCommentImg(null)} className="text-red-500">Remove</button>
              </div>
            )}
            {showCommentEmoji && (
              <div className="flex gap-1.5 flex-wrap p-2 rounded-xl bg-slate-500/10 text-base">
                {COMMENT_EMOJIS.map((em) => <button key={em} type="button" onClick={() => setCommentText((t) => t + em)} className="hover:scale-125 transition">{em}</button>)}
              </div>
            )}
            <form onSubmit={handleAddComment} className={`p-2 rounded-2xl border ${darkMode ? 'bg-[#3A3B3C] border-[#4E4F50]' : 'bg-[#F0F2F5] border-slate-200'}`}>
              <input type="text" placeholder={replyTo ? `Reply to ${replyTo.profiles?.first_name || 'user'}...` : 'Write a comment...'} className="w-full bg-transparent px-2 py-1 text-xs outline-none" value={commentText} onChange={(e) => setCommentText(e.target.value)} />
              <div className="flex items-center justify-between pt-1.5 px-1 border-t border-slate-500/15 mt-1">
                <div className="flex items-center gap-2 text-[#2374E1]">
                  <button type="button" onClick={() => setShowCommentEmoji(!showCommentEmoji)}><Smile className="w-4 h-4" /></button>
                  <label className="cursor-pointer"><ImageIcon className="w-4 h-4" /><input type="file" accept="image/*" className="hidden" onChange={(e) => setCommentImg(e.target.files?.[0] || null)} /></label>
                </div>
                <button type="submit" className="text-[#2374E1] hover:scale-110 transition"><Send className="w-4 h-4" /></button>
              </div>
            </form>
          </div>
        )}
      </div>
      {showShareModal && (
        <div onClick={() => setShowShareModal(false)} className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className={`fb-modal-animate max-w-md w-full rounded-2xl p-4 shadow-2xl space-y-4 ${darkMode ? 'bg-[#242526] text-white' : 'bg-white text-slate-900'}`}>
            <div className="flex items-center justify-between border-b pb-2.5 border-slate-500/20">
              <span className="w-6" /><h3 className="font-extrabold text-lg">Share & Inquire</h3>
              <button onClick={() => setShowShareModal(false)} className="p-1.5 rounded-full bg-slate-500/15"><X className="w-4 h-4" /></button>
            </div>
            <textarea rows={2} placeholder="Say something about this property..." className={`w-full p-2.5 rounded-xl text-xs border outline-none ${darkMode ? 'bg-[#3A3B3C] border-[#4E4F50]' : 'bg-[#F0F2F5] border-slate-200'}`} value={shareCaption} onChange={(e) => setShareCaption(e.target.value)} />
            <div className="flex justify-end">
              <button onClick={handleShareToFeed} className="fb-btn px-5 py-2 rounded-xl bg-[#2374E1] text-white font-bold text-xs shadow">
                {reposted ? 'Shared to Feed ✓' : 'Share now'}
              </button>
            </div>

            <div className="border-t border-slate-500/20 pt-3 space-y-2">
              <p className="font-bold text-sm">Send in Messenger (Friends List)</p>
              <div className="flex gap-3 overflow-x-auto pb-2">
                {friends.map((f) => {
                  const isSent = sentToIds.includes(f.id);
                  return (
                    <div key={f.id} onClick={() => sendPostToFriend(f.id)} className="flex flex-col items-center gap-1 cursor-pointer shrink-0 w-16 text-center">
                      <div className="relative w-12 h-12 rounded-full bg-[#2374E1] text-white font-bold flex items-center justify-center overflow-hidden">
                        {f.avatar_url ? <img src={f.avatar_url} alt="" className="w-full h-full object-cover" /> : (f.first_name?.[0] || 'U')}
                        {isSent && <div className="absolute inset-0 bg-emerald-600/80 flex items-center justify-center"><CheckCircle2 className="w-6 h-6 text-white" /></div>}
                      </div>
                      <span className="text-[11px] font-semibold truncate w-full">{isSent ? 'Sent!' : f.first_name}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-slate-500/20 pt-3 space-y-2">
              <p className="font-bold text-sm">Quick Actions</p>
              <div className="grid grid-cols-3 gap-2.5 text-center text-xs font-bold">
                <button type="button" onClick={handleAskOwnerDirectly} className="fb-btn p-3 rounded-xl flex flex-col items-center gap-1.5 transition hover:scale-105 active:scale-95 bg-emerald-500/15 text-emerald-600">
                  {askedOwner ? <CheckCircle2 className="w-5 h-5 animate-bounce" /> : <MessageCircle className="w-5 h-5" />}
                  <span>{askedOwner ? 'Sent!' : 'Ask Owner'}</span>
                </button>
                <button type="button" onClick={() => { navigator.clipboard.writeText(window.location.origin + '/?post=' + post.id); setCopied(true); setTimeout(() => setCopied(false), 2000); }} className="fb-btn p-3 rounded-xl flex flex-col items-center gap-1.5 transition hover:scale-105 active:scale-95 bg-blue-500/15 text-[#2374E1]">
                  {copied ? <CheckCircle2 className="w-5 h-5 animate-bounce" /> : <Link2 className="w-5 h-5" />}
                  <span>{copied ? 'Copied!' : 'Copy link'}</span>
                </button>
                <button type="button" onClick={handleShareToFeed} className="fb-btn p-3 rounded-xl flex flex-col items-center gap-1.5 transition hover:scale-105 active:scale-95 bg-indigo-500/15 text-indigo-600">
                  {reposted ? <CheckCircle2 className="w-5 h-5 animate-bounce" /> : <Repeat2 className="w-5 h-5" />}
                  <span>{reposted ? 'Posted!' : 'Your feed'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {showReportModal && (
        <div onClick={() => setShowReportModal(false)} className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <form onClick={(e) => e.stopPropagation()} onSubmit={handleSubmitFbReport} className={`fb-modal-animate max-w-md w-full rounded-2xl p-5 shadow-2xl space-y-4 ${darkMode ? 'bg-[#242526] text-white' : 'bg-white text-slate-900'}`}>
            <div className="flex items-center justify-between border-b pb-3 border-slate-500/20">
              <h3 className="font-extrabold text-lg flex items-center gap-2 text-rose-500"><ShieldAlert className="w-5 h-5" /> Report Post</h3>
              <button type="button" onClick={() => setShowReportModal(false)} className="p-1.5 rounded-full bg-slate-500/15"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-xs opacity-75">Please select a problem to report this listing directly to Admin:</p>
            <div className="space-y-2">
              {REPORT_REASONS.map((r) => (
                <div
                  key={r.id}
                  onClick={() => setSelectedReportReason(r.id)}
                  className={`p-3 rounded-xl border cursor-pointer transition ${selectedReportReason === r.id ? 'border-rose-500 bg-rose-500/10' : 'border-slate-500/20 hover:bg-slate-500/5'}`}
                >
                  <p className="font-bold text-xs">{r.title}</p>
                  <p className="text-[11px] opacity-70">{r.desc}</p>
                </div>
              ))}
            </div>
            <input
              type="text"
              placeholder="Optional: Write details for Admin SMS..."
              className={`w-full p-2.5 rounded-xl border text-xs outline-none ${darkMode ? 'bg-[#3A3B3C] border-[#4E4F50]' : 'bg-[#F0F2F5] border-slate-200'}`}
              value={reportNote}
              onChange={(e) => setReportNote(e.target.value)}
            />
            <button type="submit" className="fb-btn w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-sm shadow">
              {reportSent ? 'Report & SMS Sent to Admin ✓' : 'Submit Report to Admin'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
