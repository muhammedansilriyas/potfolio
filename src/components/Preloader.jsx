import { useEffect, useRef, useState } from "react";

const STATEMENT = "THE DEVELOPER WHO TURNS IDEAS INTO SOFTWARE";
const WORDS = STATEMENT.split(" ");
const RED = new Set(["DEVELOPER", "IDEAS", "SOFTWARE"]);
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export default function Preloader({ onComplete }) {
  const [count, setCount] = useState(0);
  const [revealing, setRevealing] = useState(false);
  const tens = useRef(null);
  const ones = useRef(null);
  const done = useRef(onComplete);
  done.current = onComplete;

  useEffect(() => {
    document.body.style.overflow = "hidden";
    let raf = 0;
    let value = 0;
    let last = performance.now();
    const started = last;
    const timers = [];

    const tick = (now) => {
      const dt = Math.min(64, now - last);
      last = now;
      // ponytail: fixed 4.8s ramp mirrors the reference's asset-loading window
      const target = Math.min(100, ((now - started) / 4800) * 100);
      value = Math.min(target, value + Math.max(0.15, (target - value) * 0.08 * (dt / 16)));
      const v = Math.floor(value);
      setCount(v);
      if (tens.current) tens.current.style.transform = `translateY(${-Math.floor(v / 10)}em)`;
      if (ones.current) ones.current.style.transform = `translateY(${-(9 - (v % 10))}em)`;
      if (value >= 99.99) {
        setCount(100);
        timers.push(
          setTimeout(() => setRevealing(true), 500),
          setTimeout(() => {
            document.body.style.overflow = "";
            done.current();
          }, 1500)
        );
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      document.body.style.overflow = "";
    };
  }, []);

  const u = count / 100;

  return (
    <div
      className={`glitch-loader ${revealing ? "is-revealing" : ""}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={count}
      aria-label={STATEMENT}
    >
      <div className="glitch-loader__veil" />
      <div className="glitch-loader__count" aria-hidden="true">
        {count >= 100 ? (
          <span className="glitch-loader__final">100</span>
        ) : (
          <>
            <span className="glitch-loader__digit">
              <span ref={tens} className="glitch-loader__digit-strip">
                {DIGITS.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
            <span className="glitch-loader__digit">
              <span ref={ones} className="glitch-loader__digit-strip">
                {[...DIGITS].reverse().map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          </>
        )}
      </div>
      <div className="glitch-loader__center">
        <p className="glitch-loader__statement" style={{ filter: `blur(${(1 - u) * 6}px)` }} aria-hidden="true">
          {WORDS.map((word, i) => {
            const at = i / WORDS.length;
            const o = Math.max(0, Math.min(1, (u - at * 0.7) * 3));
            return (
              <span
                key={i}
                className={`glitch-loader__word${RED.has(word) ? " glitch-loader__word--red" : ""}`}
                style={{ opacity: o }}
              >
                {word}
              </span>
            );
          })}
        </p>
        {[0, 1, 2, 3, 4].map((f) => (
          <p key={f} className={`glitch-loader__frag glitch-loader__frag--${f}`} aria-hidden="true">
            {STATEMENT}
          </p>
        ))}
      </div>
    </div>
  );
}
