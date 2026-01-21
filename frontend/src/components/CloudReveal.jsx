import { useEffect, useRef } from "react";
import "./CloudReveal.css";

export default function CloudReveal({ onFinish }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;

    if (!video) return;

    // Force play (some browsers need this)
    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        console.warn("Autoplay blocked, retrying...");
      });
    }

    video.onended = () => {
      onFinish();
    };
  }, [onFinish]);

  return (
    <div className="cloud-reveal">
      <video
        ref={videoRef}
        src="/cloud-reveal.mp4"   // 🔴 CHECK THIS PATH
        autoPlay
        muted
        playsInline
        preload="auto"
      />
    </div>
  );
}