import {
  ACESFilmicToneMapping,
  AmbientLight,
  Color,
  EdgesGeometry,
  ExtrudeGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  Plane,
  PMREMGenerator,
  PointLight,
  Raycaster,
  SRGBColorSpace,
  Scene,
  Shape,
  ShaderChunk,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

// Fractured-glass hero, ported from the reference WebGL scene.
const SHARD_POINTS = [
  [[0, 0], [0.22, 0], [0.48, 0.62], [0.385, 0.72], [0.34, 1], [0, 1]],
  [[0.22, 0], [0.515, 0], [0.716, 0.49], [0.48, 0.62]],
  [[0.515, 0], [0.84, 0], [0.716, 0.49]],
  [[0.84, 0], [1, 0], [1, 1], [0.865, 1], [0.716, 0.49]],
  [[0.385, 0.72], [0.48, 0.62], [0.716, 0.49], [0.865, 1], [0.34, 1]],
];
const SHARED_POINTS = [[0.385, 0.72], [0.48, 0.62], [0.716, 0.49]];
const SPRING = { stiffness: 85, damping: 14, maxOffsetRatio: 0.12 };
const IMAGE = "/assets/hero-red-bg.jpg";
const PAN = 0.69;

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const smoothstep = (t) => t * t * (3 - 2 * t);

function heroRect(width, height, mobile) {
  const inset = mobile ? clamp(width * 0.05, 16, 22) : width * 0.055;
  const top = Math.max(height * 0.085, mobile ? 84 : 96);
  const h = mobile ? height * 0.5 : height - top - height * 0.085;
  return { left: inset, top, width: width - inset * 2, height: h, mobile };
}

function offsetPolygon(points, amount) {
  const n = points.length;
  const winding =
    points.reduce((sum, p, i) => {
      const q = points[(i + 1) % n];
      return sum + (p[0] * q[1] - q[0] * p[1]);
    }, 0) > 0
      ? 1
      : -1;
  const edges = points.map((p, i) => {
    const q = points[(i + 1) % n];
    let nx = -(q[1] - p[1]);
    let ny = q[0] - p[0];
    const len = Math.hypot(nx, ny) || 1;
    nx = (nx / len) * winding * amount;
    ny = (ny / len) * winding * amount;
    return [
      [p[0] + nx, p[1] + ny],
      [q[0] + nx, q[1] + ny],
    ];
  });
  return edges.map((edge, i) => {
    const [l, c] = edges[(i - 1 + n) % n];
    const [u] = edge;
    const f = c[0] - l[0];
    const d = c[1] - l[1];
    const h = edge[1][0] - u[0];
    const g = edge[1][1] - u[1];
    const v = f * g - d * h;
    if (Math.abs(v) < 1e-9) return u;
    const m = ((u[0] - l[0]) * g - (u[1] - l[1]) * h) / v;
    return [l[0] + f * m, l[1] + d * m];
  });
}

function roundedShape(points, radius) {
  const shape = new Shape();
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const p = points[i];
    const o = points[(i - 1 + n) % n];
    const a = points[(i + 1) % n];
    const l = [o[0] - p[0], o[1] - p[1]];
    const c = [a[0] - p[0], a[1] - p[1]];
    const lu = Math.hypot(...l);
    const cu = Math.hypot(...c);
    const d = Math.min(radius, lu * 0.4, cu * 0.4);
    const start = [p[0] + (l[0] / lu) * d, p[1] + (l[1] / lu) * d];
    const end = [p[0] + (c[0] / cu) * d, p[1] + (c[1] / cu) * d];
    if (i === 0) shape.moveTo(start[0], start[1]);
    else shape.lineTo(start[0], start[1]);
    shape.quadraticCurveTo(p[0], p[1], end[0], end[1]);
  }
  shape.closePath();
  return shape;
}

function springStep(state, target, dt) {
  let remain = Math.min(Math.max(dt, 0), 0.05);
  while (remain > 0) {
    const h = Math.min(remain, 1 / 120);
    state.velocity += ((target - state.position) * SPRING.stiffness - state.velocity * SPRING.damping) * h;
    state.position += state.velocity * h;
    remain -= h;
  }
  if (Math.abs(state.position - target) < 1e-4 && Math.abs(state.velocity) < 1e-4) {
    state.position = target;
    state.velocity = 0;
  }
}

