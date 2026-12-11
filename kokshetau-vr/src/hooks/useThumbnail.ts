import { useEffect, useState } from "react";
import type { LocationId } from "../data/locations";
import { getThumbnail } from "../lib/media";

/** URL of a location's menu picture (photo if present, demo illustration otherwise). */
export function useThumbnail(id: LocationId): { url: string | null; isPhoto: boolean } {
  const [v, setV] = useState<{ url: string | null; isPhoto: boolean }>({ url: null, isPhoto: false });
  useEffect(() => {
    let alive = true;
    void getThumbnail(id).then((t) => alive && setV({ url: t.url, isPhoto: t.isPhoto }));
    return () => {
      alive = false;
    };
  }, [id]);
  return v;
}
