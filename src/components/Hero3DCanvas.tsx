"use client";

import React, { useEffect, useRef, useState } from "react";

export function Hero3DCanvas() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.playbackRate = 1.2;
    vid.play().catch(() => {
      // iOS Low Power Mode or strict autoplay keeps clean obsidian backdrop
    });
  }, []);

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#000000]"
      aria-hidden="true"
    >
      {/* Ambient fallback glow so hero stays atmospheric even in iOS Low Power Mode */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_72%_48%,rgba(22,199,132,0.18)_0%,rgba(220,242,99,0.06)_36%,transparent_70%)]" />

      {!videoFailed ? (
        <video
          ref={videoRef}
          src="https://www.mytaskengine.com/hero-intro.mp4"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          onError={() => setVideoFailed(true)}
          className="relative z-[1] h-full w-full object-cover object-center opacity-95 mix-blend-lighten md:translate-x-[22%] md:scale-[1.04] lg:translate-x-[24%]"
        />
      ) : null}
    </div>
  );
}
