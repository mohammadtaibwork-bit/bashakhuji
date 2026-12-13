'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { useTheme } from '@/lib/useTheme';
import Logo from '@/components/Logo';
import {
  ArrowLeft, ShieldCheck, Lock, EyeOff, KeyRound, LayoutGrid,
  CheckCircle2, Upload, Moon, Sun, Save, BadgeCheck, Clock, Heart, MessageSquare
} from 'lucide-react';

export default function SettingsPage() {
  const router = useRouter();
  const { darkMode, toggleTheme } = useTheme();
  const [profile, setProfile] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const [hidePhone, setHidePhone] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [tabRent, setTabRent] = useState(true);
  const [tabBuySell, setTabBuySell] = useState(true);
  const [tabSaved, setTabSaved] = useState(true);

  const [newPassword, setNewPassword] = useState('');
  const [nidFile, setNidFile] = useState<File | null>(null);
  const [uploadingNid, setUploadingNid] = useState(false);

  // Activity Log ও Time Spent স্টেট
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [likedHistory, setLikedHistory] = useState<any[]>([]);
  const [commentHistory, setCommentHistory] = useState<any[]>([]);
  useEffect(() => {
    const savedTime = Number(localStorage.getItem('bashakhuji_time_sec') || '120');
    setTotalSeconds(savedTime);
    const timer = setInterval(() => {
      setTotalSeconds((prev) => {
        const next = prev + 1;
        localStorage.setItem('bashakhuji_time_sec', String(next));
        return next;
      });
    }, 1000);

    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push('/auth');
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      if (data) {
        setProfile(data);
        setHidePhone(data.hide_phone || false);
        setIsLocked(data.is_locked || false);
      }
      const savedTabs = localStorage.getItem('bashakhuji_tabs');
      if (savedTabs) {
        const parsed = JSON.parse(savedTabs);
        setTabRent(parsed.rent ?? true);
        setTabBuySell(parsed.buySell ?? true);
        setTabSaved(parsed.saved ?? true);
      }

      const { data: reacts } = await supabase.from('post_reactions').select('*, posts(title, location)').eq('user_id', user.id);
      if (reacts) setLikedHistory(reacts);

      const { data: comms } = await supabase.from('post_comments').select('*, posts(title)').eq('user_id', user.id).order('created_at', { ascending: false });
      if (comms) setCommentHistory(comms);
    };
    load();
    return () => clearInterval(timer);
  }, [router]);

  const handleSavePrivacyAndTabs = async () => {
    if (!profile) return;
    setSaving(true); setMsg('');
    await supabase.from('profiles').update({ hide_phone: hidePhone, is_locked: isLocked }).eq('id', profile.id);
    localStorage.setItem('bashakhuji_tabs', JSON.stringify({ rent: tabRent, buySell: tabBuySell, saved: tabSaved }));
    setSaving(false);
    setMsg('Settings & Privacy preferences saved successfully!');
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) return setMsg('Password must be at least 6 characters!');
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) setMsg(error.message);
    else { setNewPassword(''); setMsg('Password updated securely!'); }
  };

  const handleNidSubmit = async () => {
    if (!profile || !nidFile) return;
    setUploadingNid(true);
    const p = `nids/${profile.id}-${Date.now()}`;
    const { error } = await supabase.storage.from('media').upload(p, nidFile);
    if (!error) {
      const url = supabase.storage.from('media').getPublicUrl(p).data.publicUrl;
      await supabase.from('profiles').update({ nid_image_url: url, nid_status: 'pending' }).eq('id', profile.id);
      setProfile({ ...profile, nid_image_url: url, nid_status: 'pending' });
      setMsg('NID submitted! Admin will review & activate your Blue Verified Badge.');
    }
    setUploadingNid(false);
  };

  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  if (!profile) return <div className="min-h-screen flex items-center justify-center font-bold text-blue-600">Loading Settings...</div>;

  return (
    <div className={`min-h-screen pb-16 transition-colors ${darkMode ? 'bg-[#18191A] text-[#E4E6EB]' : 'bg-[#F0F2F5] text-slate-900'}`}>
      <header className={`sticky top-0 z-30 h-14 px-4 shadow-xs flex items-center justify-between ${darkMode ? 'bg-[#242526] border-b border-[#3E4042]' : 'bg-white border-b'}`}>
        <div className="flex items-center gap-3">
          <button onClick={() => router.push('/profile')} className="p-2 rounded-full hover:bg-slate-500/15"><ArrowLeft className="w-5 h-5" /></button>
          <Logo size="sm" />
        </div>
        <button onClick={toggleTheme} className={`p-2.5 rounded-full ${darkMode ? 'bg-[#3A3B3C] text-yellow-400' : 'bg-[#E4E6EB]'}`}>
          {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
      </header>

      <main className="max-w-3xl mx-auto mt-6 px-3 space-y-5">
        <div className={`p-5 rounded-2xl shadow-xs border ${darkMode ? 'bg-[#242526] border-[#3E4042]' : 'bg-white border-blue-100'}`}>
          <h1 className="text-2xl font-extrabold flex items-center gap-2 text-[#2374E1]">
            <ShieldCheck className="w-7 h-7" /> Accounts Center, Activity & Security
          </h1>
          <p className="text-sm opacity-75 mt-1">View your screen time, likes & comments history, privacy and security settings.</p>
          {msg && <div className="mt-3 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 text-sm font-bold flex items-center gap-2"><CheckCircle2 className="w-5 h-5" /> {msg}</div>}
        </div>

        {/* ১. Your Time on BashaKhuji & Activity Log */}
        <section className={`p-5 rounded-2xl shadow-xs space-y-4 ${darkMode ? 'bg-[#242526]' : 'bg-white'}`}>
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-lg flex items-center gap-2"><Clock className="w-5 h-5 text-emerald-500" /> Your Time & Activity Log</h2>
            <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 font-extrabold text-xs">
              Active Time: {hours} hr {mins} min
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className={`p-3.5 rounded-xl border space-y-2 ${darkMode ? 'bg-[#18191A] border-[#3E4042]' : 'bg-slate-50 border-slate-200'}`}>
              <p className="font-bold text-sm flex items-center gap-1.5 text-pink-500"><Heart className="w-4 h-4" /> Reactions Given ({likedHistory.length})</p>
              {likedHistory.length === 0 ? <p className="opacity-60">No reactions given yet.</p> : likedHistory.map((item, i) => (
                <div key={i} className="p-2 rounded-lg bg-slate-500/10">
                  Reacted <b className="uppercase text-[#2374E1]">{item.reaction_type}</b> on <b>{item.posts?.title || 'a post'}</b>
                </div>
              ))}
            </div>

            <div className={`p-3.5 rounded-xl border space-y-2 ${darkMode ? 'bg-[#18191A] border-[#3E4042]' : 'bg-slate-50 border-slate-200'}`}>
              <p className="font-bold text-sm flex items-center gap-1.5 text-[#2374E1]"><MessageSquare className="w-4 h-4" /> Your Comments ({commentHistory.length})</p>
              {commentHistory.length === 0 ? <p className="opacity-60">No comments written yet.</p> : commentHistory.map((c, i) => (
                <div key={i} className="p-2 rounded-lg bg-slate-500/10">
                  <p className="font-semibold">"{c.content}"</p>
                  <p className="opacity-60 text-[11px]">On: {c.posts?.title || 'Property Post'}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ২. প্রোফাইল ট্যাব কন্ট্রোল ও প্রাইভেসি */}
        <section className={`p-5 rounded-2xl shadow-xs space-y-4 ${darkMode ? 'bg-[#242526]' : 'bg-white'}`}>
          <h2 className="font-bold text-lg flex items-center gap-2"><LayoutGrid className="w-5 h-5 text-[#2374E1]" /> Profile Tabs & Privacy</h2>
          <div className="space-y-2.5 text-sm">
            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-500/20 cursor-pointer">
              <span className="font-semibold">Show "Rent & Mess" Tab on Profile</span>
              <input type="checkbox" checked={tabRent} onChange={(e) => setTabRent(e.target.checked)} className="w-5 h-5 accent-[#2374E1]" />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-500/20 cursor-pointer">
              <span className="font-semibold">Show "Buy & Sell" Tab on Profile</span>
              <input type="checkbox" checked={tabBuySell} onChange={(e) => setTabBuySell(e.target.checked)} className="w-5 h-5 accent-[#2374E1]" />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-500/20 cursor-pointer">
              <span className="font-semibold">Show "Saved / Wishlist" Tab on Profile</span>
              <input type="checkbox" checked={tabSaved} onChange={(e) => setTabSaved(e.target.checked)} className="w-5 h-5 accent-[#2374E1]" />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-500/20 cursor-pointer">
              <span className="font-semibold flex items-center gap-1.5"><EyeOff className="w-4 h-4 text-blue-500" /> Hide Phone Number</span>
              <input type="checkbox" checked={hidePhone} onChange={(e) => setHidePhone(e.target.checked)} className="w-5 h-5 accent-[#2374E1]" />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-500/20 cursor-pointer">
              <span className="font-semibold flex items-center gap-1.5"><Lock className="w-4 h-4 text-red-500" /> Lock Profile</span>
              <input type="checkbox" checked={isLocked} onChange={(e) => setIsLocked(e.target.checked)} className="w-5 h-5 accent-[#2374E1]" />
            </label>
          </div>
          <button onClick={handleSavePrivacyAndTabs} disabled={saving} className="fb-btn bg-[#2374E1] hover:bg-[#1B64C8] text-white font-bold px-6 py-2.5 rounded-xl text-sm flex items-center gap-1.5">
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </section>

        {/* ৩. NID Verification & Password Change */}
        <section className={`p-5 rounded-2xl shadow-xs space-y-3 ${darkMode ? 'bg-[#242526]' : 'bg-white'}`}>
          <h2 className="font-bold text-lg flex items-center gap-2"><BadgeCheck className="w-6 h-6 text-[#2374E1]" /> Identity & NID Verification</h2>
          <div className="p-3 rounded-xl bg-blue-500/10 text-xs font-bold text-[#2374E1]">
            Status: {profile.is_verified ? 'VERIFIED ACCOUNT ✓' : (profile.nid_status || 'NOT SUBMITTED').toUpperCase()}
          </div>
          {!profile.is_verified && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <label className="px-4 py-2.5 rounded-xl border border-dashed border-blue-500 text-xs font-bold text-blue-500 cursor-pointer flex items-center gap-1.5">
                <Upload className="w-4 h-4" /> {nidFile ? nidFile.name : 'Select NID Front Photo'}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => setNidFile(e.target.files?.[0] || null)} />
              </label>
              <button onClick={handleNidSubmit} disabled={!nidFile || uploadingNid} className="fb-btn bg-emerald-600 disabled:opacity-50 text-white font-bold px-5 py-2.5 rounded-xl text-xs">
                {uploadingNid ? 'Uploading...' : 'Submit for Verification'}
              </button>
            </div>
          )}
        </section>

        <form onSubmit={handlePasswordChange} className={`p-5 rounded-2xl shadow-xs space-y-3 ${darkMode ? 'bg-[#242526]' : 'bg-white'}`}>
          <h2 className="font-bold text-lg flex items-center gap-2"><KeyRound className="w-5 h-5 text-indigo-500" /> Change Password</h2>
          <div className="flex gap-2">
            <input type="password" required placeholder="Enter new strong password (min 6 chars)" className={`flex-1 p-2.5 rounded-xl border text-sm ${darkMode ? 'bg-[#3A3B3C] border-[#4E4F50]' : 'bg-[#F0F2F5]'}`} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            <button className="fb-btn bg-indigo-600 text-white font-bold px-5 py-2.5 rounded-xl text-sm">Update</button>
          </div>
        </form>
      </main>
    </div>
  );
}
