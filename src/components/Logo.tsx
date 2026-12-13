import React from 'react';
import { Home } from 'lucide-react';

export default function Logo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const iconSizes = { sm: 'w-5 h-5', md: 'w-6 h-6', lg: 'w-8 h-8' };
  const textSizes = { sm: 'text-xl', md: 'text-2xl', lg: 'text-4xl' };

  return (
    <div className="flex items-center gap-2 select-none cursor-pointer group shrink-0">
      <div className="bg-gradient-to-tr from-[#2374E1] to-[#4599FF] text-white p-2 rounded-xl shadow-md group-hover:scale-105 transition-transform">
        <Home className={iconSizes[size]} />
      </div>
      <span className={`font-extrabold tracking-tight whitespace-nowrap ${textSizes[size]}`}>
        <span className="text-[#4599FF]">Basha</span>
        <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">Khuji</span>
      </span>
    </div>
  );
}
