'use client';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import Logo from '@/components/Logo';
import SignupSteps from '@/components/SignupSteps';
import { ShieldAlert, KeyRound, Eye, EyeOff, Moon, Sun, Home, Building2, ShieldCheck, Clock } from 'lucide-react';

export default function AuthPage() {
  const router = useRouter();
  const [darkMode, setDarkMode] = useState(false);
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const handleSmartError = (msg: string) => {
    const match = msg.match(/after (\d+) seconds/);
    if (match) {
      setCountdown(parseInt(match[1], 10));
      setErrorMsg('');
    } else {
      setErrorMsg(msg);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setErrorMsg('');
    try {
      let targetEmail = loginId.trim();
      const { data: profile } = await supabase.from('profiles').select('*').or(`email.eq.${targetEmail},username.eq.${targetEmail}`).single();
      if (profile) {
        if (profile.locked_until && new Date(profile.locked_until) > new Date()) throw new Error('Locked for 30 mins after 3 wrong tries!');
        targetEmail = profile.email;
      }
      const { error } = await supabase.auth.signInWithPassword({ email: targetEmail, password });
      if (error) {
        if (profile) {
          const tries = (profile.failed_attempts || 0) + 1;
          const lock = tries >= 3 ? new Date(Date.now() + 30 * 60 * 1000).toISOString() : null;
          await supabase.from('profiles').update({ failed_attempts: tries, locked_until: lock }).eq('id', profile.id);
          throw new Error(tries >= 3 ? '3 wrong attempts! Locked for 30 minutes.' : `Wrong password! ${3 - tries} tries left.`);
        }
        throw new Error('Invalid username/email or password.');
      }
      if (profile) await supabase.from('profiles').update({ failed_attempts: 0, locked_until: null }).eq('id', profile.id);
      router.push('/profile');
    } catch (err: any) { handleSmartError(err.message); } finally { setLoading(false); }
  };

  const handleMagicLogin = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setErrorMsg('');
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: 'http://localhost:3000/profile' } });
    if (error) handleSmartError(error.message); else setInfoMsg('Login link sent! Check your Gmail.');
    setLoading(false);
  };

  const toggleInterest = (id: string) => setInterests((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const completeProfile = async () => {
    if (countdown > 0) return;
    setLoading(true); setErrorMsg('');
    try {
      const { data, error: signUpErr } = await supabase.auth.signUp({ email, password });
      if (signUpErr) throw signUpErr;
      const user = data.user;
      if (!user) throw new Error('Could not create account.');
      let avatarUrl = '', coverUrl = '';
      if (avatarFile) {
        const p = `avatars/${user.id}-${Date.now()}`;
        await supabase.storage.from('media').upload(p, avatarFile);
        avatarUrl = supabase.storage.from('media').getPublicUrl(p).data.publicUrl;
      }
      if (coverFile) {
        const p = `covers/${user.id}-${Date.now()}`;
        await supabase.storage.from('media').upload(p, coverFile);
        coverUrl = supabase.storage.from('media').getPublicUrl(p).data.publicUrl;
      }
      const { error } = await supabase.from('profiles').insert([{
        id: user.id, email, first_name: firstName, middle_name: middleName, last_name: lastName,
        username: username.toLowerCase().trim(), interests, avatar_url: avatarUrl, cover_url: coverUrl
      }]);
      if (error) throw error;
      router.push('/profile');
    } catch (err: any) { handleSmartError(err.message); } finally { setLoading(false); }
  };
  const inputCls = `w-full px-4 py-2.5 border rounded-xl transition focus:ring-2 focus:ring-blue-500 outline-none ${darkMode ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300 text-slate-900'}`;
  const cardCls = `group p-4 rounded-2xl border cursor-pointer transition-all duration-300 hover:-translate-y-2 hover:scale-105 hover:shadow-xl active:scale-95 ${darkMode ? 'bg-slate-800 border-slate-700 hover:border-blue-500' : 'bg-white/95 border-blue-100 shadow-sm hover:border-blue-400'}`;
  const btnCls = `transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg active:scale-95 cursor-pointer`;

  return (
    <div className={`min-h-screen transition-colors duration-300 flex flex-col justify-center p-4 md:p-8 ${darkMode ? 'bg-slate-900 text-white' : 'bg-gradient-to-br from-blue-50 via-indigo-50 to-sky-100 text-slate-900'}`}>
      <button onClick={() => setDarkMode(!darkMode)} className={`fixed top-4 right-4 p-2.5 rounded-full shadow border ${btnCls} ${darkMode ? 'bg-slate-800 border-slate-700 text-yellow-400' : 'bg-white border-slate-200 text-slate-700'}`}>
        {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      </button>

      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        <div className="space-y-5 text-center lg:text-left">
          <div className="flex justify-center lg:justify-start hover:scale-105 transition-transform duration-300"><Logo size="lg" /></div>
          <h1 className="text-3xl md:text-4xl font-extrabold leading-tight">
            Find Your Dream Home, Mess Seat & Property in{' '}
            <span className="bg-gradient-to-r from-blue-600 via-indigo-500 to-emerald-500 bg-clip-text text-transparent animate-pulse">Bangladesh</span>
          </h1>
          <p className={`text-base ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
            Connect directly with verified house owners, roommates, and buyers without any middleman hassle.
          </p>
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className={cardCls}>
              <Home className="w-7 h-7 text-blue-600 mx-auto lg:mx-0 mb-1.5 transition-transform duration-300 group-hover:scale-125 group-hover:rotate-6" />
              <p className="font-bold text-sm">Rent & Mess</p>
              <p className="text-xs opacity-75">Family & Bachelor</p>
            </div>
            <div className={cardCls}>
              <Building2 className="w-7 h-7 text-indigo-600 mx-auto lg:mx-0 mb-1.5 transition-transform duration-300 group-hover:scale-125 group-hover:-rotate-6" />
              <p className="font-bold text-sm">Buy & Sell</p>
              <p className="text-xs opacity-75">Flats & Houses</p>
            </div>
            <div className={cardCls}>
              <ShieldCheck className="w-7 h-7 text-green-600 mx-auto lg:mx-0 mb-1.5 transition-transform duration-300 group-hover:scale-125 group-hover:rotate-6" />
              <p className="font-bold text-sm">NID Verified</p>
              <p className="text-xs opacity-75">Safe & Trusted</p>
            </div>
          </div>
        </div>

        <div className={`max-w-md w-full mx-auto rounded-2xl shadow-xl p-6 border ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-blue-100'}`}>
          {countdown > 0 && (
            <div className="bg-amber-500/15 border border-amber-500/40 text-amber-600 p-3 rounded-xl text-sm mb-4 flex items-center justify-center gap-2 font-bold">
              <Clock className="w-5 h-5 animate-spin" />
              <span>Please wait {countdown}s before trying again...</span>
            </div>
          )}
          {errorMsg && <div className="bg-red-500/10 border border-red-500/30 text-red-500 p-3 rounded-xl text-sm mb-4 flex gap-2"><ShieldAlert className="w-5 h-5 shrink-0" /><span>{errorMsg}</span></div>}
          {infoMsg && <div className="bg-green-500/10 border border-green-500/30 text-green-600 p-3 rounded-xl text-sm mb-4">{infoMsg}</div>}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <h2 className="text-xl font-bold text-center">Log in to BashaKhuji</h2>
              <div>
                <label className="block text-xs font-semibold opacity-80 mb-1">Username or Gmail</label>
                <input type="text" required placeholder="Enter username or Gmail" className={inputCls} value={loginId} onChange={(e) => setLoginId(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-semibold opacity-80 mb-1">Password</label>
                <div className="relative">
                  <input type={showPass ? 'text' : 'password'} required placeholder="Enter password" className={`${inputCls} pr-10`} value={password} onChange={(e) => setPassword(e.target.value)} />
                  <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-3 text-slate-400 hover:text-blue-500">
                    {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
              <button disabled={loading || countdown > 0} className={`w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl shadow ${btnCls}`}>{loading ? 'Checking...' : 'Log In'}</button>
              <button type="button" onClick={() => { setMode('forgot'); setErrorMsg(''); setInfoMsg(''); }} className="text-xs text-blue-500 hover:underline flex items-center justify-center gap-1 mx-auto">
                <KeyRound className="w-3.5 h-3.5" /> Forgot Password / Login with Email Link
              </button>
              <div className="text-center pt-3 border-t border-slate-500/20">
                <button type="button" onClick={() => { setMode('signup'); setStep(1); setErrorMsg(''); }} className={`bg-green-600 hover:bg-green-700 text-white font-semibold px-6 py-2.5 rounded-xl text-sm shadow ${btnCls}`}>Create New Account (Free)</button>
              </div>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleMagicLogin} className="space-y-4">
              <h2 className="text-xl font-bold">Instant Gmail Login</h2>
              <input type="email" required placeholder="Your Gmail address" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} />
              <button disabled={loading || countdown > 0} className={`w-full bg-blue-600 disabled:opacity-50 text-white font-bold py-3 rounded-xl ${btnCls}`}>{loading ? 'Sending...' : 'Send Login Link'}</button>
              <div className="text-center"><button type="button" onClick={() => setMode('login')} className="text-sm text-blue-500 hover:underline">Back to Log In</button></div>
            </form>
          )}

          {mode === 'signup' && (
            <div>
              <SignupSteps {...{ darkMode, step, setStep, loading: loading || countdown > 0, setErrorMsg, email, setEmail, firstName, setFirstName, middleName, setMiddleName, lastName, setLastName, username, setUsername, password, setPassword, interests, toggleInterest, avatarFile, setAvatarFile, coverFile, setCoverFile, completeProfile, setMode }} />
              {step < 4 && <div className="mt-4 text-center"><button onClick={() => setMode('login')} className="text-sm text-blue-500 hover:underline">Back to Log In</button></div>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
