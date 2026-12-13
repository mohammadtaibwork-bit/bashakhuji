'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { useTheme } from '@/lib/useTheme';
import { ShieldCheck, ArrowLeft, Flag, Trash2, Users, Building2 } from 'lucide-react';

export default function AdminPanelPage() {
  const router = useRouter();
  const { darkMode } = useTheme();
  const [reports, setReports] = useState<any[]>([]);
  const [stats, setStats] = useState({ users: 0, posts: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push('/auth');

      const { data: reps } = await supabase.from('reports').select('*').order('created_at', { ascending: false });
      if (reps) setReports(reps);

      const { count: uCount } = await supabase.from('profiles').select('*', { count: 'exact', head: true });
      const { count: pCount } = await supabase.from('posts').select('*', { count: 'exact', head: true });
      setStats({ users: uCount || 0, posts: pCount || 0 });
      setLoading(false);
    };
    loadAdmin();
  }, [router]);

  const deleteReportedPost = async (postId: string, reportId: string) => {
    await supabase.from('posts').delete().eq('id', postId);
    await supabase.from('reports').delete().eq('id', reportId);
    setReports((prev) => prev.filter((r) => r.id !== reportId));
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center font-bold text-[#2374E1]">Loading Admin Panel...</div>;

  return (
    <div className={`min-h-screen p-4 sm:p-6 ${darkMode ? 'bg-[#18191A] text-white' : 'bg-[#F0F2F5] text-slate-900'}`}>
      <div className="max-w-4xl mx-auto space-y-5">
        <div className={`p-4 rounded-2xl shadow-xs flex items-center justify-between ${darkMode ? 'bg-[#242526]' : 'bg-white'}`}>
          <div className="flex items-center gap-3">
            <button onClick={() => router.push('/')} className="p-2 rounded-full bg-slate-500/15"><ArrowLeft className="w-5 h-5" /></button>
            <h1 className="font-extrabold text-lg sm:text-xl flex items-center gap-2 text-[#2374E1]">
              <ShieldCheck className="w-6 h-6" /> BashaKhuji Super Admin Panel
            </h1>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className={`p-4 rounded-2xl shadow-xs ${darkMode ? 'bg-[#242526]' : 'bg-white'}`}>
            <p className="text-xs opacity-70 flex items-center gap-1"><Users className="w-4 h-4 text-blue-500" /> Total Users</p>
            <p className="text-2xl font-extrabold mt-1">{stats.users}</p>
          </div>
          <div className={`p-4 rounded-2xl shadow-xs ${darkMode ? 'bg-[#242526]' : 'bg-white'}`}>
            <p className="text-xs opacity-70 flex items-center gap-1"><Building2 className="w-4 h-4 text-emerald-500" /> Total Posts</p>
            <p className="text-2xl font-extrabold mt-1">{stats.posts}</p>
          </div>
          <div className={`p-4 rounded-2xl shadow-xs ${darkMode ? 'bg-[#242526]' : 'bg-white'}`}>
            <p className="text-xs opacity-70 flex items-center gap-1"><Flag className="w-4 h-4 text-rose-500" /> Pending Reports</p>
            <p className="text-2xl font-extrabold mt-1 text-rose-500">{reports.length}</p>
          </div>
        </div>

        <div className={`p-4 rounded-2xl shadow-xs space-y-3 ${darkMode ? 'bg-[#242526]' : 'bg-white'}`}>
          <h2 className="font-bold text-base flex items-center gap-2"><Flag className="w-4 h-4 text-rose-500" /> User Reports & Complaints</h2>
          {reports.length === 0 ? (
            <p className="text-xs opacity-65 py-6 text-center">No pending reports right now!</p>
          ) : (
            <div className="space-y-2.5">
              {reports.map((r) => (
                <div key={r.id} className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${darkMode ? 'bg-[#18191A] border-[#3E4042]' : 'bg-slate-50 border-slate-200'}`}>
                  <div>
                    <p className="font-bold text-sm text-rose-500">Reason: {r.reason}</p>
                    <p className="text-xs opacity-70">Post ID: {r.post_id}</p>
                  </div>
                  <button onClick={() => deleteReportedPost(r.post_id, r.id)} className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold flex items-center gap-1">
                    <Trash2 className="w-3.5 h-3.5" /> Remove Post
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
