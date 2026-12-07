import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { STATS } from "../data";

gsap.registerPlugin(ScrollTrigger);

export default function Stats() {
  const section = useRef(null);
  const panel = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const items = gsap.utils.toArray(".stat-item");
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section.current,
          start: "top 75%",
          toggleActions: "play none none reverse",
        },
      });
      tl.fromTo(panel.current, { y: 48, opacity: 0, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 0.9, ease: "power3.out" });

      items.forEach((item, i) => {
        const num = item.querySelector(".stat-num");
        const fig = item.querySelector(".stat-fig");
        const bar = item.querySelector(".stat-bar");
        const label = item.querySelector(".stat-label");
        if (!num || !fig || !bar || !label) return;
        const value = Number(item.dataset.value);
        const counter = { v: 0 };
        const at = 0.3 + i * 0.18;
        num.textContent = "0";
        tl.fromTo(fig, { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: "power3.out" }, at)
          .fromTo(
            counter,
            { v: 0 },
            {
              v: value,
              duration: 2.2,
              ease: "power3.out",
              onUpdate: () => {
                num.textContent = String(Math.round(counter.v));
              },
            },
            at
          )
          .fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: 2.2, ease: "power3.out" }, at)
          .fromTo(label, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: "power3.out" }, at + 0.25);
      });
    }, section);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const el = panel.current;
    if (!el || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target = { x: 0, y: 0, o: 0 };
    const cur = { x: 0, y: 0, o: 0 };
    let raf = 0;
    let last = performance.now();
    let running = false;
    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const k = 1 - Math.exp(-(reduced ? 40 : 9) * dt);
      const ko = 1 - Math.exp(-(reduced ? 40 : 5.5) * dt);
      cur.x += (target.x - cur.x) * k;
      cur.y += (target.y - cur.y) * k;
      cur.o += (target.o - cur.o) * ko;
      el.style.setProperty("--mx", `${cur.x.toFixed(1)}px`);
      el.style.setProperty("--my", `${cur.y.toFixed(1)}px`);
      el.style.setProperty("--lo", cur.o.toFixed(3));
      if (target.o === 0 && cur.o < 0.003) {
        el.style.setProperty("--lo", "0");
        running = false;
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const onMove = (e) => {
      if (e.pointerType === "touch") return;
      const rect = el.getBoundingClientRect();
      target.x = e.clientX - rect.left;
      target.y = e.clientY - rect.top;
      if (target.o === 0) {
        cur.x = target.x;
        cur.y = target.y;
      }
      target.o = 1;
      start();
    };
    const onLeave = () => {
      target.o = 0;
      start();
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section
      id="stats"
      ref={section}
      aria-labelledby="stats-heading"
      className="relative w-full text-gray-100 py-20 md:py-28 px-4 md:px-10 lg:px-16 overflow-hidden border-t border-white/5"
    >
      <h2 id="stats-heading" className="sr-only">
        Client results
      </h2>
      <div
        ref={panel}
        className="stat-panel glass glass-panel-card relative z-10 max-w-7xl mx-auto rounded-3xl overflow-hidden"
      >
        <div className="stat-light" aria-hidden="true" />
        <div className="stat-rim" aria-hidden="true" />
        <dl className="relative z-10 m-0 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/20">
          {STATS.map((stat) => (
            <div key={stat.label} data-value={stat.value} className="stat-item px-6 py-12 md:px-8 md:py-20 lg:px-10">
              <div className="stat-cq flex flex-col-reverse gap-6">
                <dt className="stat-label text-sm md:text-base font-semibold uppercase tracking-[0.16em] leading-snug text-gray-300">
                  {stat.label}
                </dt>
                <dd className="m-0">
                  <span className="sr-only">
                    {stat.value}
                    {stat.suffix}
                  </span>
                  <div aria-hidden="true" className="stat-fig font-black uppercase text-white">
                    <span className="relative inline-block">
                      <span className="invisible">{stat.value}</span>
                      <span className="stat-num absolute right-0 top-0">0</span>
                    </span>
                    <span className="stat-suffix">{stat.suffix}</span>
                  </div>
                  <div className="stat-bar mt-6 w-12 h-1 bg-[#a31515] rounded-full origin-left" />
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
