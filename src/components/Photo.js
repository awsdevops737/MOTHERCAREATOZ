import { useEffect, useState } from "react";

// Shows a real photo; if the file is missing or fails to load, shows `fallback` instead.
export default function Photo({ src, alt = "", className = "", fallback = null }) {
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [src]);
  if (!src || bad) return fallback;
  return <img className={className} src={src} alt={alt} loading="lazy" onError={() => setBad(true)} />;
}
