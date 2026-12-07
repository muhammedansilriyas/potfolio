import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";

export default function ProjectModal({ project, onClose, onNavigate }) {
  const dialog = useRef(null);
  const closeBtn = useRef(null);

  useEffect(() => {
    if (!project) return;
    const previous = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();

    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onNavigate(1);
      if (e.key === "ArrowLeft") onNavigate(-1);
      if (e.key === "Tab" && dialog.current) {
        const nodes = dialog.current.querySelectorAll(
          'button, a[href], [tabindex]:not([tabindex="-1"])'
        );
        if (!nodes.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      previous?.focus?.();
    };
  }, [project, onClose, onNavigate]);

  return (
    <AnimatePresence>
      {project && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/55 backdrop-blur-2xl"
          />
          <motion.div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-label={project.title}
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ duration: 0.25 }}
            className="glass glass-strong relative z-10 flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border-[#ff334b]/35 shadow-2xl shadow-red-950/50"
          >
            <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.04] px-5 py-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="glass-chip-red shrink-0 rounded-full px-3 py-1 text-xs font-bold text-white">
                  {project.category}
                </span>
                <h3 className="truncate text-base font-bold text-white">{project.title}</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate(-1)}
                  aria-label="Previous project"
                  className="glass-chip rounded-full p-2 text-gray-100 hover:text-white"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(1)}
                  aria-label="Next project"
                  className="glass-chip rounded-full p-2 text-gray-100 hover:text-white"
                >
                  <ArrowRight className="h-5 w-5" />
                </button>
                <button
                  ref={closeBtn}
                  type="button"
                  onClick={onClose}
                  aria-label="Close project"
                  className="glass-chip rounded-full p-2 text-gray-200 hover:bg-red-600/60 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="relative flex aspect-video w-full items-center justify-center bg-black">
              <img
                src={project.poster}
                alt={`${project.title} preview`}
                draggable={false}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="flex flex-col items-start justify-between gap-4 border-t border-white/10 bg-white/[0.04] p-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm leading-relaxed text-gray-100 sm:text-base">
                  {project.description ?? `${project.title}, ${project.subtitle}`}
                </p>
                {project.tags?.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-2 list-none p-0 m-0">
                    {project.tags.map((tag) => (
                      <li
                        key={tag}
                        className="glass-chip rounded-full px-3 py-1 text-xs font-medium text-gray-100"
                      >
                        {tag}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <a
                href="#contact"
                onClick={onClose}
                className="glass-red rounded-full px-5 py-3 text-xs font-bold uppercase tracking-wider text-white shrink-0"
              >
                Discuss Project
              </a>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
