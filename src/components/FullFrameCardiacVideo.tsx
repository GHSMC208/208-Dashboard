import React, { useCallback, useEffect, useRef } from 'react';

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
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;

  const attemptPlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || !isPlayingRef.current) return;

    // Ensure muted state is applied synchronously before play() for reliable browser autoplay
    video.defaultMuted = isMutedRef.current;
    video.muted = isMutedRef.current;

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // If browser blocks unmuted autoplay, retry muted once; otherwise wait for user interaction
        if (!video.muted && isPlayingRef.current) {
          video.muted = true;
          video.play().catch(() => {});
        }
      });
    }
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.defaultMuted = isMuted;
    video.muted = isMuted;
  }, [isMuted]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (!isPlaying) {
      video.pause();
      return;
    }

    attemptPlay();

    // Retry playback on first user interaction if strict mobile/browser autoplay blocked initial start
    const resumeIfPaused = () => {
      const el = videoRef.current;
      if (!el || !isPlayingRef.current) return;
      if (el.paused) {
        attemptPlay();
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        resumeIfPaused();
      }
    };

    window.addEventListener('pointerdown', resumeIfPaused, { passive: true });
    window.addEventListener('keydown', resumeIfPaused);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('pointerdown', resumeIfPaused);
      window.removeEventListener('keydown', resumeIfPaused);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isPlaying, attemptPlay]);

  return (
    <div
      className="fixed inset-0 h-[100dvh] w-full z-0 overflow-hidden bg-slate-950 pointer-events-none select-none"
      aria-hidden="true"
    >
      <video
        ref={videoRef}
        src={CARDIAC_VIDEO_SRC}
        className="w-full h-full object-cover object-center"
        autoPlay
        loop
        muted={isMuted}
        playsInline
        preload="auto"
        onLoadedData={attemptPlay}
        onCanPlay={attemptPlay}
      />
      {/* Subtle measured clinical scrim: keeps full-frame monitor vivid while ensuring crisp text contrast on mobile and desktop */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/60 via-slate-950/25 to-slate-950/60" />
    </div>
  );
};
