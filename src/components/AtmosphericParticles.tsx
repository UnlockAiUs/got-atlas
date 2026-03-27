import { useMemo } from "react";

// ---------------------------------------------------------------------------
// Atmospheric particle effect — "dust motes in candlelight"
// Pure CSS animations, no library dependency.
// ---------------------------------------------------------------------------

const PARTICLE_COUNT = 40;

interface Particle {
  id: number;
  left: string;
  top: string;
  size: number;
  opacity: number;
  duration: string;
  delay: string;
}

function generateParticles(): Particle[] {
  return Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
    id: i,
    left: `${Math.random() * 100}%`,
    top: `${Math.random() * 100}%`,
    size: 1 + Math.random() * 2, // 1-3px
    opacity: 0.1 + Math.random() * 0.2, // 0.1-0.3
    duration: `${20 + Math.random() * 20}s`, // 20-40s
    delay: `${-Math.random() * 30}s`, // stagger start
  }));
}

export default function AtmosphericParticles() {
  const particles = useMemo(() => generateParticles(), []);

  return (
    <div
      className="fixed inset-0 overflow-hidden pointer-events-none"
      style={{ zIndex: 0 }}
      aria-hidden="true"
    >
      {particles.map((p) => (
        <span
          key={p.id}
          className="atmospheric-particle"
          style={{
            position: "absolute",
            left: p.left,
            top: p.top,
            width: `${p.size}px`,
            height: `${p.size}px`,
            opacity: p.opacity,
            borderRadius: "50%",
            backgroundColor: "var(--gold-dim)",
            animationName: "particle-float",
            animationDuration: p.duration,
            animationDelay: p.delay,
            animationTimingFunction: "ease-in-out",
            animationIterationCount: "infinite",
          }}
        />
      ))}
    </div>
  );
}
