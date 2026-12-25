import React, { useEffect, useRef } from 'react';

export const CARDIAC_VIDEO_SRC =
  '/assets/aistudio/vecteezy_heartbeat-on-screen-a-vital-sign-of-life-and-technology_75234919_dfe147c0.mp4';

interface FullFrameCardiacVideoProps {
  isPlaying: boolean;
  isMuted: boolean;
}

export const FullFrameCardiacVideo: React.FC<FullFrameCardiacVideoProps> = ({
  isPlaying,
  isMuted,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = isMuted;
  }, [isMuted]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (isPlaying) {
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Ignore autoplay restriction errors until user interacts
        });
      }
    } else {
      video.pause();
    }
  }, [isPlaying]);

  return (
    <div
      className="fixed inset-0 h-[100dvh] w-full z-0 overflow-hidden bg-slate-950 pointer-events-none select-none"
      aria-hidden="true"
    >
      <video
        ref={videoRef}
        src={CARDIAC_VIDEO_SRC}
        className="w-full h-full object-cover object-center"
        autoPlay={isPlaying}
        loop
        muted={isMuted}
        playsInline
        preload="auto"
      />
      {/* Subtle measured clinical scrim: keeps full-frame monitor vivid while ensuring crisp text contrast on mobile and desktop */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/60 via-slate-950/25 to-slate-950/60" />
    </div>
  );
};
