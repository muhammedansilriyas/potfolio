import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import {
  CatmullRomCurve3,
  DataTexture,
  DoubleSide,
  LinearFilter,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Raycaster,
  Scene,
  ShaderMaterial,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { PROJECTS } from "../data";
import ProjectModal from "./ProjectModal";

// Exact port of the reference rail rig (site bundle, projects scene).
const RAIL = {
  FOV: 42,
  CAM_Z: 9,
  CARD_W: 3.4,
  SPACING: 0.13,
  RAIL_SPAN: 1.7,
  FLY_SPAN: 0.35,
  HOLD: 0.12,
  RAIL: [
    [0, 3, -60],
    [-10, 2, -34],
    [-12, 0.5, -14],
    [-7, -0.4, -1],
    [0, -0.8, 3.2],
    [7, -0.4, -1],
    [12, 0.6, -12],
    [9, 1.6, -26],
    [2, 2.2, -34],
  ],
  RAIL_MOBILE: [
    [0, 3, -50],
    [-4, 1.5, -26],
    [-3.5, 0, -8],
    [0, -0.6, 2.5],
    [3.5, 0, -8],
    [4, 1.5, -24],
    [1, 2.4, -32],
  ],
};

const RATIO = 16 / 9;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const VERT = `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

// Reference liquid-glass card shader: rounded mask, cover-fit texture, rim,
// hover warmth and glass reflections.
const FRAG = `
  uniform sampler2D map;
  uniform vec2 uvScale;
  uniform vec2 uvOffset;
  uniform float uOpacity;
  uniform float uHover;
  uniform float uReady;
  varying vec2 vUv;
  float rbox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
  void main() {
    vec2 uv = vUv;
    if (!gl_FrontFacing) uv.x = 1.0 - uv.x;
    vec2 p = (uv - 0.5) * vec2(${RATIO.toFixed(4)}, 1.0);
    float d = rbox(p, vec2(${(RATIO / 2).toFixed(4)}, 0.5), 0.07);
    float mask = 1.0 - smoothstep(-0.003, 0.003, d);
    if (mask < 0.01) discard;
    vec3 tex = texture2D(map, uv * uvScale + uvOffset).rgb;
    vec3 col = mix(vec3(0.05, 0.035, 0.045), tex, uReady);
    col *= 0.82 + 0.28 * uHover;
    col += vec3(1.0) * 0.07 * smoothstep(0.55, 1.0, uv.y) * (1.0 - uv.x * 0.6);
    col += vec3(1.0, 0.12, 0.2) * 0.18 * uHover * smoothstep(0.45, 0.0, uv.y);
    float rim = smoothstep(-0.022, -0.004, d);
    vec3 rimCol = mix(vec3(0.75, 0.75, 0.8), vec3(1.0, 0.3, 0.38), uHover);
    col = mix(col, rimCol, rim * (0.35 + 0.35 * uHover));
    gl_FragColor = vec4(col, mask * uOpacity);
  }
`;

function spanFor(count) {
  return RAIL.RAIL_SPAN + RAIL.FLY_SPAN + (count - 1) * RAIL.SPACING + RAIL.HOLD;
}

function cardProgress(p, index, count) {
  const i = clamp01(p) * spanFor(count) - index * RAIL.SPACING;
  return {
    rail: clamp01(i / RAIL.RAIL_SPAN),
    fly: clamp01((i - RAIL.RAIL_SPAN) / RAIL.FLY_SPAN),
    opacity: i <= 0 ? 0 : Math.min(1, i / 0.12),
  };
}

/** Exact port of the reference grid layout used while cards fly into a wall. */
function layoutCells(count, width, height, fov, camZ) {
  const halfFov = (fov / 2) * (Math.PI / 180);
  const viewH = 2 * camZ * Math.tan(halfFov);
  const aspect = width / height;
  const viewW = viewH * aspect;
  const cols = aspect < 0.8 ? 2 : 3;
  const rows = Math.ceil(count / cols);
  const margin = viewH * (aspect < 0.8 ? 0.34 : 0.4);
  const usableH = viewH - margin - viewH * 0.04;
  const gap = Math.min(viewW, viewH) * 0.025;
  let cellW = Math.min(
    (viewW * 0.92 - gap * (cols - 1)) / cols,
    ((usableH - gap * (rows - 1)) / rows) * RATIO
  );
  cellW = Math.max(cellW, 0.5);
  const cellH = cellW / RATIO;
  const gridW = cols * cellW + (cols - 1) * gap;
  const gridH = rows * cellH + (rows - 1) * gap;
  const bottom = viewH / 2 - margin - (usableH - gridH) / 2;

  const cells = Array.from({ length: count }, (_, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    return {
      x: -gridW / 2 + cellW / 2 + col * (cellW + gap),
      y: bottom - cellH / 2 - row * (cellH + gap),
      side: cols > 1 && col === 0 ? -1 : cols > 1 && col === cols - 1 ? 1 : 0,
      vert: row === 0 ? 1 : row === rows - 1 ? -1 : 0,
    };
  });
  return { cells, cellW, cellH, cols, rows };
}

export default function Projects() {
  const section = useRef(null);
  const host = useRef(null);
  const tip = useRef(null);
  const selectRef = useRef(null);
  const [active, setActive] = useState(null);
  const [fallback, setFallback] = useState(
    () => typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  selectRef.current = (project) => setActive(project);

  // Reference heading reveal: opacity/y/blur, 0.8s power3.out, 0.055 stagger.
  useEffect(() => {
    const root = section.current?.querySelector("[data-project-heading]");
    if (!root) return;
    const items = Array.from(root.children);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => gsap.set(items, { opacity: 0, y: 20, filter: "blur(12px)" }), root);
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        gsap.to(items, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.8, stagger: 0.055, ease: "power3.out" });
        io.disconnect();
      },
      { threshold: 0, rootMargin: "-4% 0px -4% 0px" }
    );
    io.observe(root);
    return () => {
      io.disconnect();
      ctx.revert();
    };
  }, [fallback]);

  useEffect(() => {
    if (fallback) return;
    const sectionEl = section.current;
    const hostEl = host.current;
    const tipEl = tip.current;
    if (!sectionEl || !hostEl) return;

    let renderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setFallback(true);
      return;
    }

    const small = window.matchMedia("(max-width: 768px), (pointer: coarse)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
    renderer.setClearColor(0, 0);
    hostEl.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";

    const scene = new Scene();
    const camera = new PerspectiveCamera(RAIL.FOV, 1, 0.1, 200);
    camera.position.set(0, 0, RAIL.CAM_Z);

    const points = (small ? RAIL.RAIL_MOBILE : RAIL.RAIL).map(([x, y, z]) => new Vector3(x, y, z));
    const curve = new CatmullRomCurve3(points, false, "centripetal");
    const samples = [];
    const tangents = [];
    for (let i = 0; i <= 400; i++) {
      samples.push(curve.getPointAt(i / 400));
      tangents.push(curve.getTangentAt(i / 400));
    }
    const sampleAt = (t, outPoint, outTangent) => {
      const z = Math.max(0, Math.min(1, t)) * 400;
      const i = Math.min(Math.floor(z), 399);
      const f = z - i;
      outPoint.lerpVectors(samples[i], samples[i + 1], f);
      outTangent.lerpVectors(tangents[i], tangents[i + 1], f).normalize();
    };

    const geometry = new PlaneGeometry(RATIO, 1, 24, 14);
    const loader = new TextureLoader();
    const placeholder = new DataTexture(new Uint8Array([10, 8, 10, 255]), 1, 1);
    placeholder.needsUpdate = true;
    const fitUv = (uniforms, w, h) => {
      const aspect = w / h;
      if (aspect > RATIO) {
        const s = RATIO / aspect;
        uniforms.uvScale.value.set(s, 1);
        uniforms.uvOffset.value.set((1 - s) / 2, 0);
      } else {
        const s = aspect / RATIO;
        uniforms.uvScale.value.set(1, s);
        uniforms.uvOffset.value.set(0, (1 - s) / 2);
      }
    };

    const cards = PROJECTS.map((project) => {
      const material = new ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        side: DoubleSide,
        depthWrite: false,
        uniforms: {
          map: { value: placeholder },
          uvScale: { value: new Vector2(1, 1) },
          uvOffset: { value: new Vector2(0, 0) },
          uOpacity: { value: 0 },
          uHover: { value: 0 },
          uReady: { value: 0 },
        },
      });
      const mesh = new Mesh(geometry, material);
      scene.add(mesh);
      const card = { project, mesh, material, thumbs: [], thumbIdx: 0, hover: 0 };
      (project.thumbs.length ? project.thumbs : [project.poster]).forEach((src, index) => {
        loader.load(src, (texture) => {
          texture.minFilter = LinearFilter;
          texture.generateMipmaps = false;
          card.thumbs[index] = texture;
          if (index === 0) {
            material.uniforms.map.value = texture;
            fitUv(material.uniforms, texture.image.width || 16, texture.image.height || 9);
            material.uniforms.uReady.value = 1;
          }
        });
      });
      return card;
    });

    let W = 1;
    let H = 1;
    let grid = null;
    const layout = () => {
      W = hostEl.clientWidth;
      H = hostEl.clientHeight;
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      grid = layoutCells(cards.length, W, H, RAIL.FOV, RAIL.CAM_Z);
    };
    layout();
    window.addEventListener("resize", layout);

    // progress straight from the section rect, like the reference
    let targetProgress = 0;
    let progress = 0;
    const readProgress = () => {
      const rect = sectionEl.getBoundingClientRect();
      const range = rect.height - window.innerHeight;
      targetProgress = range > 0 ? Math.max(0, Math.min(1, -rect.top / range)) : 0;
    };
    readProgress();
    window.addEventListener("scroll", readProgress, { passive: true });

    const raycaster = new Raycaster();
    const pointer = new Vector2(9, 9);
    const pointerPx = { x: 0, y: 0 };
    let hovered = -1;
    let downX = 0;
    let downY = 0;
    let visible = false;

    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting), { rootMargin: "250px" });
    io.observe(hostEl);

    const setPointer = (event) => {
      const rect = hostEl.getBoundingClientRect();
      pointerPx.x = event.clientX - rect.left;
      pointerPx.y = event.clientY - rect.top;
      pointer.set((pointerPx.x / rect.width) * 2 - 1, -(pointerPx.y / rect.height) * 2 + 1);
    };
    const clearPointer = () => pointer.set(9, 9);

    const pick = () => {
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(
        cards.filter((c) => c.material.uniforms.uOpacity.value > 0.3).map((c) => c.mesh),
        false
      );
      return hits.length ? hits[0].object.userData.index : -1;
    };
    for (const [index, card] of cards.entries()) card.mesh.userData.index = index;

    const onMove = (event) => {
      setPointer(event);
      if (tipEl && hovered >= 0) {
        const width = tipEl.offsetWidth;
        const height = tipEl.offsetHeight;
        tipEl.style.transform = `translate(${Math.max(8, Math.min(pointerPx.x + 18, W - width - 8))}px, ${Math.max(
          8,
          Math.min(pointerPx.y + 18, H - height - 8)
        )}px)`;
      }
    };
    const onDown = (event) => {
      downX = event.clientX;
      downY = event.clientY;
      setPointer(event);
    };
    // reference opens a card on pointerup within 8px of pointerdown
    const onUp = (event) => {
      if (Math.hypot(event.clientX - downX, event.clientY - downY) > 8) return;
      setPointer(event);
      const index = pick();
      if (index >= 0) selectRef.current(PROJECTS[index]);
    };
    hostEl.addEventListener("pointermove", onMove);
    hostEl.addEventListener("pointerleave", clearPointer);
    hostEl.addEventListener("pointerdown", onDown);
    hostEl.addEventListener("pointerup", onUp);

    const identity = new Quaternion();
    const twist = new Quaternion();
    const up = new Vector3(0, 1, 0);
    const dir = new Vector3();
    const side = new Vector3();
    const xAxis = new Vector3();
    const matrix = new Matrix4();
    const basis = new Quaternion();
    const point = new Vector3();
    const tangent = new Vector3();
    const endPoint = new Vector3();
    const endTangent = new Vector3();
    const cell = new Vector3();
    const ctrl = new Vector3();
    const zAxis = new Vector3(0, 0, 1);

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;

    const render = (now) => {
      raf = requestAnimationFrame(render);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!visible || document.hidden || !grid) return;
      progress += (targetProgress - progress) * (1 - Math.exp(-7 * dt));
      if (Math.abs(targetProgress - progress) < 1e-5) progress = targetProgress;
      elapsed += dt;

      cards.forEach((card, index) => {
        const p = cardProgress(progress, index, PROJECTS.length);
        const target = p.opacity;
        if (target <= 0.001) {
          card.mesh.visible = false;
          return;
        }
        card.mesh.visible = true;

        sampleAt(p.rail, point, tangent);
        dir.set(tangent.x, 0, tangent.z);
        if (dir.lengthSq() < 1e-4) dir.set(1, 0, 0);
        dir.normalize();
        side.crossVectors(dir, up).normalize();
        if (side.z < 0) side.negate();
        xAxis.crossVectors(up, side).normalize();
        basis.setFromRotationMatrix(matrix.makeBasis(xAxis, up, side));

        const baseScale = RAIL.CARD_W / RATIO;
        const gridCell = grid.cells[index];
        if (p.fly <= 0) {
          card.mesh.position.copy(point);
          card.mesh.quaternion.copy(basis);
          card.mesh.scale.setScalar(baseScale);
        } else {
          sampleAt(1, endPoint, endTangent);
          cell.set(gridCell.x, gridCell.y, 0);
          ctrl.set(gridCell.x + gridCell.side * grid.cellW * 0.9, gridCell.y + gridCell.vert * grid.cellH * 1.6, 1.2);
          const e = easeInOutCubic(p.fly);
          const inv = 1 - e;
          card.mesh.position.set(
            inv * inv * endPoint.x + 2 * inv * e * ctrl.x + e * e * cell.x,
            inv * inv * endPoint.y + 2 * inv * e * ctrl.y + e * e * cell.y,
            inv * inv * endPoint.z + 2 * inv * e * ctrl.z + e * e * cell.z
          );
          card.mesh.quaternion.copy(basis).slerp(identity, e);
          twist.setFromAxisAngle(zAxis, Math.sin(Math.PI * e) * 0.18 * (gridCell.side || gridCell.vert || 1));
          card.mesh.quaternion.multiply(twist);
          card.mesh.scale.setScalar(baseScale + (grid.cellH - baseScale) * e);
        }

        card.mesh.renderOrder = Math.round(card.mesh.position.z * 100);
        card.hover += ((index === hovered ? 1 : 0) - card.hover) * (1 - Math.exp(-10 * dt));
        card.material.uniforms.uHover.value = card.hover;
        card.mesh.scale.multiplyScalar(1 + card.hover * 0.05);
        card.material.uniforms.uOpacity.value = p.opacity;

        if (card.thumbs.length > 1) {
          const next = Math.floor((elapsed + index * 0.7) / 2.4) % 3;
          if (next !== card.thumbIdx && card.thumbs[next]) {
            card.thumbIdx = next;
            card.material.uniforms.map.value = card.thumbs[next];
          }
        }
      });

      scene.updateMatrixWorld(true);
      hovered = pick();
      hostEl.style.cursor = hovered >= 0 ? "pointer" : "";

      if (tipEl) {
        if (hovered >= 0) {
          const project = PROJECTS[hovered];
          if (tipEl.dataset.id !== project.id) {
            tipEl.dataset.id = project.id;
            tipEl.querySelector("[data-t]").textContent = project.title;
            tipEl.querySelector("[data-s]").textContent = project.subtitle;
            tipEl.querySelector("[data-c]").textContent = project.category;
          }
          tipEl.style.opacity = "1";
          const tw = tipEl.offsetWidth;
          const th = tipEl.offsetHeight;
          tipEl.style.transform = `translate(${Math.max(8, Math.min(pointerPx.x + 18, W - tw - 8))}px, ${Math.max(
            8,
            Math.min(pointerPx.y + 18, H - th - 8)
          )}px)`;
        } else {
          tipEl.style.opacity = "0";
        }
      }

      renderer.render(scene, camera);
      hostEl.dataset.sceneReady = "1";
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", layout);
      window.removeEventListener("scroll", readProgress);
      hostEl.removeEventListener("pointermove", onMove);
      hostEl.removeEventListener("pointerleave", clearPointer);
      hostEl.removeEventListener("pointerdown", onDown);
      hostEl.removeEventListener("pointerup", onUp);
      cards.forEach((card) => {
        card.material.dispose();
        card.thumbs.forEach((texture) => texture?.dispose());
      });
      geometry.dispose();
      placeholder.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [fallback]);

  const heading = (
    <div data-project-heading className="flex flex-col items-center text-center">
      <span className="text-[#a31515] font-bold uppercase text-sm md:text-base tracking-[0.2em] mb-2">Featured Works</span>
      <h2 className="text-5xl md:text-7xl font-black tracking-tight uppercase text-white">PROJECTS.</h2>
      <div className="w-20 h-1.5 bg-[#a31515] mt-3 rounded-full" />
    </div>
  );

  const navigate = (dir) => {
    setActive((current) => {
      if (!current) return current;
      const i = PROJECTS.indexOf(current);
      return PROJECTS[(i + dir + PROJECTS.length) % PROJECTS.length];
    });
  };

  return (
    <>
      {fallback ? (
        <section
          id="projects"
          ref={section}
          className="relative w-full text-gray-100 py-28 px-4 md:px-10 border-t border-white/5"
        >
          {heading}
          <div className="max-w-7xl mx-auto mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {PROJECTS.map((project) => (
              <button
                key={project.id}
                onClick={() => setActive(project)}
                className="glass glass-panel-card h-auto p-0 block whitespace-normal rounded-2xl overflow-hidden text-left group hover:scale-[1.02] transition-transform duration-300"
              >
                <img src={project.poster} alt="" className="w-full" loading="lazy" />
                <div className="p-5">
                  <span className="text-xs uppercase tracking-[0.2em] text-red-400 font-bold">{project.category}</span>
                  <h3 className="text-xl font-black text-white mt-1">{project.title}</h3>
                  <p className="text-gray-400 text-sm mt-1">{project.subtitle}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section
          id="projects"
          ref={section}
          className="relative w-full text-gray-100 border-t border-white/5 project-scroll"
        >
          <div className="sticky top-0 h-screen w-full overflow-hidden">
            <div className="absolute inset-x-0 top-24 md:top-24 z-20 px-4 pointer-events-none">{heading}</div>
            <div ref={host} className="absolute inset-0 z-10 touch-pan-y" aria-hidden="true" />
            <div
              ref={tip}
              className="project-tip pointer-events-none absolute left-0 top-0 z-30 glass rounded-xl px-4 py-3 transition-opacity duration-200 max-w-[16rem]"
            >
              <span data-c className="block text-[10px] uppercase tracking-[0.2em] text-red-400 font-bold" />
              <span data-t className="block text-base font-black text-white leading-tight mt-0.5" />
              <span data-s className="block text-xs text-gray-400 mt-0.5" />
            </div>
          </div>
        </section>
      )}
      <ProjectModal project={active} onClose={() => setActive(null)} onNavigate={navigate} />
    </>
  );
}
