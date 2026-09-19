import { useState } from "react";
import { homeFrameClass, homeMediaFit } from "@/lib/home-media";

type HomeFrameProps = {
  src?: string;
  fallback?: string;
  alt?: string;
  width?: number;
  height?: number;
  className?: string;
  loading?: "lazy" | "eager";
  fetchPriority?: "high" | "low" | "auto";
};

export function HomeFrame({
  src,
  fallback,
  alt = "",
  width = 640,
  height = 400,
  className = "",
  loading = "lazy",
  fetchPriority,
}: HomeFrameProps) {
  const [mode, setMode] = useState<"src" | "fallback" | "empty">(src ? "src" : fallback ? "fallback" : "empty");
  const shown = mode === "fallback" ? fallback : mode === "src" ? src : undefined;
  const well = `${homeFrameClass(shown)} ${className}`.trim();

  return (
    <span className={well} data-fit={homeMediaFit(shown)}>
      {shown ? (
        <img
          src={shown}
          alt={alt}
          width={width}
          height={height}
          loading={loading}
          decoding="async"
          fetchPriority={fetchPriority}
          onError={() => {
            if (mode === "src" && fallback && fallback !== src) setMode("fallback");
            else setMode("empty");
          }}
        />
      ) : null}
    </span>
  );
}
