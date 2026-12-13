'use client';
import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { X, Image as ImageIcon, Video, Navigation, Users, Home, Plus, AlertCircle, Loader2 } from 'lucide-react';

const BD_DIVISIONS: Record<string, string[]> = {
  Dhaka: ['Dhaka', 'Gazipur', 'Narayanganj', 'Tangail', 'Narsingdi', 'Manikganj', 'Munshiganj', 'Faridpur'],
  Chattogram: ['Chattogram', "Cox's Bazar", 'Cumilla', 'Noakhali', 'Feni', 'Brahmanbaria', 'Rangamati'],
  Rajshahi: ['Rajshahi', 'Bogura', 'Pabna', 'Sirajganj', 'Naogaon', 'Natore', 'Chapainawabganj'],
  Khulna: ['Khulna', 'Jashore', 'Kushtia', 'Satkhira', 'Bagerhat', 'Jhenaidah', 'Magura'],
  Sylhet: ['Sylhet', 'Moulvibazar', 'Habiganj', 'Sunamganj'],
  Barishal: ['Barishal', 'Patuakhali', 'Bhola', 'Pirojpur', 'Jhalokati', 'Barguna'],
  Rangpur: ['Rangpur', 'Dinajpur', 'Kurigram', 'Gaibandha', 'Nilphamari', 'Lalmonirhat', 'Thakurgaon'],
  Mymensingh: ['Mymensingh', 'Jamalpur', 'Netrokona', 'Sherpur'],
};

interface Props {
  darkMode: boolean;
  userId: string;
  defaultCategory: 'looking_rent' | 'offering_rent' | 'buy_sell';
  onClose: () => void;
  onPostCreated: (newPost: any) => void;
}

