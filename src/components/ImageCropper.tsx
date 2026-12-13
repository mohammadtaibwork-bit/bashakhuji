'use client';
import React, { useState, useRef } from 'react';
import { ZoomIn, ZoomOut, Check, X, Move } from 'lucide-react';

interface Props {
  file: File;
  aspect: 'circle' | 'cover';
  onCropComplete: (croppedFile: File) => void;
  onCancel: () => void;
}

export default function ImageCropper({ file, aspect, onCropComplete, onCancel }: Props) {
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [start, setStart] = useState({ x: 0, y: 0 });
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgUrl] = useState(() => URL.createObjectURL(file));

  const boxW = aspect === 'circle' ? 220 : 320;
  const boxH = aspect === 'circle' ? 220 : 120;

  const handleSave = () => {
    const img = imgRef.current;
    if (!img) return;
    const canvas = document.createElement('canvas');
    canvas.width = aspect === 'circle' ? 400 : 800;
    canvas.height = aspect === 'circle' ? 400 : 300;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scaleX = canvas.width / boxW;
    const scaleY = canvas.height / boxH;
    const baseScale = Math.max(boxW / img.naturalWidth, boxH / img.naturalHeight) * zoom;
    const drawW = img.naturalWidth * baseScale * scaleX;
    const drawH = img.naturalHeight * baseScale * scaleY;
    const drawX = (canvas.width - drawW) / 2 + pos.x * scaleX;
    const drawY = (canvas.height - drawH) / 2 + pos.y * scaleY;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, drawX, drawY, drawW, drawH);

    canvas.toBlob((blob) => {
      if (blob) {
        onCropComplete(new File([blob], `cropped-${Date.now()}.jpg`, { type: 'image/jpeg' }));
      }
    }, 'image/jpeg', 0.92);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-slate-800 dark:text-white">
            Adjust {aspect === 'circle' ? 'Profile Picture' : 'Cover Photo'}
          </h3>
          <button onClick={onCancel} className="text-slate-400 hover:text-red-500"><X className="w-5 h-5" /></button>
        </div>

        <p className="text-xs text-slate-500 flex items-center justify-center gap-1">
          <Move className="w-3.5 h-3.5" /> Drag image to reposition & use slider to zoom
        </p>

        <div
          onMouseDown={(e) => { setDragging(true); setStart({ x: e.clientX - pos.x, y: e.clientY - pos.y }); }}
          onMouseMove={(e) => { if (dragging) setPos({ x: e.clientX - start.x, y: e.clientY - start.y }); }}
          onMouseUp={() => setDragging(false)}
          onMouseLeave={() => setDragging(false)}
          className="relative mx-auto overflow-hidden bg-slate-900 border-2 border-blue-500 cursor-grab active:cursor-grabbing select-none flex items-center justify-center"
          style={{ width: boxW, height: boxH, borderRadius: aspect === 'circle' ? '9999px' : '12px' }}
        >
          <img
            ref={imgRef}
            src={imgUrl}
            alt="Crop"
            draggable={false}
            style={{ transform: `translate(${pos.x}px, ${pos.y}px) scale(${zoom})`, maxWidth: 'none', maxHeight: 'none', width: aspect === 'circle' ? '100%' : '100%', height: 'auto' }}
          />
        </div>

        <div className="flex items-center gap-3 px-2">
          <ZoomOut className="w-4 h-4 text-slate-500" />
          <input type="range" min="1" max="3" step="0.05" value={zoom} onChange={(e) => setZoom(parseFloat(e.target.value))} className="w-full accent-blue-600" />
          <ZoomIn className="w-4 h-4 text-slate-500" />
        </div>

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onCancel} className="w-1/2 py-2.5 rounded-xl bg-slate-200 text-slate-800 font-semibold">Cancel</button>
          <button type="button" onClick={handleSave} className="w-1/2 py-2.5 rounded-xl bg-blue-600 text-white font-bold flex items-center justify-center gap-1">
            <Check className="w-4 h-4" /> Crop & Save
          </button>
        </div>
      </div>
    </div>
  );
}
