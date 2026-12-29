import React, { useEffect, useState, useRef } from 'react';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
  useScroll
} from 'motion/react';
import { ArrowUp } from 'lucide-react';

interface ClickRipple {
  id: number;
  x: number;
  y: number;
}

/**
 * Interactive cursor spotlight glow + neo-brutalist expanding ring on every click.
 */
export const CursorAndClickFX: React.FC = () => {
  const mouseX = useMotionValue(-300);
  const mouseY = useMotionValue(-300);
  const springX = useSpring(mouseX, { stiffness: 180, damping: 24 });
  const springY = useSpring(mouseY, { stiffness: 180, damping: 24 });
  const [ripples, setRipples] = useState<ClickRipple[]>([]);

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      mouseX.set(e.clientX - 180);
      mouseY.set(e.clientY - 180);
    };

    const handleClick = (e: MouseEvent) => {
      const id = Date.now() + Math.random();
      setRipples((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY }]);
      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 650);
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    window.addEventListener('click', handleClick, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('click', handleClick);
    };
  }, [mouseX, mouseY]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {/* Smooth spring spotlight glow following mouse */}
      <motion.div
        style={{ x: springX, y: springY }}
        className="hidden md:block absolute w-[360px] h-[360px] rounded-full bg-[radial-gradient(circle,rgba(232,169,58,0.16)_0%,rgba(232,169,58,0)_68%)]"
      />

      {/* Click ripple rings */}
      <AnimatePresence>
        {ripples.map((r) => (
          <motion.span
            key={r.id}
            initial={{ scale: 0.2, opacity: 0.75 }}
            animate={{ scale: 2.8, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            style={{ left: r.x - 18, top: r.y - 18 }}
            className="absolute w-9 h-9 rounded-full border-2 border-[#E8A93A]"
          />
        ))}
      </AnimatePresence>
    </div>
  );
};

/**
 * Scroll-linked parallax geometric neo-brutalist background shapes.
 */
export const ParallaxBackgroundShapes: React.FC = () => {
  const { scrollY } = useScroll();
  const ySlow = useTransform(scrollY, [0, 1000], [0, -120]);
  const yFast = useTransform(scrollY, [0, 1000], [0, -240]);
  const rotateCW = useTransform(scrollY, [0, 1000], [0, 95]);
  const rotateCCW = useTransform(scrollY, [0, 1000], [0, -110]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
      <motion.div
        style={{ y: ySlow, rotate: rotateCW }}
        className="absolute top-[28%] left-[2%] w-16 h-16 border-2 border-[#1E2B22]/15 rounded-xl"
      />
      <motion.div
        style={{ y: yFast, rotate: rotateCCW }}
        className="absolute top-[52%] right-[2%] w-28 h-28 border-2 border-dashed border-[#E8A93A]/35 rounded-full"
      />
      <motion.div
        style={{ y: yFast, rotate: rotateCW }}
        className="absolute bottom-[16%] left-[10%] w-12 h-12 bg-[#5C8A56]/12 rounded-lg"
      />
      <motion.div
        style={{ y: ySlow }}
        animate={{ scale: [1, 1.35, 1], opacity: [0.22, 0.45, 0.22] }}
        transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-[40%] right-[14%] w-5 h-5 rounded-full bg-[#E8A93A]/40"
      />
      <motion.div
        style={{ y: ySlow, rotate: rotateCCW }}
        className="absolute top-[74%] left-[4%] w-9 h-9 border-2 border-[#B5484D]/20 rotate-45"
      />
    </div>
  );
};

interface InteractiveTiltCardProps {
  children: React.ReactNode;
  className?: string;
  intensity?: number;
}

/**
 * Subtle mouse-reactive 3D tilt wrapper for tactile interactive cards.
 */
export const InteractiveTiltCard: React.FC<InteractiveTiltCardProps> = ({
  children,
  className = '',
  intensity = 3.5
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const smoothRX = useSpring(rotateX, { stiffness: 260, damping: 24 });
  const smoothRY = useSpring(rotateY, { stiffness: 260, damping: 24 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    rotateY.set(px * intensity * 2);
    rotateX.set(-py * intensity * 2);
  };

  const handleMouseLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        rotateX: smoothRX,
        rotateY: smoothRY,
        transformPerspective: 900
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/**
 * Animated floating scroll-to-top button appearing after scrolling down.
 */
export const FloatingScrollTop: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 260);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          key="scroll-top-btn"
          type="button"
          initial={{ opacity: 0, scale: 0.4, y: 24, rotate: -20 }}
          animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
          exit={{ opacity: 0, scale: 0.4, y: 24 }}
          whileHover={{ y: -4, scale: 1.12 }}
          whileTap={{ scale: 0.88 }}
          transition={{ type: 'spring', stiffness: 420, damping: 20 }}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll to top"
          className="fixed bottom-5 right-5 z-40 w-11 h-11 rounded-xl bg-[#1E2B22] hover:bg-[#2B3A2E] text-[#E8A93A] border-2 border-[#E8A93A] shadow-[3px_3px_0px_0px_rgba(30,43,34,1)] flex items-center justify-center cursor-pointer"
        >
          <motion.span
            animate={{ y: [0, -2, 0] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            className="inline-flex"
          >
            <ArrowUp className="w-5 h-5" />
          </motion.span>
        </motion.button>
      )}
    </AnimatePresence>
  );
};
