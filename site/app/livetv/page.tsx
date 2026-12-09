"use client";

import { useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useLanguage } from "@/components/LanguageProvider";

const API = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5013";
const LIVE_STREAM_URL =
  "https://d1msejlow1t3l4.cloudfront.net/fta/indiavoice/playlist.m3u8";

type YoutubeVideo = {
  id: string;
  title: string;
  url: string;
  videoId: string;
  thumbnail?: string;
  createdAt?: string;
};

export default function LiveTvPage() {
  const { lang } = useLanguage();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videos, setVideos] = useState<YoutubeVideo[]>([]);
  const [loadingVideos, setLoadingVideos] = useState(true);
  const [activeVideo, setActiveVideo] = useState<YoutubeVideo | null>(null);

  const heading =
    lang === "en" ? "India Voice — Live TV" : "इंडिया वॉइस — लाइव टीवी";
  const videosHeading =
    lang === "en" ? "YouTube Videos" : "यूट्यूब वीडियो";

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true, lowLatencyMode: true });
      hls.loadSource(LIVE_STREAM_URL);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {});
      });
      return () => {
        hls.destroy();
      };
    }

    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = LIVE_STREAM_URL;
      video.play().catch(() => {});
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API}/api/public/youtube-videos`, { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setVideos(Array.isArray(data.videos) ? data.videos : []);
      })
      .catch(() => {
        if (!cancelled) setVideos([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingVideos(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!activeVideo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveVideo(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeVideo]);

  return (
    <main className="min-h-screen bg-paper transition-colors dark:bg-ink">
      <Header />
      <section className="mx-auto max-w-wrap px-4 py-8 sm:px-6">
        <div className="mb-5 flex items-center gap-2.5">
          <span className="flex items-center gap-1.5 rounded-full bg-brick px-2.5 py-1 text-xs font-bold text-white">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
            </span>
            LIVE
          </span>
          <h1 className="font-serif text-xl font-semibold text-navyDeep dark:text-white sm:text-2xl">
            {heading}
          </h1>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left: Big Live TV player */}
          <div className="lg:col-span-8">
            <div className="overflow-hidden rounded-lg border border-line bg-black shadow-lg dark:border-white/10">
              <video
                ref={videoRef}
                className="aspect-video w-full"
                controls
                autoPlay
                muted
                playsInline
              />
            </div>
          </div>

          {/* Right: Small vertical list of YouTube videos (paused by default) */}
          <aside className="rounded-lg border border-line bg-white p-4 shadow-sm dark:border-white/10 dark:bg-white/5 lg:col-span-4">
            <h2 className="mb-3 border-b border-line pb-2 font-serif text-base font-bold text-navyDeep dark:border-white/10 dark:text-white">
              {videosHeading}
            </h2>

            {loadingVideos ? (
              <p className="py-6 text-center text-sm text-ink/60 dark:text-white/60">
                Loading videos...
              </p>
            ) : videos.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink/60 dark:text-white/60">
                No YouTube videos added yet.
              </p>
            ) : (
              <div className="flex max-h-[540px] flex-col gap-3 overflow-y-auto pr-1">
                {videos.map((video) => (
                  <button
                    key={video.id}
                    type="button"
                    onClick={() => setActiveVideo(video)}
                    className="group flex items-center gap-3 rounded-md border border-line bg-paper/60 p-2 text-left transition hover:border-brick hover:bg-white dark:border-white/10 dark:bg-white/5 dark:hover:border-brick dark:hover:bg-white/10"
                  >
                    <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded bg-black">
                      <img
                        src={
                          video.thumbnail ||
                          `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`
                        }
                        alt={video.title}
                        className="h-full w-full object-cover opacity-90 transition group-hover:scale-105 group-hover:opacity-100"
                      />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-navyDeep shadow">
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                          >
                            <path d="M8 5v14l11-7L8 5Z" />
                          </svg>
                        </span>
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-semibold text-navyDeep group-hover:text-brick dark:text-white">
                        {video.title || "India Voice Video"}
                      </p>
                      <span className="mt-1 block text-xs text-ink/60 dark:text-white/60">
                        {lang === "en" ? "Click to play" : "चलाने के लिए क्लिक करें"}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </aside>
        </div>
      </section>

      {activeVideo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setActiveVideo(null)}
        >
          <div
            className="w-full max-w-3xl overflow-hidden rounded-lg bg-ink shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 text-white">
              <h3 className="truncate pr-4 text-sm font-semibold sm:text-base">
                {activeVideo.title || "India Voice Video"}
              </h3>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                className="rounded px-2 py-1 text-sm text-white/80 hover:bg-white/10 hover:text-white"
                aria-label="Close video"
              >
                ✕
              </button>
            </div>
            <div className="aspect-video w-full bg-black">
              <iframe
                className="h-full w-full"
                src={`https://www.youtube.com/embed/${activeVideo.videoId}?autoplay=1&rel=0`}
                title={activeVideo.title || "YouTube Video"}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}

      <Footer />
    </main>
  );
}
