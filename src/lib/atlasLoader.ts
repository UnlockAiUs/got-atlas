import { useEffect, useState } from "react";
import { createAtlasStore, type AtlasData, type AtlasStore } from "./atlas";

type AtlasLoadStatus = "loading" | "ready" | "error";

export interface AtlasLoadState {
  error: Error | null;
  status: AtlasLoadStatus;
  store: AtlasStore | null;
}

const atlasCache: {
  data: AtlasData | null;
  error: Error | null;
  promise: Promise<AtlasData> | null;
} = {
  data: null,
  error: null,
  promise: null,
};

let atlasStoreCache: AtlasStore | null = null;

export function getAtlasDataUrl() {
  const base = import.meta.env.BASE_URL;
  const normalizedBase = base.endsWith("/") ? base : `${base}/`;
  return `${normalizedBase}data/atlas.json`;
}

async function fetchAtlasData(signal?: AbortSignal) {
  const response = await fetch(getAtlasDataUrl(), {
    cache: "force-cache",
    signal,
  });

  if (!response.ok) {
    throw new Error(`Failed to load atlas data: ${response.status} ${response.statusText}`);
  }

  return (await response.json()) as AtlasData;
}

export function loadAtlasData(signal?: AbortSignal) {
  if (atlasCache.data) {
    return Promise.resolve(atlasCache.data);
  }

  if (!atlasCache.promise) {
    atlasCache.error = null;
    atlasCache.promise = fetchAtlasData(signal)
      .then((data) => {
        atlasCache.data = data;
        return data;
      })
      .catch((error) => {
        atlasCache.promise = null;
        atlasCache.error = error instanceof Error ? error : new Error(String(error));
        throw atlasCache.error;
      });
  }

  return atlasCache.promise;
}

export function getAtlasStore(atlas: AtlasData) {
  if (!atlasStoreCache) {
    atlasStoreCache = createAtlasStore(atlas);
  }

  return atlasStoreCache;
}

export function useAtlasStore(): AtlasLoadState {
  const [state, setState] = useState<AtlasLoadState>(() => {
    if (atlasCache.data) {
      return { error: null, status: "ready", store: getAtlasStore(atlasCache.data) };
    }

    if (atlasCache.error) {
      return { error: atlasCache.error, status: "error", store: null };
    }

    return { error: null, status: "loading", store: null };
  });

  useEffect(() => {
    let cancelled = false;

    loadAtlasData()
      .then((data) => {
        if (!cancelled) {
          setState({ error: null, status: "ready", store: getAtlasStore(data) });
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setState({
            error: error instanceof Error ? error : new Error(String(error)),
            status: "error",
            store: null,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
