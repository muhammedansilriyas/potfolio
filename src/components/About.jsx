import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { FOCUS, TECH } from "../data";

gsap.registerPlugin(ScrollTrigger);

function HangingPortrait() {
  const rig = useRef(null);
  const swing = useRef(null);
  const shadow = useRef(null);

  useEffect(() => {
    const swingEl = swing.current;
    const rigEl = rig.current;
    if (!swingEl || !rigEl) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    if (reduced) return;

    let angle = 0;
    let vel = 0;
    let target = 0;
    let tilt = 0;
    let dragging = false;
    let pointerId = -1;
    let lastX = 0;
    let lastTime = performance.now();
    let lastPointerX = 0;
    let lastPointerTime = performance.now();
    let intersecting = true;
    let raf = 0;
    let clock = performance.now();

    const pivot = () => {
      const r = rigEl.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + 8 };
    };

    const clamp = (v, m) => Math.max(-m, Math.min(m, v));

    const onMove = (e) => {
      const now = performance.now();
      const dt = Math.max((now - lastTime) / 1000, 0.008);
      const vx = (e.clientX - lastX) / dt;
      lastX = e.clientX;
      lastTime = now;
      if (dragging && e.pointerId === pointerId) {
        const p = pivot();
        target = clamp(Math.atan2(-(e.clientX - p.x), Math.max(e.clientY - p.y, 60)), 0.38);
        return;
      }
      if (coarse || !intersecting) return;
      const r = rigEl.getBoundingClientRect();
      const distance =
        Math.abs(e.clientX - (r.left + r.width / 2)) +
        Math.max(0, Math.abs(e.clientY - (r.top + r.height / 2)) - r.height / 2);
      const falloff = Math.max(0, 1 - distance / 900);
      vel += clamp(-vx * 9e-4 * falloff, 0.25);
    };

    const onDown = (e) => {
      dragging = true;
      pointerId = e.pointerId;
      swingEl.setPointerCapture?.(e.pointerId);
      swingEl.style.cursor = "grabbing";
      lastX = e.clientX;
      lastTime = performance.now();
    };
    const onUp = (e) => {
      if (e.pointerId !== pointerId) return;
      dragging = false;
      pointerId = -1;
      swingEl.style.cursor = "";
    };

    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min((now - clock) / 1000, 0.05);
      if (dt <= 0) return;
      clock = now;
      if (!intersecting && !dragging) return;
      const stiffness = dragging ? 70 : 26;
      target *= dragging ? 1 : 1 - 1 * dt;
      vel += -stiffness * (angle - target) * dt;
      vel *= Math.exp(-3.2 * dt);
      angle += vel * dt;
      tilt += (vel * 0.6 - tilt) * (1 - Math.exp(-6 * dt));
      if (Math.abs(angle) > 0.38) {
        angle = Math.sign(angle) * 0.38;
        vel *= -0.3;
      }
      const deg = (angle * 180) / Math.PI;
      swingEl.style.transform = `rotateZ(${deg}deg) rotateY(${clamp(tilt, 0.4) * 30}deg)`;
      if (shadow.current) {
        shadow.current.style.transform = `translateX(${-tilt * 2.2}px) rotateZ(${tilt * 0.8}deg)`;
      }
    };

    const io = new IntersectionObserver(([entry]) => {
      intersecting = entry.isIntersecting;
    });
    io.observe(rigEl);

    window.addEventListener("pointermove", onMove, { passive: true });
    swingEl.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      swingEl.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, []);

  return (
    <div ref={rig} className="hang-rig" data-no-ripple>
      <span className="hang-nail" aria-hidden="true" />
      <div ref={shadow} className="hang-shadow" aria-hidden="true" />
      <div ref={swing} className="hang-swing">
        <svg className="hang-strings" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <line x1="50" y1="0" x2="12" y2="100" />
          <line x1="50" y1="0" x2="88" y2="100" />
        </svg>
        <div className="hang-frame glow-frame">
          <span className="hang-ring hang-ring-l" aria-hidden="true" />
          <span className="hang-ring hang-ring-r" aria-hidden="true" />
          <div className="relative aspect-[4/5] rounded-xl overflow-hidden bg-black/40 ring-1 ring-white/15">
            <img
              src="/media/profile.webp"
              alt="Portrait of Aswin in a navy suit"
              draggable={false}
              className="w-full h-full object-cover object-top transition-all duration-700 select-none"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
            <div className="hang-glare" aria-hidden="true" />
            <div className="absolute bottom-3 left-3 right-3 text-center">
              <span className="text-white text-base md:text-xl font-black uppercase tracking-wider block">
                Aswin
              </span>
              <span className="text-red-400 text-xs md:text-sm uppercase font-bold tracking-widest">
                Independent Developer
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function About() {
  const section = useRef(null);
  const heading = useRef(null);
  const card = useRef(null);
  const photo = useRef(null);
  const pills = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap
        .timeline({
          scrollTrigger: {
            trigger: section.current,
            start: "top 80%",
            toggleActions: "play none none reverse",
          },
        })
        .fromTo(heading.current, { x: -40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, ease: "power3.out" })
        .fromTo(card.current, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "power3.out" }, "-=0.5")
        .fromTo(photo.current, { scale: 0.85, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.8, ease: "back.out(1.2)" }, "-=0.6")
        .fromTo(
          pills.current?.children || [],
          { scale: 0.7, opacity: 0, y: 15 },
          { scale: 1, opacity: 1, y: 0, duration: 0.4, stagger: 0.04, ease: "back.out(1.5)" },
          "-=0.6"
        );
    }, section);
    return () => ctx.revert();
  }, []);

  return (
    <section id="about" ref={section} className="relative w-full text-gray-100 py-24 overflow-hidden border-t border-white/5">
      <div className="max-w-7xl mx-auto px-5 md:px-12 relative z-10 w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-7 flex flex-col gap-8">
          <div ref={heading} className="flex flex-col gap-2">
            <span className="text-[#a31515] font-bold uppercase text-sm md:text-base tracking-[0.2em]">
              Engineer &middot; Developer &middot; Builder
            </span>
            <h2 className="text-5xl sm:text-6xl md:text-8xl font-black tracking-tight uppercase text-white">ABOUT ME.</h2>
            <div className="w-24 h-1.5 bg-[#a31515] rounded-full mt-2" />
          </div>

          <div className="relative">
            <div className="red-halo" aria-hidden="true" />
            <div ref={card} className="glass glass-panel-card relative rounded-3xl p-5 md:p-12 flex flex-col gap-5 md:gap-8">
              <div className="flex flex-col gap-4 md:gap-5">
                <p className="text-gray-200 text-base md:text-2xl leading-relaxed font-medium">
                  I&apos;m a Computer Science Engineering student and independent developer who builds full-stack
                  and AI-powered software.
                </p>
                <p className="text-gray-400 text-base md:text-xl leading-relaxed">
                  I turn ideas into working products, from clean backends and databases to interactive front ends.
                </p>
              </div>

              <div>
                <h3 className="text-xs md:text-base font-bold uppercase tracking-wider text-gray-500 mb-3 md:mb-4">
                  Technologies
                </h3>
                <div className="flex flex-wrap gap-2 md:gap-3">
                  {TECH.map((tech) => (
                    <span
                      key={tech}
                      className="tech-pill glass-chip px-3.5 py-1.5 text-xs md:px-5 md:py-2.5 md:text-lg font-bold text-gray-200 rounded-full cursor-default"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs md:text-base font-bold uppercase tracking-wider text-gray-500 mb-3 md:mb-4">
                  Areas of Focus
                </h3>
                <div ref={pills} className="flex flex-wrap gap-2 md:gap-3">
                  {FOCUS.map((focus) => (
                    <span
                      key={focus}
                      className="px-3.5 py-1.5 text-xs md:px-4 md:py-2 md:text-base font-semibold text-red-300 rounded-full ring-1 ring-red-500/30 bg-[#a31515]/10"
                    >
                      {focus}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 flex justify-center relative lg:sticky lg:top-28">
          <div ref={photo} className="flex flex-col items-center pointer-events-auto">
            <HangingPortrait />
          </div>
        </div>
      </div>
    </section>
  );
}
