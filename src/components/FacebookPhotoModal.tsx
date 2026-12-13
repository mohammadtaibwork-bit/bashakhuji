'use client';
import React, { useState, useRef } from 'react';
import { Upload, Pencil, X, ZoomIn, ZoomOut, Move, Globe } from 'lucide-react';

interface Props {
  type: 'avatar' | 'cover';
  previousPhotos: string[];
  onSaveCropped: (file: File) => Promise<void>;
  onSelectExisting: (url: string) => Promise<void>;
  onClose: () => void;
}

export default function FacebookPhotoModal({ type, previousPhotos, onSaveCropped, onSelectExisting, onClose }: Props) {
  const [step, setStep] = useState<'gallery' | 'edit'>('gallery');
  const [imgSrc, setImgSrc] = useState<string>('');
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [start, setStart] = useState({ x: 0, y: 0 });
  const [saving, setSaving] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const boxW = type === 'avatar' ? 280 : 420;
  const boxH = type === 'avatar' ? 280 : 160;

  const handleFilePick = (file: File) => {
    setImgSrc(URL.createObjectURL(file));
    setZoom(1);
    setPos({ x: 0, y: 0 });
    setStep('edit');
  };

  const handleCropAndSave = () => {
    const img = imgRef.current;
    if (!img) return;
    setSaving(true);
    const canvas = document.createElement('canvas');
    canvas.width = type === 'avatar' ? 500 : 1200;
    canvas.height = type === 'avatar' ? 500 : 450;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scaleX = canvas.width / boxW;
    const scaleY = canvas.height / boxH;
    const baseScale = Math.max(boxW / img.naturalWidth, boxH / img.naturalHeight) * zoom;
    const drawW = img.naturalWidth * baseScale * scaleX;
    const drawH = img.naturalHeight * baseScale * scaleY;
    const drawX = (canvas.width - drawW) / 2 + pos.x * scaleX;
    const drawY = (canvas.height - drawH) / 2 + pos.y * scaleY;

    ctx.fillStyle = '#18191A';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, drawX, drawY, drawW, drawH);

    canvas.toBlob(async (blob) => {
      if (blob) {
        await onSaveCropped(new File([blob], `${type}-${Date.now()}.jpg`, { type: 'image/jpeg' }));
      }
      setSaving(false);
    }, 'image/jpeg', 0.92);
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="fb-modal-animate bg-[#242526] text-[#E4E6EB] border border-[#3E4042] rounded-xl max-w-xl w-full shadow-2xl overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#3E4042] flex items-center justify-between">
          <div className="w-8" />
          <h3 className="font-bold text-lg">
            {step === 'gallery' ? (type === 'avatar' ? 'Choose profile picture' : 'Choose cover photo') : 'Edit thumbnail'}
          </h3>
          <button onClick={onClose} className="w-9 h-9 rounded-full bg-[#3A3B3C] hover:bg-[#4E4F50] flex items-center justify-center">
            <X className="w-5 h-5" />
          </button>
        </div>

        {step === 'gallery' ? (
          <div className="p-4 space-y-5 max-h-[75vh] overflow-y-auto">
            <div className="flex gap-2.5">
              <label className="flex-1 py-2.5 px-4 rounded-lg bg-[#2374E1]/20 hover:bg-[#2374E1]/30 text-[#4599FF] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition">
                <Upload className="w-4 h-4" /> + Upload Photo
                <input type="file" accept="image/*" className="hidden" onChange={(e) => { if (e.target.files?.[0]) handleFilePick(e.target.files[0]); }} />
              </label>
              {previousPhotos.length > 0 && (
                <button onClick={() => { setImgSrc(previousPhotos[0]); setStep('edit'); }} className="p-2.5 rounded-lg bg-[#3A3B3C] hover:bg-[#4E4F50]" title="Edit Thumbnail">
                  <Pencil className="w-4 h-4" />
                </button>
              )}
            </div>

            <div>
              <h4 className="font-bold text-sm mb-2.5 text-[#B0B3B8]">Uploaded Photos</h4>
              {previousPhotos.length === 0 ? (
                <p className="text-xs text-[#B0B3B8] py-6 text-center bg-[#18191A] rounded-lg">No previous photos yet. Click "+ Upload Photo" above!</p>
              ) : (
                <div className="grid grid-cols-4 gap-2">
                  {previousPhotos.map((url, idx) => (
                    <img key={idx} src={url} alt="" onClick={() => onSelectExisting(url)} className="w-full h-24 object-cover rounded-lg cursor-pointer hover:opacity-80 border border-transparent hover:border-blue-500 transition" />
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="p-5 space-y-4">
            <div
              onMouseDown={(e) => { setDragging(true); setStart({ x: e.clientX - pos.x, y: e.clientY - pos.y }); }}
              onMouseMove={(e) => { if (dragging) setPos({ x: e.clientX - start.x, y: e.clientY - start.y }); }}
              onMouseUp={() => setDragging(false)}
              onMouseLeave={() => setDragging(false)}
              className="relative mx-auto overflow-hidden bg-[#18191A] border-2 border-[#3E4042] cursor-grab active:cursor-grabbing select-none flex items-center justify-center"
              style={{ width: boxW, height: boxH, borderRadius: type === 'avatar' ? '9999px' : '12px' }}
            >
              <img
                ref={imgRef}
                src={imgSrc}
                alt="Preview"
                crossOrigin="anonymous"
                draggable={false}
                style={{ transform: `translate(${pos.x}px, ${pos.y}px) scale(${zoom})`, width: '100%', height: 'auto' }}
              />
              <div className="absolute bottom-3 bg-black/70 text-white text-xs px-3 py-1 rounded-md flex items-center gap-1.5 pointer-events-none">
                <Move className="w-3.5 h-3.5" /> Drag to reposition image
              </div>
            </div>

            <div className="flex items-center gap-3 max-w-sm mx-auto">
              <ZoomOut className="w-5 h-5 text-[#B0B3B8]" />
              <input type="range" min="1" max="3" step="0.05" value={zoom} onChange={(e) => setZoom(parseFloat(e.target.value))} className="w-full accent-[#2374E1]" />
              <ZoomIn className="w-5 h-5 text-[#B0B3B8]" />
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#3E4042]">
              <span className="text-xs text-[#B0B3B8] flex items-center gap-1.5"><Globe className="w-4 h-4" /> Your {type === 'avatar' ? 'profile picture' : 'cover photo'} is public.</span>
              <div className="flex gap-2">
                <button type="button" onClick={() => setStep('gallery')} className="px-4 py-2 rounded-lg text-sm font-semibold text-[#4599FF] hover:bg-[#3A3B3C]">Cancel</button>
                <button type="button" onClick={handleCropAndSave} disabled={saving} className="px-6 py-2 rounded-lg text-sm font-semibold bg-[#2374E1] hover:bg-[#1B64C8] text-white">
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
