'use client';
import React, { useState } from 'react';
import { Check, Camera, ArrowRight, MailCheck, Eye, EyeOff, Crop } from 'lucide-react';
import ImageCropper from './ImageCropper';

const INTEREST_OPTIONS = [
  { id: 'looking_rent', label: 'Looking for Rent / Mess' },
  { id: 'offering_rent', label: 'Offering Rent / Mess' },
  { id: 'want_buy', label: 'Want to Buy Property' },
  { id: 'want_sell', label: 'Want to Sell Property' },
  { id: 'agency', label: 'Real Estate Agency' },
];

export default function SignupSteps(props: any) {
  const [showPass, setShowPass] = useState(false);
  const [rawAvatar, setRawAvatar] = useState<File | null>(null);
  const [rawCover, setRawCover] = useState<File | null>(null);

  const {
    darkMode, step, setStep, loading, setErrorMsg,
    email, setEmail, firstName, setFirstName, middleName, setMiddleName, lastName, setLastName,
    username, setUsername, password, setPassword,
    interests, toggleInterest, avatarFile, setAvatarFile, coverFile, setCoverFile,
    completeProfile, setMode
  } = props;

  const inputCls = darkMode
    ? 'w-full px-3 py-2 border border-slate-600 bg-slate-700 rounded-xl text-white placeholder:text-slate-400'
    : 'w-full px-3 py-2 border border-slate-300 bg-white rounded-xl text-slate-900 placeholder:text-slate-400';
  const labelCls = darkMode ? 'block text-xs font-semibold text-slate-300 mb-1' : 'block text-xs font-semibold text-slate-700 mb-1';
  const titleCls = darkMode ? 'text-xl font-bold text-white' : 'text-xl font-bold text-slate-900';

  if (step === 1) {
    return (
      <div className="space-y-3 text-left">
        <h2 className={titleCls}>Step 1: Personal Info</h2>
        <div>
          <label className={labelCls}>First Name</label>
          <input type="text" placeholder="e.g. MD. Saimoon" className={inputCls} value={firstName} onChange={(e) => setFirstName(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={labelCls}>Middle Name (Optional)</label>
            <input type="text" placeholder="Middle Name" className={inputCls} value={middleName} onChange={(e) => setMiddleName(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Last Name (Optional)</label>
            <input type="text" placeholder="e.g. Islam" className={inputCls} value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </div>
        </div>
        <div>
          <label className={labelCls}>Unique Username *</label>
          <input type="text" required placeholder="e.g. saimoon24" className={inputCls} value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Your Gmail Address *</label>
          <input type="email" required placeholder="example@gmail.com" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Create Password (Min 6 chars) *</label>
          <div className="relative">
            <input type={showPass ? 'text' : 'password'} required placeholder="Enter strong password" className={`${inputCls} pr-10`} value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-2.5 text-slate-400 hover:text-blue-500">
              {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
        </div>
        <button onClick={() => {
          if (!firstName && !middleName && !lastName) return setErrorMsg('Enter at least 1 name!');
          if (!username || !email || password.length < 6) return setErrorMsg('Username, Gmail & 6+ char password required!');
          setErrorMsg(''); setStep(2);
        }} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 mt-2 transition active:scale-95">
          Next <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="space-y-4">
        <h2 className={titleCls}>Step 2: Select Purpose</h2>
        <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>Select at least 1 option (You can select all 5).</p>
        <div className="space-y-2">
          {INTEREST_OPTIONS.map((opt) => {
            const active = interests.includes(opt.id);
            return (
              <div key={opt.id} onClick={() => toggleInterest(opt.id)} className={`p-3 rounded-xl border cursor-pointer flex justify-between transition active:scale-95 ${active ? 'border-blue-500 bg-blue-600/20 text-blue-500 font-semibold' : darkMode ? 'border-slate-600 text-slate-200' : 'border-slate-300 text-slate-800'}`}>
                <span>{opt.label}</span>
                {active && <Check className="w-5 h-5 text-blue-500" />}
              </div>
            );
          })}
        </div>
        <button onClick={() => {
          if (interests.length < 1) return setErrorMsg('Select at least 1 option!');
          setErrorMsg(''); setStep(3);
        }} className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl transition active:scale-95">Next</button>
      </div>
    );
  }

  if (step === 3) {
    return (
      <div className="space-y-4">
        {rawAvatar && <ImageCropper file={rawAvatar} aspect="circle" onCancel={() => setRawAvatar(null)} onCropComplete={(f) => { setAvatarFile(f); setRawAvatar(null); }} />}
        {rawCover && <ImageCropper file={rawCover} aspect="cover" onCancel={() => setRawCover(null)} onCropComplete={(f) => { setCoverFile(f); setRawCover(null); }} />}

        <h2 className={titleCls}>Step 3: Profile & Cover Photo</h2>
        <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>Select photo to crop & adjust like Facebook.</p>
        
        <label className="block border-2 border-dashed border-blue-400/50 rounded-xl p-3 text-center cursor-pointer hover:bg-blue-500/5 transition">
          {avatarFile ? (
            <div className="flex flex-col items-center">
              <img src={URL.createObjectURL(avatarFile)} alt="Avatar" className="w-20 h-20 rounded-full object-cover border-2 border-blue-600 shadow mb-1" />
              <span className="text-xs text-blue-500 font-semibold flex items-center gap-1"><Crop className="w-3 h-3" /> Change / Re-crop Profile</span>
            </div>
          ) : (
            <div className="py-2 text-blue-500 text-sm font-medium"><Camera className="w-6 h-6 mx-auto mb-1" /> Select Profile Picture</div>
          )}
          <input type="file" accept="image/*" className="hidden" onChange={(e) => { if (e.target.files?.[0]) setRawAvatar(e.target.files[0]); }} />
        </label>

        <label className="block border-2 border-dashed border-blue-400/50 rounded-xl p-3 text-center cursor-pointer hover:bg-blue-500/5 transition">
          {coverFile ? (
            <div className="flex flex-col items-center">
              <img src={URL.createObjectURL(coverFile)} alt="Cover" className="w-full h-24 rounded-lg object-cover border border-blue-500 shadow mb-1" />
              <span className="text-xs text-blue-500 font-semibold flex items-center gap-1"><Crop className="w-3 h-3" /> Change / Re-crop Cover</span>
            </div>
          ) : (
            <div className="py-2 text-blue-500 text-sm font-medium"><Camera className="w-6 h-6 mx-auto mb-1" /> Select Cover Photo</div>
          )}
          <input type="file" accept="image/*" className="hidden" onChange={(e) => { if (e.target.files?.[0]) setRawCover(e.target.files[0]); }} />
        </label>

        <div className="flex gap-3">
          <button onClick={completeProfile} disabled={loading} className="w-1/2 bg-slate-200 text-slate-800 py-3 rounded-xl font-semibold transition active:scale-95">Skip & Finish</button>
          <button onClick={completeProfile} disabled={loading} className="w-1/2 bg-blue-600 text-white py-3 rounded-xl font-bold transition active:scale-95">{loading ? 'Creating...' : 'Complete'}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="text-center space-y-4 py-4">
      <MailCheck className="w-14 h-14 text-green-500 mx-auto" />
      <h2 className={titleCls}>Verify Your Gmail!</h2>
      <p className={`text-sm ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
        We sent a link to <b>{email}</b>. Open Gmail and click <b>"Confirm your email address"</b>, then log in!
      </p>
      <button onClick={() => setMode('login')} className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl">Go to Log In</button>
    </div>
  );
}
