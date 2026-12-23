'use client';

export function MobileBackdrop() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#091321]" aria-hidden="true">
      <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[560px] h-[560px] rounded-full bg-[#16C784]/15 blur-[130px]" />
      <div className="absolute bottom-0 right-0 w-[420px] h-[420px] rounded-full bg-[#54F5B0]/10 blur-[120px]" />
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(22,199,132,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(22,199,132,0.22) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#091321]/40 via-transparent to-[#091321]" />
    </div>
  );
}
