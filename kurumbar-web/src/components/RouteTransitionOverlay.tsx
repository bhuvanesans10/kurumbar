"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";

export default function RouteTransitionOverlay() {
  const pathname = usePathname();
  const isFirstRender = useRef(true);
  const [transitioning, setTransitioning] = useState(false);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    setTransitioning(true);
    const timer = window.setTimeout(() => {
      setTransitioning(false);
    }, 360);

    return () => window.clearTimeout(timer);
  }, [pathname]);

  if (!transitioning) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[70] pointer-events-none flex items-center justify-center bg-[#FAFAF5]/70 backdrop-blur-xs transition-opacity duration-200"
    >
      {/* Top progress bar */}
      <div className="fixed top-0 left-0 right-0 h-1 bg-[#DCFCE7] overflow-hidden">
        <div className="h-full bg-gradient-to-r from-[#14532D] via-[#15803D] to-[#FACC15] animate-[routeBar_0.36s_ease-out_forwards]" />
      </div>

      {/* Centered Kurumbar Logo Badge */}
      <div className="flex flex-col items-center gap-2 bg-white/95 px-6 py-4 rounded-3xl shadow-2xl border-2 border-[#15803D]/25 animate-[logoPop_0.36s_ease-out]">
        <div className="w-14 h-14 rounded-2xl bg-[#14532D] p-2 border-2 border-[#FACC15] shadow-md flex items-center justify-center">
          <Image
            src="/brand/logo.png"
            alt="Kurumbar Logo"
            width={44}
            height={44}
            className="object-contain"
          />
        </div>
        <span className="text-xs font-black tracking-wider text-[#14532D] uppercase">
          KURUMBAR • குறும்பர்
        </span>
      </div>
    </div>
  );
}
