import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { createHeroScene } from "./heroScene";

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export default function Hero({ ready }) {
  const section = useRef(null);
  const copyWrap = useRef(null);
  const host = useRef(null);
  const [webgl] = useState(hasWebGL);

  useEffect(() => {
    if (!ready) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-hero-copy] > *",
        { y: 20, opacity: 0, filter: "blur(12px)" },
        { y: 0, opacity: 1, filter: "blur(0px)", duration: 0.8, ease: "power3.out", stagger: 0.055 }
      );
    }, section);
    return () => ctx.revert();
  }, [ready]);

  useEffect(() => {
    if (!ready || !webgl) return;
    const sectionEl = section.current;
    const hostEl = host.current;
    if (!sectionEl || !hostEl) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    return createHeroScene({ sectionEl, hostEl, copyEl: copyWrap.current, reduced, coarse });
  }, [ready, webgl]);

  return (
    <div id="hero" className="w-full flex flex-col overflow-hidden">
      <section
        ref={section}
        className="relative w-full h-[100svh] min-h-[640px] overflow-hidden"
        style={{ touchAction: "pan-y" }}
      >
        {!webgl && (
          <div className="hero-frame">
            <img
              src="/assets/hero-red-bg.jpg"
              alt="Aswin - Full-Stack Developer / AI Builder"
              className="absolute inset-0 w-full h-full object-cover"
              style={{ objectPosition: "69% center" }}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#050507]/80 via-[#050507]/30 to-transparent" />
          </div>
        )}

        <div ref={host} className="absolute inset-0 touch-pan-y" aria-hidden="true" />

        <div ref={copyWrap} className="hero-copy-wrap">
          <div className="pl-[6%] pr-6 max-w-[min(44rem,92%)] max-md:max-w-full max-md:pl-3 max-md:pr-3 max-md:pb-1 max-md:w-full max-md:rounded-3xl max-md:bg-gradient-to-t max-md:from-[#050507]/90 max-md:via-[#050507]/55 max-md:to-transparent max-md:pt-4">
            <div data-hero-copy className="flex flex-col gap-2 sm:gap-3.5">
              <span className="text-[#ff2a3b] font-bold uppercase text-[11px] sm:text-xs md:text-sm tracking-[0.25em]">
                CS ENGINEER &bull; INDEPENDENT DEVELOPER
              </span>
              <h1 className="text-white text-4xl sm:text-6xl md:text-7xl lg:text-8xl xl:text-9xl font-black tracking-tight leading-[0.88] uppercase drop-shadow-md">
                ASWIN
              </h1>
              <div className="flex items-center gap-2 sm:gap-3 text-white font-extrabold text-sm sm:text-base md:text-lg lg:text-xl uppercase tracking-wider mt-0.5">
                <span>FULL-STACK DEVELOPER</span>
                <span className="text-[#ff2a3b] font-bold">/</span>
                <span>AI BUILDER</span>
              </div>
              <p className="text-gray-300 text-xs sm:text-sm md:text-base lg:text-lg font-normal tracking-wide mt-1">
                Building intelligent software that solves real problems.
              </p>
              <div className="flex flex-wrap items-center gap-3 sm:gap-4 mt-3 sm:mt-6">
                <a href="#projects" className="venom-btn">
                  Explore My Work
                </a>
                <a
                  href="#contact"
                  className="glass glass-hover inline-flex items-center justify-center px-5 py-3 sm:px-7 sm:py-3.5 rounded-full text-xs sm:text-sm font-bold uppercase tracking-wider text-gray-200 hover:text-white hover:-translate-y-0.5 transition-all duration-300"
                >
                  Get In Touch
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
