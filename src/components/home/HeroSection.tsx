import { ArrowRight, Zap } from "lucide-react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { Link } from "react-router-dom";
import { useRef, useCallback } from "react";
import { useIsMobile } from "@/hooks/use-mobile";

const HeroSection = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const isMobile = useIsMobile();

  // Raw mouse position (0-1 normalized)
  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  // Spring configs for different "masses"
  const heavy = { stiffness: 30, damping: 20, mass: 3 };
  const medium = { stiffness: 50, damping: 18, mass: 2 };
  const light = { stiffness: 80, damping: 15, mass: 1.2 };
  const glow = { stiffness: 60, damping: 25, mass: 1.5 };

  // Sprung values per orb
  const springX1 = useSpring(mouseX, heavy);
  const springY1 = useSpring(mouseY, heavy);
  const springX2 = useSpring(mouseX, medium);
  const springY2 = useSpring(mouseY, medium);
  const springX3 = useSpring(mouseX, light);
  const springY3 = useSpring(mouseY, light);
  const glowX = useSpring(mouseX, glow);
  const glowY = useSpring(mouseY, glow);

  // Orb 1 (heavy, top-left) — pulled ~80px toward cursor
  const orb1X = useTransform(springX1, [0, 1], [-32 - 40, -32 + 40]);
  const orb1Y = useTransform(springY1, [0, 1], [-32 - 40, -32 + 40]);

  // Orb 2 (medium, right) — pulled ~60px
  const orb2X = useTransform(springX2, [0, 1], [0 - 30, 0 + 30]);
  const orb2Y = useTransform(springY2, [0, 1], [0 - 30, 0 + 30]);

  // Orb 3 (light, bottom) — pulled ~50px
  const orb3X = useTransform(springX3, [0, 1], [0 - 25, 0 + 25]);
  const orb3Y = useTransform(springY3, [0, 1], [0 - 25, 0 + 25]);

  // Glow position in %
  const glowLeft = useTransform(glowX, [0, 1], ["0%", "100%"]);
  const glowTop = useTransform(glowY, [0, 1], ["0%", "100%"]);

  // Grid mask position in %
  const gridMaskX = useTransform(glowX, (v) => `${v * 100}%`);
  const gridMaskY = useTransform(glowY, (v) => `${v * 100}%`);

  // Pre-compute mask image as a motion value (hooks can't be called in JSX)
  const gridMaskImage = useTransform(
    [gridMaskX, gridMaskY],
    ([x, y]) =>
      `radial-gradient(600px circle at ${x} ${y}, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.03) 50%, transparent 80%)`
  );

  // Pre-compute orb2/orb3 derived styles
  const orb2Right = useTransform(orb2X, (v) => -v);
  const orb2Top = useTransform(orb2Y, (v) => `calc(33% + ${v}px)`);
  const orb3Left = useTransform(orb3X, (v) => `calc(33% + ${v}px)`);
  const orb3Bottom = useTransform(orb3Y, (v) => `calc(80px + ${-v}px)`);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (isMobile) return;
      const rect = sectionRef.current?.getBoundingClientRect();
      if (!rect) return;
      mouseX.set((e.clientX - rect.left) / rect.width);
      mouseY.set((e.clientY - rect.top) / rect.height);
    },
    [isMobile, mouseX, mouseY]
  );

  return (
    <section
      ref={sectionRef}
      onMouseMove={handleMouseMove}
      className="relative min-h-[95vh] flex items-center justify-center overflow-hidden"
    >
      {/* Dynamic gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[hsl(222,47%,11%)] via-[hsl(221,83%,15%)] to-[hsl(270,50%,20%)]" />

      {/* Animated grid with cursor-reactive mask */}
      {!isMobile ? (
        <motion.div
          className="absolute inset-0 bg-grid-pattern"
          style={{
            WebkitMaskImage: useTransform(
              [gridMaskX, gridMaskY],
              ([x, y]) =>
                `radial-gradient(600px circle at ${x} ${y}, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.03) 50%, transparent 80%)`
            ),
            maskImage: useTransform(
              [gridMaskX, gridMaskY],
              ([x, y]) =>
                `radial-gradient(600px circle at ${x} ${y}, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.03) 50%, transparent 80%)`
            ),
          }}
        />
      ) : (
        <div className="absolute inset-0 bg-grid-pattern opacity-[0.04]" />
      )}

      {/* Gravitational lensing glow */}
      {!isMobile && (
        <motion.div
          className="absolute w-[400px] h-[400px] rounded-full pointer-events-none"
          style={{
            left: glowLeft,
            top: glowTop,
            x: "-50%",
            y: "-50%",
            background:
              "radial-gradient(circle, hsl(221 83% 53% / 0.12) 0%, hsl(270 70% 60% / 0.06) 40%, transparent 70%)",
            filter: "blur(40px)",
          }}
        />
      )}

      {/* Floating orbs — cursor-reactive on desktop, ambient on mobile */}
      <motion.div
        className="absolute w-[500px] h-[500px] rounded-full blur-[120px] bg-[hsl(221,83%,53%)] opacity-20"
        style={
          !isMobile
            ? { left: orb1X, top: orb1Y }
            : undefined
        }
        animate={
          isMobile
            ? { x: [0, 40, 0], y: [0, 60, 0], scale: [1, 1.1, 1] }
            : undefined
        }
        transition={
          isMobile
            ? { duration: 15, repeat: Infinity, ease: "easeInOut" }
            : undefined
        }
      />

      <motion.div
        className="absolute w-[400px] h-[400px] rounded-full blur-[100px] bg-[hsl(270,70%,60%)] opacity-15"
        style={
          !isMobile
            ? {
                right: useTransform(orb2X, (v) => -v),
                top: useTransform(orb2Y, (v) => `calc(33% + ${v}px)`),
              }
            : undefined
        }
        animate={
          isMobile
            ? { x: [0, -50, 0], y: [0, 30, 0], scale: [1, 1.15, 1] }
            : undefined
        }
        transition={
          isMobile
            ? { duration: 12, repeat: Infinity, ease: "easeInOut" }
            : undefined
        }
      />

      <motion.div
        className="absolute w-[300px] h-[300px] rounded-full blur-[80px] bg-[hsl(200,80%,50%)] opacity-10"
        style={
          !isMobile
            ? {
                left: useTransform(orb3X, (v) => `calc(33% + ${v}px)`),
                bottom: useTransform(orb3Y, (v) => `calc(80px + ${-v}px)`),
              }
            : undefined
        }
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
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white/90 text-sm font-medium mb-8"
          >
            <Zap className="w-4 h-4 text-yellow-400" />
            Pioneering AI × Economics Research
          </motion.div>

          <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold mb-6 leading-[0.95] tracking-tight">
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
