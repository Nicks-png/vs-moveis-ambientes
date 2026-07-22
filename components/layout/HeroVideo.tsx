"use client";

import { useEffect, useRef, useState } from "react";

const CROSSFADE_MS = 1000;

// Loop de vídeo curto sempre dá um "salto" perceptível no corte fim→início.
// Truque pra disfarçar: 2 instâncias do mesmo vídeo, uma sempre um passo à
// frente da outra — quando a ativa chega no último segundo, a parada entra
// do zero por baixo e cruza-se a opacidade entre as duas, então o corte
// nunca aparece sozinho, sempre escondido dentro de um fade.
export function HeroVideo({ src, poster }: { src: string; poster: string }) {
  const aRef = useRef<HTMLVideoElement>(null);
  const bRef = useRef<HTMLVideoElement>(null);
  const activeIsA = useRef(true);
  const switching = useRef(false);
  const [showA, setShowA] = useState(true);

  useEffect(() => {
    const a = aRef.current;
    const b = bRef.current;
    if (!a || !b) return;

    b.currentTime = 0;

    const onTimeUpdate = (ev: Event) => {
      const el = ev.currentTarget as HTMLVideoElement;
      const isA = el === a;
      if (isA !== activeIsA.current || switching.current || !el.duration) return;

      if (el.duration - el.currentTime <= CROSSFADE_MS / 1000) {
        switching.current = true;
        const standby = isA ? b : a;
        standby.currentTime = 0;
        standby.play().catch(() => {});
        activeIsA.current = !isA;
        setShowA(activeIsA.current);

        window.setTimeout(() => {
          el.pause();
          el.currentTime = 0;
          switching.current = false;
        }, CROSSFADE_MS);
      }
    };

    a.addEventListener("timeupdate", onTimeUpdate);
    b.addEventListener("timeupdate", onTimeUpdate);
    return () => {
      a.removeEventListener("timeupdate", onTimeUpdate);
      b.removeEventListener("timeupdate", onTimeUpdate);
    };
  }, []);

  return (
    <div className="absolute inset-0">
      <video
        ref={aRef}
        autoPlay
        muted
        playsInline
        poster={poster}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
          showA ? "opacity-100" : "opacity-0"
        }`}
      >
        <source src={src} type="video/mp4" />
      </video>
      <video
        ref={bRef}
        muted
        playsInline
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
          showA ? "opacity-0" : "opacity-100"
        }`}
      >
        <source src={src} type="video/mp4" />
      </video>
    </div>
  );
}
