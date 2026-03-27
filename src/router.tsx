import { lazy, Suspense, useEffect, useRef } from "react";
import {
  createBrowserRouter,
  Navigate,
  type RouteObject,
} from "react-router-dom";
import AtlasLayout from "./layouts/AtlasLayout";

// ---------------------------------------------------------------------------
// Lazy-loaded views
// ---------------------------------------------------------------------------

const MapView = lazy(() => import("./views/MapView"));
const GraphView = lazy(() => import("./views/GraphView"));
const TimelineView = lazy(() => import("./views/TimelineView"));
const BattlesView = lazy(() => import("./views/BattlesView"));
const DeathsView = lazy(() => import("./views/DeathsView"));
const FamilyTreeView = lazy(() => import("./views/FamilyTreeView"));

// ---------------------------------------------------------------------------
// Fallback
// ---------------------------------------------------------------------------

function ViewLoading() {
  return (
    <div className="flex items-center justify-center h-full">
      <p className="text-[var(--text-secondary)] animate-pulse">
        Loading view...
      </p>
    </div>
  );
}

function ErrorFallback() {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-4 p-8">
      <h2 className="text-[var(--text-gold)] font-[Cinzel] text-2xl">Something went wrong</h2>
      <p className="text-[var(--text-secondary)]">An error occurred while loading this view.</p>
      <button
        className="btn-primary"
        onClick={() => window.location.reload()}
      >
        Reload
      </button>
    </div>
  );
}

function ViewTransition({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Start in the "enter" state, then transition to "enter-active"
    el.classList.add("view-enter");
    // Force reflow so the browser registers the initial state
    void el.offsetHeight;
    el.classList.add("view-enter-active");
    el.classList.remove("view-enter");

    const handleEnd = () => {
      el.classList.remove("view-enter-active");
    };
    el.addEventListener("transitionend", handleEnd, { once: true });
    return () => el.removeEventListener("transitionend", handleEnd);
  }, []);

  return (
    <div ref={ref} className="h-full">
      {children}
    </div>
  );
}

function withSuspense(element: React.ReactNode) {
  return (
    <Suspense fallback={<ViewLoading />}>
      <ViewTransition>{element}</ViewTransition>
    </Suspense>
  );
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

const routes: RouteObject[] = [
  {
    element: <AtlasLayout />,
    errorElement: <ErrorFallback />,
    children: [
      { index: true, element: <Navigate to="/map" replace /> },
      { path: "map", element: withSuspense(<MapView />) },
      { path: "graph", element: withSuspense(<GraphView />) },
      { path: "graph/:mode", element: withSuspense(<GraphView />) },
      { path: "timeline", element: withSuspense(<TimelineView />) },
      { path: "battles", element: withSuspense(<BattlesView />) },
      { path: "deaths", element: withSuspense(<DeathsView />) },
      { path: "family", element: withSuspense(<FamilyTreeView />) },
      { path: "*", element: <Navigate to="/map" replace /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
