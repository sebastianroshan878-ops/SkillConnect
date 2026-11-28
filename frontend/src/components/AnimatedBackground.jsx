import React from 'react';

/**
 * AnimatedBackground
 * Provides a luxury, modern dark SaaS aesthetic with deep black/navy background,
 * radiant purple & violet spotlight ambient glow, and subtle cyber dot grid.
 */
export default function AnimatedBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none bg-[#0B0B0F]"
    >
      {/* Primary Deep Dark Base */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0B0B0F] via-[#090812] to-[#06060A]" />

      {/* Top Center Radiant Ambient Spotlight (Signature Reference 1 & 2 Match) */}
      <div
        className="absolute -top-32 left-1/2 -translate-x-1/2 w-[900px] sm:w-[1200px] h-[500px] sm:h-[650px] opacity-80 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 50% 20%, rgba(147, 51, 234, 0.32), rgba(99, 102, 241, 0.18) 55%, transparent 100%)'
        }}
      />

      {/* Floating Ambient Glow Orb 1 - Top Right (Rich Purple / Violet) */}
      <div
        className="orb-glow absolute -top-16 -right-20 w-96 sm:w-[540px] h-96 sm:h-[540px] rounded-full bg-gradient-to-br from-purple-600/20 via-violet-600/15 to-transparent animate-float-slow"
        style={{ animationDuration: '16s' }}
      />

      {/* Floating Ambient Glow Orb 2 - Middle Left (Fuchsia / Indigo Neon Hue) */}
      <div
        className="orb-glow absolute top-1/3 -left-36 w-80 sm:w-[500px] h-80 sm:h-[500px] rounded-full bg-gradient-to-tr from-fuchsia-600/15 via-indigo-600/15 to-transparent animate-float-reverse"
        style={{ animationDuration: '20s' }}
      />

      {/* Floating Ambient Glow Orb 3 - Lower Center (Soft Violet Sub-Glow) */}
      <div
        className="orb-glow absolute bottom-1/4 left-1/3 w-96 sm:w-[600px] h-80 sm:h-[400px] rounded-full bg-gradient-to-t from-purple-800/15 via-violet-900/10 to-transparent animate-pulse-glow"
        style={{ animationDuration: '14s' }}
      />

      {/* Subtle SaaS Dot Grid Overlay with Soft Purple Light Response */}
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(168, 85, 247, 0.6) 1px, transparent 0)',
          backgroundSize: '28px 28px'
        }}
      />
    </div>
  );
}

