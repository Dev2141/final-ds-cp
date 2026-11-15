import React from 'react';

export const AmbientGlow: React.FC = () => {
  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
      aria-hidden="true"
    >
      {/* Primary Lavender / Indigo Glow (Top Left) */}
      <div className="absolute -top-[12%] -left-[10%] w-[55vw] h-[55vw] max-w-[750px] max-h-[750px] rounded-full bg-gradient-to-br from-indigo-200/40 via-purple-200/25 to-transparent blur-[110px]" />

      {/* Soft Rose / Coral Accent Glow (Top Right) */}
      <div className="absolute top-[5%] -right-[8%] w-[45vw] h-[45vw] max-w-[620px] max-h-[620px] rounded-full bg-gradient-to-bl from-rose-200/25 via-pink-100/20 to-transparent blur-[100px]" />

      {/* Royal Indigo Substrate Glow (Center / Lower Right) */}
      <div className="absolute top-[45%] left-[20%] w-[50vw] h-[50vw] max-w-[700px] max-h-[700px] rounded-full bg-gradient-to-tr from-purple-100/30 via-indigo-100/20 to-transparent blur-[120px]" />
    </div>
  );
};
