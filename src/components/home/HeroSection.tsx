import { ArrowRight, Zap } from "lucide-react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { Link } from "react-router-dom";
import { useRef, useCallback, useEffect, useState } from "react";
import { useIsMobile } from "@/hooks/use-mobile";

const HeroSection = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const isMobile = useIsMobile();
  const [isScrolling, setIsScrolling] = useState(false);

  // Normalized cursor position (0..1)
  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  // Springs — different "masses" for parallax depth
  const heavy = { stiffness: 30, damping: 20, mass: 3 };
  const medium = { stiffness: 50, damping: 18, mass: 2 };
  const light = { stiffness: 80, damping: 15, mass: 1.2 };
  const glow = { stiffness: 60, damping: 25, mass: 1.5 };

  const sx1 = useSpring(mouseX, heavy);
  const sy1 = useSpring(mouseY, heavy);
  const sx2 = useSpring(mouseX, medium);
  const sy2 = useSpring(mouseY, medium);
  const sx3 = useSpring(mouseX, light);
  const sy3 = useSpring(mouseY, light);
  const gx = useSpring(mouseX, glow);
  const gy = useSpring(mouseY, glow);

  // Parallax offsets (pixels) — applied as transform: translate (compositor only)
  const orb1X = useTransform(sx1, [0, 1], [-40, 40]);
  const orb1Y = useTransform(sy1, [0, 1], [-40, 40]);
  const orb2X = useTransform(sx2, [0, 1], [30, -30]); // inverted (right-anchored)
  const orb2Y = useTransform(sy2, [0, 1], [-30, 30]);
  const orb3X = useTransform(sx3, [0, 1], [-25, 25]);
  const orb3Y = useTransform(sy3, [0, 1], [25, -25]); // inverted (bottom-anchored)

  // Glow translate (centered via -50% then offset toward cursor)
  const glowTX = useTransform(gx, (v) => `calc(${v * 100}vw - 50%)`);
  const glowTY = useTransform(gy, (v) => `calc(${v * 100}vh - 50%)`);

  // rAF-throttled cursor tracking + CSS-variable driver for the warp grid
  const rafRef = useRef<number | null>(null);
  const pendingRef = useRef<{ x: number; y: number } | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const gridCoarseRef = useRef<HTMLDivElement>(null);
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (isMobile || isScrolling) return;
      const rect = sectionRef.current?.getBoundingClientRect();
      if (!rect) return;
      pendingRef.current = {
        x: (e.clientX - rect.left) / rect.width,
        y: (e.clientY - rect.top) / rect.height,
      };
      if (rafRef.current != null) return;
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        const p = pendingRef.current;
        if (!p) return;
        mouseX.set(p.x);
        mouseY.set(p.y);
        const mx = `${(p.x * 100).toFixed(2)}%`;
        const my = `${(p.y * 100).toFixed(2)}%`;
        if (gridRef.current) {
          gridRef.current.style.setProperty("--mx", mx);
          gridRef.current.style.setProperty("--my", my);
        }
        if (gridCoarseRef.current) {
          gridCoarseRef.current.style.setProperty("--mx", mx);
          gridCoarseRef.current.style.setProperty("--my", my);
        }
      });
    },
    [isMobile, isScrolling, mouseX, mouseY]
  );


  // Pause expensive mask + cursor reactivity while scrolling
  useEffect(() => {
    if (isMobile) return;
    let timeout: ReturnType<typeof setTimeout> | null = null;
    const onScroll = () => {
      setIsScrolling(true);
      if (timeout) clearTimeout(timeout);
      timeout = setTimeout(() => setIsScrolling(false), 150);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (timeout) clearTimeout(timeout);
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, [isMobile]);

  return (
    <section
      ref={sectionRef}
      onMouseMove={handleMouseMove}
      className="relative min-h-[95vh] flex items-center justify-center overflow-hidden pt-20"
    >
      {/* Static gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[hsl(222,47%,11%)] via-[hsl(221,83%,15%)] to-[hsl(270,50%,20%)]" />

      {/* Cursor-warped grid layers — brighten near cursor, coarser lines pull in at distance */}
      {!isMobile && (
        <>
          <div
            ref={gridCoarseRef}
            aria-hidden
            className="hero-warp-grid hero-warp-grid--coarse"
            style={{ ["--mx" as never]: "50%", ["--my" as never]: "50%" }}
          />
          <div
            ref={gridRef}
            aria-hidden
            className="hero-warp-grid"
            style={{ ["--mx" as never]: "50%", ["--my" as never]: "50%" }}
          />
        </>
      )}
      {isMobile && (
        <div className="absolute inset-0 bg-grid-pattern opacity-[0.04] pointer-events-none" />
      )}


      {/* Gravitational glow — compositor-only transforms */}
      {!isMobile && (
        <motion.div
          aria-hidden
          className="absolute top-0 left-0 w-[400px] h-[400px] rounded-full pointer-events-none will-change-transform"
          style={{
            x: glowTX,
            y: glowTY,
            background:
              "radial-gradient(circle, hsl(221 83% 53% / 0.12) 0%, hsl(270 70% 60% / 0.06) 40%, transparent 70%)",
            filter: "blur(40px)",
          }}
        />
      )}

      {/* Floating orbs — pure transforms, no layout-property animation */}
      <motion.div
        aria-hidden
        className="absolute -top-32 -left-32 w-[500px] h-[500px] rounded-full blur-[100px] bg-[hsl(221,83%,53%)] opacity-20 pointer-events-none will-change-transform"
        style={!isMobile ? { x: orb1X, y: orb1Y } : undefined}
        animate={
          isMobile
            ? { x: [0, 40, 0], y: [0, 60, 0] }
            : undefined
        }
        transition={
          isMobile
            ? { duration: 15, repeat: Infinity, ease: "easeInOut" }
            : undefined
        }
      />

      <motion.div
        aria-hidden
        className="absolute top-1/3 -right-32 w-[400px] h-[400px] rounded-full blur-[90px] bg-[hsl(270,70%,60%)] opacity-[0.15] pointer-events-none will-change-transform"
        style={!isMobile ? { x: orb2X, y: orb2Y } : undefined}
        animate={
          isMobile
            ? { x: [0, -50, 0], y: [0, 30, 0] }
            : undefined
        }
        transition={
          isMobile
            ? { duration: 12, repeat: Infinity, ease: "easeInOut" }
            : undefined
        }
      />

      <motion.div
        aria-hidden
        className="absolute bottom-20 left-1/3 w-[300px] h-[300px] rounded-full blur-[80px] bg-[hsl(200,80%,50%)] opacity-10 pointer-events-none will-change-transform"
        style={!isMobile ? { x: orb3X, y: orb3Y } : undefined}
        animate={
          isMobile
            ? { x: [0, 30, 0], y: [0, -40, 0] }
            : undefined
        }
        transition={
          isMobile
            ? { duration: 10, repeat: Infinity, ease: "easeInOut" }
            : undefined
        }
      />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          className="text-center max-w-4xl mx-auto"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white/90 text-sm font-medium mb-8"
          >
            <Zap className="w-4 h-4 text-yellow-400" />
            Pioneering AI × Economics Research
          </motion.div>

          <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold mb-6 leading-[0.95] tracking-tight font-heading">
            <span className="text-white">Where </span>
            <span className="bg-gradient-to-r from-[hsl(200,80%,60%)] via-[hsl(221,83%,65%)] to-[hsl(270,70%,65%)] bg-clip-text text-transparent">
              AI Meets
            </span>
            <br />
            <span className="text-white">Economic Science</span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.4 }}
            className="text-lg sm:text-xl md:text-2xl text-white/70 mb-10 leading-relaxed max-w-2xl mx-auto font-light"
          >
            Building the next generation of behavioral and experimental research
            through Large Language Models
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <Link
              to="/research"
              className="group inline-flex items-center justify-center px-8 py-4 text-base font-semibold rounded-xl text-white bg-gradient-to-r from-[hsl(221,83%,53%)] to-[hsl(270,70%,60%)] hover:shadow-[0_0_40px_hsl(221,83%,53%,0.4)] transition-all duration-300 transform hover:scale-105"
            >
              Explore Our Research
              <ArrowRight className="ml-2 h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
            <Link
              to="/workshops"
              className="inline-flex items-center justify-center px-8 py-4 text-base font-semibold rounded-xl text-white border border-white/20 bg-white/5 backdrop-blur-sm hover:bg-white/15 transition-all duration-300 transform hover:scale-105"
            >
              Watch Workshops
            </Link>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;