export default function CreatePostModal({ darkMode, userId, defaultCategory, onClose, onPostCreated }: Props) {
  const [category, setCategory] = useState<'looking_rent' | 'offering_rent' | 'buy_sell'>(defaultCategory);
  const [subType, setSubType] = useState<'flat' | 'mess'>('flat');
  const [title, setTitle] = useState('');
  const [division, setDivision] = useState('Dhaka');
  const [district, setDistrict] = useState('Dhaka');
  const [area, setArea] = useState('');
  const [landmark, setLandmark] = useState('');
  const [mapUrl, setMapUrl] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [price, setPrice] = useState('');
  const [desc, setDesc] = useState('');

  const [totalMembers, setTotalMembers] = useState('');
  const [emptySeats, setEmptySeats] = useState('');
  const [facilities, setFacilities] = useState('Meal System, Wi-Fi, Maid (Bua)');
  const [advance, setAdvance] = useState('');
  const [serviceCharge, setServiceCharge] = useState('');
  const [rooms, setRooms] = useState('');
  const [sqft, setSqft] = useState('');
  const [floor, setFloor] = useState('');

  const [photos, setPhotos] = useState<File[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState('');
  const [posting, setPosting] = useState(false);
  const handleUseCurrentGPS = () => {
    if (!navigator.geolocation) return alert('GPS not supported on this browser');
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        setMapUrl(`https://google.com{lat},${lon}`);
        try {
          const res = await fetch(`https://openstreetmap.org{lat}&lon=${lon}`);
          const geo = await res.json();
          const detectedArea = geo.address?.suburb || geo.address?.neighbourhood || geo.address?.city_district;
          if (detectedArea && !area) {
            setArea(detectedArea);
            setFieldErrors((e) => ({ ...e, area: '' }));
          }
        } catch {}
        setGpsLoading(false);
      },
      () => { setGpsLoading(false); alert('Please allow Location permission in your browser!'); }
    );
  };

  const handleAddPhotos = (files: FileList | null) => {
    if (!files) return;
    setPhotos((prev) => [...prev, ...Array.from(files)]);
    setErrorMsg('');
  };

  const removePhoto = (index: number) => setPhotos((prev) => prev.filter((_, i) => i !== index));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const errs: Record<string, string> = {};
    if (!title.trim()) errs.title = 'পোস্টের শিরোনাম (Headline) দেওয়া আবশ্যক!';
    if (!area.trim()) errs.area = 'এলাকা বা থানার নাম (Area / Thana) পূরণ করা হয়নি!';
    if (!price.trim() || Number(price) <= 0) errs.price = 'ভাড়া বা বিক্রয় মূল্য (Amount ৳) দেওয়া আবশ্যক!';
    if (Object.keys(errs).length > 0) return setFieldErrors(errs);
    setFieldErrors({});

    if (videoFile && photos.length === 0) {
      return setErrorMsg('নিয়ম অনুযায়ী: আলাদা করে শুধু ভিডিও ছাড়া যাবে না। ভিডিওর সাথে অন্তত ১টি ছবি যুক্ত করুন!');
    }
    setPosting(true);

    const photoPromises = photos.map(async (file, idx) => {
      const p = `posts/${userId}-${Date.now()}-${idx}`;
      const { error } = await supabase.storage.from('media').upload(p, file);
      return !error ? supabase.storage.from('media').getPublicUrl(p).data.publicUrl : null;
    });

    const videoPromise = videoFile
      ? (async () => {
          const vp = `videos/${userId}-${Date.now()}`;
          const { error } = await supabase.storage.from('media').upload(vp, videoFile);
          return !error ? supabase.storage.from('media').getPublicUrl(vp).data.publicUrl : '';
        })()
      : Promise.resolve('');

    const [uploadedPhotos, uploadedVideoUrl] = await Promise.all([Promise.all(photoPromises), videoPromise]);
    const mediaUrls = uploadedPhotos.filter(Boolean) as string[];

    const fullLocation = `${area.trim()}, ${district}, ${division}`;
    const finalMapUrl = mapUrl.trim() || `https://google.com{encodeURIComponent(fullLocation)}`;

    const propertyDetails = subType === 'mess'
      ? { subType: 'mess', totalMembers, emptySeats, facilities }
      : category === 'buy_sell'
        ? { subType: 'sale', sqft, rooms, floor }
        : { subType: 'flat_rent', rooms, advance, serviceCharge };

    const { data, error } = await supabase.from('posts').insert([{
      user_id: userId, category, title: title.trim(), division, district, area: area.trim(),
      location: fullLocation, landmark: landmark.trim(), map_url: finalMapUrl,
      price: Number(price) || 0, description: desc.trim(),
      property_details: propertyDetails, media_urls: mediaUrls,
      video_url: uploadedVideoUrl, status: 'available'
    }]).select().single();

    setPosting(false);
    if (error) return setErrorMsg(error.message);
    if (data) {
      onPostCreated(data);
      onClose();
    }
  };

  const getInputCls = (hasErr?: string) =>
    `w-full p-2.5 border rounded-xl text-sm outline-none transition ${
      hasErr ? 'border-red-500 bg-red-500/5 ring-1 ring-red-500' : darkMode ? 'bg-[#3A3B3C] border-[#4E4F50] text-white' : 'bg-[#F0F2F5] border-slate-200 text-slate-900'
    }`;
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
      <form onSubmit={handleSubmit} noValidate className={`relative fb-modal-animate max-w-2xl w-full rounded-2xl p-5 shadow-2xl space-y-3.5 my-6 max-h-[90vh] overflow-y-auto ${darkMode ? 'bg-[#242526] text-white border border-[#3E4042]' : 'bg-white text-slate-900'}`}>
        {posting && (
          <div className={`absolute inset-0 z-50 backdrop-blur-xs rounded-2xl flex flex-col items-center justify-center gap-3 ${darkMode ? 'bg-[#242526]/85' : 'bg-white/85'}`}>
            <div className="w-14 h-14 rounded-full bg-[#2374E1]/15 flex items-center justify-center">
              <Loader2 className="w-8 h-8 text-[#2374E1] animate-spin" />
            </div>
            <p className="font-extrabold text-lg text-[#2374E1]">Posting...</p>
            <p className="text-xs opacity-75">Uploading your photos, video & property details</p>
          </div>
        )}

        <div className="flex justify-between items-center border-b pb-3 border-slate-500/20">
          <h3 className="font-bold text-lg">Create Property Listing</h3>
          <button type="button" onClick={onClose} className="fb-btn p-1.5 rounded-full bg-slate-500/20"><X className="w-5 h-5" /></button>
        </div>

        {errorMsg && <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-500 text-xs font-bold">{errorMsg}</div>}

        <div className="grid grid-cols-3 gap-2 text-xs font-bold">
          <button type="button" onClick={() => setCategory('looking_rent')} className={`py-2.5 rounded-xl border ${category === 'looking_rent' ? 'bg-[#2374E1] text-white border-[#2374E1]' : 'border-slate-500/30'}`}>বাসা ভাড়া নেব</button>
          <button type="button" onClick={() => setCategory('offering_rent')} className={`py-2.5 rounded-xl border ${category === 'offering_rent' ? 'bg-emerald-600 text-white border-emerald-600' : 'border-slate-500/30'}`}>বাসা ভাড়া দেব</button>
          <button type="button" onClick={() => setCategory('buy_sell')} className={`py-2.5 rounded-xl border ${category === 'buy_sell' ? 'bg-indigo-600 text-white border-indigo-600' : 'border-slate-500/30'}`}>ফ্ল্যাট/বাড়ি বিক্রি</button>
        </div>

        {category !== 'buy_sell' && (
          <div className="flex gap-2 text-xs font-bold">
            <button type="button" onClick={() => setSubType('flat')} className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-1.5 border ${subType === 'flat' ? 'bg-blue-500/15 border-blue-500 text-blue-500' : 'border-slate-500/20'}`}><Home className="w-4 h-4" /> Family / Bachelor Flat</button>
            <button type="button" onClick={() => setSubType('mess')} className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-1.5 border ${subType === 'mess' ? 'bg-blue-500/15 border-blue-500 text-blue-500' : 'border-slate-500/20'}`}><Users className="w-4 h-4" /> Mess / Roommate Seat</button>
          </div>
        )}

        <div>
          <input type="text" placeholder="Headline (e.g. 2 Room Family Flat / 1 Mess Seat Available)" className={getInputCls(fieldErrors.title)} value={title} onChange={(e) => { setTitle(e.target.value); setFieldErrors((f) => ({ ...f, title: '' })); }} />
          {fieldErrors.title && <p className="text-red-500 text-xs font-bold mt-1 flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" /> {fieldErrors.title}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <select className={getInputCls()} value={division} onChange={(e) => { setDivision(e.target.value); setDistrict(BD_DIVISIONS[e.target.value][0]); }}>
            {Object.keys(BD_DIVISIONS).map((div) => <option key={div} value={div}>{div} Division</option>)}
          </select>
          <select className={getInputCls()} value={district} onChange={(e) => setDistrict(e.target.value)}>
            {BD_DIVISIONS[division].map((dist) => <option key={dist} value={dist}>{dist} District</option>)}
          </select>
          <div>
            <input type="text" placeholder="Area / Thana (e.g. Jatrabari)" className={getInputCls(fieldErrors.area)} value={area} onChange={(e) => { setArea(e.target.value); setFieldErrors((f) => ({ ...f, area: '' })); }} />
            {fieldErrors.area && <p className="text-red-500 text-[11px] font-bold mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> {fieldErrors.area}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input type="text" placeholder="Landmark (e.g. ধোনিয়া বাজার থেকে ৫ মিনিট পথ)" className={getInputCls()} value={landmark} onChange={(e) => setLandmark(e.target.value)} />
          <div className="flex gap-1.5">
            <input type="text" placeholder="Google Maps Link" className={getInputCls()} value={mapUrl} onChange={(e) => setMapUrl(e.target.value)} />
            <button type="button" onClick={handleUseCurrentGPS} className="fb-btn px-3 rounded-xl bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-600 font-bold text-xs flex items-center gap-1.5 shrink-0">
              <Navigation className="w-4 h-4" /> {gpsLoading ? 'Locating...' : 'Use My Location'}
            </button>
          </div>
        </div>
        <div>
          {subType === 'mess' && category !== 'buy_sell' ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <input type="number" placeholder="Seat Rent (৳)" className={getInputCls(fieldErrors.price)} value={price} onChange={(e) => { setPrice(e.target.value); setFieldErrors((f) => ({ ...f, price: '' })); }} />
              <input type="number" placeholder="Total Members" className={getInputCls()} value={totalMembers} onChange={(e) => setTotalMembers(e.target.value)} />
              <input type="number" placeholder="Empty Seats" className={getInputCls()} value={emptySeats} onChange={(e) => setEmptySeats(e.target.value)} />
              <input type="text" placeholder="Meal, Wi-Fi, Bua" className={getInputCls()} value={facilities} onChange={(e) => setFacilities(e.target.value)} />
            </div>
          ) : category === 'buy_sell' ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <input type="number" placeholder="Sale Price (৳)" className={getInputCls(fieldErrors.price)} value={price} onChange={(e) => { setPrice(e.target.value); setFieldErrors((f) => ({ ...f, price: '' })); }} />
              <input type="number" placeholder="Size (Sq. Ft.)" className={getInputCls()} value={sqft} onChange={(e) => setSqft(e.target.value)} />
              <input type="text" placeholder="Bed & Bath (3B 2B)" className={getInputCls()} value={rooms} onChange={(e) => setRooms(e.target.value)} />
              <input type="text" placeholder="Floor & Lift/Parking" className={getInputCls()} value={floor} onChange={(e) => setFloor(e.target.value)} />
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <input type="number" placeholder="Monthly Rent (৳)" className={getInputCls(fieldErrors.price)} value={price} onChange={(e) => { setPrice(e.target.value); setFieldErrors((f) => ({ ...f, price: '' })); }} />
              <input type="number" placeholder="Advance (৳)" className={getInputCls()} value={advance} onChange={(e) => setAdvance(e.target.value)} />
              <input type="number" placeholder="Service Charge (৳)" className={getInputCls()} value={serviceCharge} onChange={(e) => setServiceCharge(e.target.value)} />
              <input type="text" placeholder="Rooms & Bath (2R 2B)" className={getInputCls()} value={rooms} onChange={(e) => setRooms(e.target.value)} />
            </div>
          )}
          {fieldErrors.price && <p className="text-red-500 text-xs font-bold mt-1 flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" /> {fieldErrors.price}</p>}
        </div>

        <textarea rows={2} placeholder="Write full property description, rules, gas/water availability..." className={getInputCls()} value={desc} onChange={(e) => setDesc(e.target.value)} />

        {(photos.length > 0 || videoFile) && (
          <div className={`p-3 rounded-xl border space-y-2 ${darkMode ? 'bg-[#18191A] border-[#3E4042]' : 'bg-slate-50 border-slate-200'}`}>
            <p className="text-xs font-bold text-[#2374E1]">Selected Media: {photos.length} Photo(s) {videoFile ? '+ 1 Video' : ''}</p>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {photos.map((file, idx) => (
                <div key={idx} className="relative h-20 rounded-lg overflow-hidden border border-slate-500/30">
                  <img src={URL.createObjectURL(file)} alt="" className="w-full h-full object-cover" />
                  <button type="button" onClick={() => removePhoto(idx)} className="absolute top-1 right-1 bg-black/75 text-white p-1 rounded-full hover:bg-red-600"><X className="w-3 h-3" /></button>
                </div>
              ))}
              {videoFile && (
                <div className="relative h-20 rounded-lg overflow-hidden border border-purple-500/40 bg-black flex items-center justify-center">
                  <video src={URL.createObjectURL(videoFile)} className="w-full h-full object-cover opacity-80" />
                  <span className="absolute bottom-1 left-1 bg-purple-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">VIDEO</span>
                  <button type="button" onClick={() => setVideoFile(null)} className="absolute top-1 right-1 bg-black/75 text-white p-1 rounded-full hover:bg-red-600"><X className="w-3 h-3" /></button>
                </div>
              )}
              <label className="h-20 rounded-lg border-2 border-dashed border-slate-400/50 flex flex-col items-center justify-center text-xs font-bold opacity-70 hover:opacity-100 cursor-pointer">
                <Plus className="w-5 h-5" /> Add More
                <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => handleAddPhotos(e.target.files)} />
              </label>
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex gap-2">
            <label className="fb-btn flex items-center gap-1.5 px-3 py-2 rounded-xl bg-green-600/15 text-green-600 text-xs font-bold cursor-pointer">
              <ImageIcon className="w-4 h-4" /> {photos.length > 0 ? `${photos.length} Photo(s)` : 'Add Photos'}
              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => handleAddPhotos(e.target.files)} />
            </label>
            <label className="fb-btn flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-600/15 text-purple-600 text-xs font-bold cursor-pointer">
              <Video className="w-4 h-4" /> {videoFile ? '1 Video Added' : 'Add Video (+Photo)'}
              <input type="file" accept="video/*" className="hidden" onChange={(e) => setVideoFile(e.target.files?.[0] || null)} />
            </label>
          </div>
          <button disabled={posting} className="fb-btn bg-[#2374E1] hover:bg-[#1B64C8] text-white font-bold px-6 py-2.5 rounded-xl text-sm shadow">
            {posting ? 'Posting...' : 'Publish Post'}
          </button>
        </div>
      </form>
    </div>
  );
}