export function createHeroScene({ sectionEl, hostEl, copyEl, reduced, coarse }) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  hostEl.appendChild(renderer.domElement);
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";

  const styles = getComputedStyle(document.documentElement);
  const reflection = new Color(styles.getPropertyValue("--glass-reflection").trim() || "#8b1118");
  const highlight = new Color(styles.getPropertyValue("--glass-highlight").trim() || "#d94a52");

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  scene.environmentIntensity = 0.22;
  room.dispose();

  const camera = new PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 10);

  const group = new Group();
  scene.add(group);
  scene.add(new AmbientLight(0xffffff, 0.08));
  const key = new PointLight(0xffe568, 0.7);
  key.position.set(-4, 5, 6);
  scene.add(key);
  const rim = new PointLight(highlight, 0.45);
  rim.position.set(5, -3, 2);
  scene.add(rim);
  const glow = new PointLight(reflection, 0, 6, 1.6);
  glow.position.set(0, 0, 1.5);
  scene.add(glow);

  let loaded = false;
  const texture = new TextureLoader().load(IMAGE, () => {
    loaded = true;
  });
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;

  const baseMaterial = new MeshPhysicalMaterial({
    color: 0x141417,
    roughness: 0.36,
    metalness: 0,
    specularIntensity: 0.35,
    specularColor: highlight,
    clearcoat: 0.7,
    clearcoatRoughness: 0.12,
    iridescence: 0.55,
    iridescenceIOR: 1.6,
    iridescenceThicknessRange: [100, 400],
    emissive: 0xffffff,
    emissiveMap: texture,
    emissiveIntensity: 0.92,
    envMapIntensity: 0.28,
  });
  baseMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.redReflection = { value: reflection };
    shader.fragmentShader = `uniform vec3 redReflection;\n` + shader.fragmentShader;
    const chunk = ShaderChunk.lights_fragment_begin.replace(
      "material.iridescenceFresnel = mix(",
      `iridescenceFresnelDielectric = redReflection * dot(iridescenceFresnelDielectric, vec3(0.333333));
       iridescenceFresnelMetallic = redReflection * dot(iridescenceFresnelMetallic, vec3(0.333333));
       material.iridescenceFresnel = mix(`
    );
    shader.fragmentShader = shader.fragmentShader.replace("#include <lights_fragment_begin>", chunk);
  };
  baseMaterial.customProgramCacheKey = () => "muted-red-iridescence";

  const edgeMaterial = new LineBasicMaterial({ color: reflection, transparent: true, opacity: 0.2 });

  let K = 1;
  let G = 1;
  let mobile = false;
  const shards = [];
  const buildShards = () => {
    const previousShards = shards.slice();
    for (const shard of shards) {
      group.remove(shard.mesh);
      shard.mesh.geometry.dispose();
      shard.edge.geometry.dispose();
      shard.material.dispose();
    }
    shards.length = 0;
    const minWorld = Math.min(K, G);
    const clock = reduced ? 0 : performance.now() / 1000;
    SHARD_POINTS.forEach((polygon, index) => {
      // shared seams drift slowly, like the reference rebuild
      const mapped = polygon.map(([x, y]) => {
        let nx = x;
        let ny = y;
        const si = SHARED_POINTS.findIndex(([sx, sy]) => Math.abs(sx - x) < 1e-6 && Math.abs(sy - y) < 1e-6);
        if (si >= 0) {
          nx += Math.sin(clock * 0.5 + si * 2.1) * 0.006;
          ny += Math.cos(clock * 0.4 + si * 1.3) * 0.006;
        }
        if (mobile) [nx, ny] = [ny, nx];
        return [(nx - 0.5) * K, (0.5 - ny) * G];
      });
      const expansion = minWorld * 0.012;
      const rounded = minWorld * 0.035;
      const depth = minWorld * 0.045;
      const geo = new ExtrudeGeometry(roundedShape(offsetPolygon(mapped, expansion), rounded), {
        depth,
        bevelEnabled: true,
        bevelThickness: depth * 0.35,
        bevelSize: depth * 0.3,
        bevelSegments: 3,
        curveSegments: 8,
      });
      geo.translate(0, 0, -depth);

      const position = geo.attributes.position;
      const uv = geo.attributes.uv;
      const aspect = K / G;
      const ratio = 16 / 9;
      let w = 1;
      let h = 1;
      if (aspect > ratio) h = ratio / aspect;
      else w = aspect / ratio;
      const pan = w < 1 ? Math.min(0.5, Math.max(0, (PAN - 0.5) / (1 - w))) : 0;
      for (let i = 0; i < position.count; i++) {
        uv.setXY(
          i,
          Math.min(1, Math.max(0, (position.getX(i) / K + 0.5) * w + (1 - w) / 2 + pan * (1 - w))),
          Math.min(1, Math.max(0, (position.getY(i) / G + 0.5) * h + (1 - h) / 2))
        );
      }
      uv.needsUpdate = true;

      const material = baseMaterial.clone();
      material.onBeforeCompile = baseMaterial.onBeforeCompile;
      material.customProgramCacheKey = baseMaterial.customProgramCacheKey;
      const mesh = new Mesh(geo, material);
      const edge = new LineSegments(new EdgesGeometry(geo, 25), edgeMaterial);
      mesh.add(edge);
      mesh.userData.index = index;
      group.add(mesh);

      const cx = mapped.reduce((sum, p) => sum + p[0] / mapped.length, 0);
      const cy = mapped.reduce((sum, p) => sum + p[1] / mapped.length, 0);
      const dir = new Vector3(cx / K, cy / G, 0.4 + (index % 3) * 0.25).normalize();
      const previous = previousShards[index];
      shards.push({
        mesh,
        edge,
        material,
        dir,
        spin: previous?.spin ?? new Vector3(
          (Math.random() - 0.5) * 1.6,
          (Math.random() - 0.5) * 1.6,
          (Math.random() - 0.5) * 0.8
        ),
        phase: index * 1.37,
        x: previous?.x ?? { position: 0, velocity: 0 },
        y: previous?.y ?? { position: 0, velocity: 0 },
        targetX: previous?.targetX ?? 0,
        targetY: previous?.targetY ?? 0,
        lift: previous?.lift ?? 0,
      });
    });
  };

  let W = 1;
  let H = 1;
  const resize = () => {
    W = sectionEl.clientWidth;
    H = sectionEl.clientHeight;
    mobile = window.matchMedia("(max-width: 767px)").matches;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    const rect = heroRect(W, H, mobile);
    const unit = (2 * camera.position.z * Math.tan((35 * Math.PI) / 360)) / H;
    K = rect.width * unit;
    G = rect.height * unit;
    group.position.y = -((rect.top - (H - rect.top - rect.height)) / 2) * unit;
    buildShards();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(sectionEl);
  const layoutQuery = window.matchMedia("(max-width: 767px)");
  layoutQuery.addEventListener("change", resize);
  resize();

  const raycaster = new Raycaster();
  const pointer = new Vector2(0, 0);
  const pointerActive = { value: false };
  let hovered = -1;
  let dragging = -1;
  let dragPointer = null;
  let dragZ = 0;
  const dragPlane = new Plane();
  const dragStart = new Vector3();
  const dragOrigin = new Vector2();
  const hitPoint = new Vector3();

  const setPointer = (event) => {
    const rect = sectionEl.getBoundingClientRect();
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1
    );
  };

  const onPointerMove = (event) => {
    setPointer(event);
    pointerActive.value = true;
    if (
      dragging >= 0 &&
      event.pointerId === dragPointer &&
      (raycaster.setFromCamera(pointer, camera), raycaster.ray.intersectPlane(dragPlane, hitPoint))
    ) {
      const local = group.worldToLocal(hitPoint.clone());
      const shard = shards[dragging];
      shard.targetX = clamp(dragOrigin.x + local.x - dragStart.x, -K * SPRING.maxOffsetRatio, K * SPRING.maxOffsetRatio);
      shard.targetY = clamp(dragOrigin.y + local.y - dragStart.y, -G * SPRING.maxOffsetRatio, G * SPRING.maxOffsetRatio);
    }
  };
  const onPointerLeave = () => {
    pointerActive.value = false;
  };
  const onPointerUp = () => {
    if (dragging < 0) return;
    const shard = shards[dragging];
    shard.targetX = 0;
    shard.targetY = 0;
    dragging = -1;
    sectionEl.classList.remove("shard-dragging");
    hostEl.style.cursor = "";
    if (dragPointer !== null && sectionEl.hasPointerCapture(dragPointer)) {
      sectionEl.releasePointerCapture(dragPointer);
    }
    dragPointer = null;
  };
  const onPointerDown = (event) => {
    if (
      dragging >= 0 ||
      (event.pointerType === "mouse" && event.button !== 0) ||
      event.target.closest("a, button, input, textarea, nav") ||
      sectionEl.getBoundingClientRect().top < -sectionEl.clientHeight * 0.04
    )
      return;
    onPointerMove(event);
    group.updateMatrixWorld(true);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(shards.map((shard) => shard.mesh), false)[0];
    if (!hit) return;
    dragging = hit.object.userData.index;
    dragPointer = event.pointerId;
    const shard = shards[dragging];
    dragZ = shard.mesh.position.z;
    dragPlane.setFromNormalAndCoplanarPoint(new Vector3(0, 0, 1), hit.point);
    dragStart.copy(group.worldToLocal(hit.point.clone()));
    dragOrigin.set(shard.x.position, shard.y.position);
    sectionEl.setPointerCapture(event.pointerId);
    sectionEl.classList.add("shard-dragging");
    hostEl.style.cursor = "grabbing";
    event.preventDefault();
  };

  sectionEl.addEventListener("pointermove", onPointerMove);
  sectionEl.addEventListener("pointerleave", onPointerLeave);
  sectionEl.addEventListener("pointerdown", onPointerDown);
  sectionEl.addEventListener("pointerup", onPointerUp);
  sectionEl.addEventListener("pointercancel", onPointerUp);
  sectionEl.addEventListener("lostpointercapture", onPointerUp);
  window.addEventListener("blur", onPointerUp);

  const tilt = { x: 0, y: 0 };
  let reveal = 0;
  let rebuildClock = 0;
  let raf = 0;
  let last = performance.now();
  let visible = true;
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) onPointerUp();
  });
  io.observe(sectionEl);

  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (!visible) {
      last = now;
      return;
    }
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const time = now / 1000;
    const ease = (rate) => 1 - Math.exp(-rate * dt);
    const isDragging = dragging >= 0;
    const tiltTargetX = isDragging ? tilt.x : pointerActive.value && !reduced ? -pointer.y * (5.5 * Math.PI) / 180 : 0;
    const tiltTargetY = isDragging ? tilt.y : pointerActive.value && !reduced ? pointer.x * (7 * Math.PI) / 180 : 0;
    tilt.x += (tiltTargetX - tilt.x) * ease(5);
    tilt.y += (tiltTargetY - tilt.y) * ease(5);

    const rect = sectionEl.getBoundingClientRect();
    const p = clamp(-rect.top / (rect.height * 0.8), 0, 1);
    reveal += (p - reveal) * ease(8);
    const ae = smoothstep(reveal);

    group.rotation.set(tilt.x, tilt.y, 0);
    group.updateMatrixWorld(true);

    hovered = -1;
    if (pointerActive.value && !coarse && ae < 0.05) {
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(shards.map((shard) => shard.mesh), false)[0];
      if (hit) {
        hovered = hit.object.userData.index;
        glow.position.set(hit.point.x, hit.point.y, hit.point.z + 1.2);
      }
    }
    glow.intensity += ((hovered >= 0 || isDragging ? 1.4 : 0) - glow.intensity) * ease(6);

    const distance = ae * Math.max(K, G) * 0.9;
    shards.forEach((shard, index) => {
      const busy = dragging === index || shard.x.position !== 0 || shard.y.position !== 0;
      shard.lift += ((!busy && hovered === index ? 1 : 0) - shard.lift) * ease(7);
      springStep(shard.x, shard.targetX, dt);
      springStep(shard.y, shard.targetY, dt);
      const idle = reduced || busy ? 0 : Math.sin(time * 0.8 + shard.phase) * 0.03;
      shard.mesh.position.set(
        shard.dir.x * distance + shard.x.position,
        shard.dir.y * distance + shard.y.position,
        (dragging === index ? dragZ : idle + shard.lift * 0.35) + shard.dir.z * distance * 0.6
      );
      shard.mesh.rotation.set(
        shard.spin.x * ae + shard.lift * -0.05 * pointer.y + shard.y.position * -0.06,
        shard.spin.y * ae + shard.lift * 0.06 * pointer.x + shard.x.position * 0.06,
        shard.spin.z * ae + shard.x.position * 0.025
      );
      shard.mesh.renderOrder = Math.round(shard.mesh.position.z * 100);
      shard.material.emissiveIntensity = (loaded ? 0.92 : 0) * (1 - ae * 0.5) + shard.lift * 0.08;
    });

    // reference: recompute the seam geometry ~4x/s at rest so the cracks breathe
    rebuildClock += dt;
    const seamDrag = shards.some((shard) => shard.x.position !== 0 || shard.y.position !== 0);
    if (!reduced && dragging < 0 && !seamDrag && rebuildClock > 0.25 && ae < 0.02) {
      rebuildClock = 0;
      buildShards();
    }

    if (copyEl) {
      copyEl.style.transform = `perspective(1400px) rotateX(${(-tilt.x * 180) / Math.PI}deg) rotateY(${
        (tilt.y * 180) / Math.PI
      }deg) translate3d(${-ae * 140}px, ${-ae * 60}px, ${ae * 80}px)`;
      copyEl.style.opacity = String(1 - ae * 1.2);
    }

    renderer.render(scene, camera);
    hostEl.dataset.sceneReady = "1";
  };
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    observer.disconnect();
    layoutQuery.removeEventListener("change", resize);
    sectionEl.removeEventListener("pointermove", onPointerMove);
    sectionEl.removeEventListener("pointerleave", onPointerLeave);
    sectionEl.removeEventListener("pointerdown", onPointerDown);
    sectionEl.removeEventListener("pointerup", onPointerUp);
    sectionEl.removeEventListener("pointercancel", onPointerUp);
    sectionEl.removeEventListener("lostpointercapture", onPointerUp);
    window.removeEventListener("blur", onPointerUp);
    for (const shard of shards) {
      shard.mesh.geometry.dispose();
      shard.edge.geometry.dispose();
      shard.material.dispose();
    }
    texture.dispose();
    baseMaterial.dispose();
    edgeMaterial.dispose();
    scene.environment?.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
