/**
 * Avatar 3D do Renan (three.js). Carregado sob demanda quando a seção aparece.
 *
 * Comportamento:
 *  - pisca sozinho em intervalos aleatórios (às vezes duas vezes seguidas)
 *  - a cabeça acompanha o mouse
 *  - sorri quando o mouse passa por cima (e uma vez quando aparece na tela)
 *  - olha para baixo enquanto a página rola para baixo
 *  - arrastar gira o avatar em 360°, e ele volta de frente sozinho
 *
 * O GLB vem do Blender com: ossos "root", "neck", "head"; morph "smile" no rosto;
 * morphs "blink_L" / "blink_R" nas pálpebras.
 */
import {
  ACESFilmicToneMapping, AmbientLight, Bone, Box3, Color, DirectionalLight, Euler, Group, HemisphereLight,
  MathUtils, Mesh, MeshStandardMaterial, PerspectiveCamera, Quaternion, SRGBColorSpace, Scene, Vector3,
  WebGLRenderer, type Object3D,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

type MorphTarget = { mesh: Mesh; index: number };

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const damp = (current: number, target: number, lambda: number, dt: number) =>
  MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));

export async function mountAvatar(host: HTMLElement): Promise<void> {
  const src = host.dataset.avatar;
  if (!src) return;

  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.className = 'avatar-canvas';
  canvas.setAttribute('aria-hidden', 'true');

  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 0.1, 20);

  // luz de estúdio: chave quente, preenchimento frio e recorte verde-limão do site
  scene.add(new HemisphereLight(new Color('#fff6ea'), new Color('#20201c'), 1.1));
  scene.add(new AmbientLight(0xffffff, 0.25));
  const key = new DirectionalLight(0xfff1df, 2.6); key.position.set(1.6, 2.2, 3.2); scene.add(key);
  const fill = new DirectionalLight(0xdfe9ff, 0.9); fill.position.set(-2.4, 0.6, 2.0); scene.add(fill);
  const rim = new DirectionalLight(0xd7ff3f, 1.8); rim.position.set(-1.4, 1.8, -2.6); scene.add(rim);

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(src);
  const model = gltf.scene;

  // pivô para girar em 360° em volta do centro da cabeça
  const spin = new Group();
  spin.add(model);
  scene.add(spin);

  // enquadra cabeça e ombros
  const box = new Box3().setFromObject(model);
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  model.position.sub(center);
  const fitHeight = size.y * 1.08;
  const dist = fitHeight / 2 / Math.tan(MathUtils.degToRad(camera.fov / 2));
  camera.position.set(0, size.y * 0.02, dist);
  camera.lookAt(0, size.y * 0.02, 0);

  // materiais: óculos pretos brilhantes, lentes quase invisíveis
  model.traverse((o: Object3D) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    m.frustumCulled = false;
    const mat = m.material as MeshStandardMaterial;
    if (/Oculos_Armacao/i.test(m.name)) {
      m.material = new MeshStandardMaterial({ color: 0x050506, roughness: 0.22, metalness: 0.0 });
    } else if (/Oculos_Lentes/i.test(m.name)) {
      m.material = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.08, depthWrite: false });
    } else if (mat && 'roughness' in mat) {
      mat.roughness = Math.max(mat.roughness, 0.55);
    }
  });

  // ossos e morphs
  const bones: Record<string, Bone> = {};
  model.traverse((o) => { if ((o as Bone).isBone) bones[o.name] = o as Bone; });
  const head = bones.head, neck = bones.neck;
  const rest = {
    head: head?.quaternion.clone() ?? new Quaternion(),
    neck: neck?.quaternion.clone() ?? new Quaternion(),
  };
  const morphs: Record<string, MorphTarget[]> = {};
  model.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh || !m.morphTargetDictionary) return;
    for (const [name, index] of Object.entries(m.morphTargetDictionary)) {
      (morphs[name] ??= []).push({ mesh: m, index });
    }
  });
  const setMorph = (name: string, v: number) =>
    morphs[name]?.forEach(({ mesh, index }) => { if (mesh.morphTargetInfluences) mesh.morphTargetInfluences[index] = v; });

  host.append(canvas);
  host.classList.add('is-3d');

  // ---------------------------------------------------------------- estado
  /** Mola de 2ª ordem (frequência em Hz, amortecimento ζ): acelera, passa um pouco e assenta. */
  class Spring {
    x = 0; v = 0;
    constructor(public f: number, public z: number) {}
    step(target: number, dt: number) {
      const w = 2 * Math.PI * this.f;
      const a = w * w * (target - this.x) - 2 * this.z * w * this.v;
      this.v += a * dt;
      this.x += this.v * dt;
      return this.x;
    }
  }
  const sp = {
    neckYaw: new Spring(2.6, 0.9), neckPitch: new Spring(2.6, 0.9),
    headYaw: new Spring(1.9, 0.62), headPitch: new Spring(1.9, 0.62),   // cabeça atrasa e passa um pouco
    smile: new Spring(2.4, 0.85), look: new Spring(2.0, 0.9),
  };
  const state = {
    pointerX: 0, pointerY: 0,          // -1..1 relativo ao avatar
    lastPointer: 0,                    // quando o mouse mexeu pela última vez
    smileTarget: 0,
    blinkT: -1, nextBlink: 1.4, blinkCooldown: 0, prevYawTarget: 0,
    lookTarget: 0,                     // olhar para baixo pela rolagem
    spin: 0, spinVel: 0, dragging: false, lastX: 0,
    t: 0,
  };

  const resize = () => {
    const r = host.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / Math.max(1, r.height);
    camera.updateProjectionMatrix();
  };
  resize();
  new ResizeObserver(resize).observe(host);

  window.addEventListener('pointermove', (e) => {
    const r = host.getBoundingClientRect();
    state.pointerX = MathUtils.clamp(((e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2)), -1, 1);
    state.pointerY = MathUtils.clamp(((e.clientY - (r.top + r.height * 0.4)) / (window.innerHeight / 2)), -1, 1);
    state.lastPointer = state.t;
    if (state.dragging) {
      const dx = e.clientX - state.lastX;
      state.lastX = e.clientX;
      state.spinVel = dx * 0.012;
      state.spin += state.spinVel;
    }
  }, { passive: true });

  host.addEventListener('pointerenter', () => { state.smileTarget = 1; });
  host.addEventListener('pointerleave', () => { state.smileTarget = 0; });
  host.addEventListener('pointerdown', (e) => {
    state.dragging = true; state.lastX = e.clientX; host.setPointerCapture(e.pointerId); host.classList.add('is-dragging');
  });
  const endDrag = () => { state.dragging = false; host.classList.remove('is-dragging'); };
  host.addEventListener('pointerup', endDrag);
  host.addEventListener('pointercancel', endDrag);

  // olhar para baixo enquanto rola para baixo
  let lastY = scrollY, scrollTimer = 0;
  window.addEventListener('scroll', () => {
    const dy = scrollY - lastY; lastY = scrollY;
    if (dy > 1) state.lookTarget = Math.min(1, state.lookTarget + dy * 0.02);
    else if (dy < -1) state.lookTarget = 0;
    clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(() => { state.lookTarget = 0; }, 260);
  }, { passive: true });

  // cumprimenta com um sorriso a primeira vez que aparece
  let greeted = false;
  let visible = false;
  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    if (visible && !greeted) {
      greeted = true;
      state.smileTarget = 1;
      setTimeout(() => { if (!host.matches(':hover')) state.smileTarget = 0; }, 1600);
    }
    if (visible) loop();
  }, { threshold: 0.15 }).observe(host);

  // ---------------------------------------------------------------- animação
  const q = new Quaternion();
  const e = new Euler();
  let raf = 0, last = 0;

  // curvas de piscar: fecha rápido (ease-in), segura, abre mais devagar (ease-out)
  const CLOSE = 0.055, HOLD = 0.035, OPEN = 0.15;
  const blinkCurve = (t: number) => {
    if (t < CLOSE) { const k = t / CLOSE; return k * k; }
    if (t < CLOSE + HOLD) return 1;
    const k = Math.min(1, (t - CLOSE - HOLD) / OPEN);
    return 1 - (1 - (1 - k) * (1 - k));
  };
  const triggerBlink = (double = false) => {
    if (state.blinkT >= 0) return;
    state.blinkT = 0;
    state.nextBlink = double ? 0.26 : 2.0 + Math.random() * 4.2;
    state.blinkCooldown = 0.6;
  };
  // ruído suave (soma de senos) para o olhar vagar quando o mouse para
  const wander = (t: number, seed: number) =>
    Math.sin(t * 0.31 + seed) * 0.6 + Math.sin(t * 0.17 + seed * 2.1) * 0.3 + Math.sin(t * 0.73 + seed * 0.7) * 0.1;

  function update(dt: number) {
    state.t += dt;
    state.blinkCooldown -= dt;

    // ---- alvo do olhar: mouse, ou vagando se o mouse parou há mais de 2,5 s
    const idle = state.t - state.lastPointer > 2.5 || state.lastPointer === 0;
    const idleMix = idle ? 1 : 0;
    let yawT = state.dragging ? 0 : MathUtils.lerp(state.pointerX * 24, wander(state.t, 1.3) * 9, idleMix);
    let pitchT = MathUtils.lerp(state.pointerY * 11, wander(state.t, 4.2) * 4, idleMix);

    // ---- rolagem: olha para baixo
    const look = sp.look.step(state.lookTarget, dt);
    pitchT += look * 17;

    // ---- piscar: aleatório, duplo às vezes, e ao virar a cabeça rápido
    state.nextBlink -= dt;
    if (state.nextBlink <= 0) triggerBlink(Math.random() < 0.15);
    if (Math.abs(yawT - state.prevYawTarget) > 16 * dt * 10 && state.blinkCooldown <= 0 && Math.random() < 0.5) triggerBlink();
    state.prevYawTarget = yawT;
    let blink = 0;
    if (state.blinkT >= 0) {
      state.blinkT += dt;
      blink = blinkCurve(state.blinkT);
      if (state.blinkT >= CLOSE + HOLD + OPEN) state.blinkT = -1;
    }

    // ---- sorriso: bochechas sobem e os olhos apertam um pouco
    const smile = MathUtils.clamp(sp.smile.step(state.smileTarget, dt), 0, 1.05);
    setMorph('smile', Math.min(1, smile));
    const lids = Math.max(blink, look * 0.42, smile * 0.2);
    setMorph('blink_L', lids);
    setMorph('blink_R', Math.min(1, lids * (blink > 0 ? 1 : 0.97)));

    // ---- respiração lenta + micro movimentos
    const breath = Math.sin(state.t * (Math.PI * 2 / 4.2));
    const micro = wander(state.t * 3.1, 7.7) * 0.5;

    // ---- pescoço leva, a cabeça acompanha com atraso (follow-through)
    const nYaw = sp.neckYaw.step(yawT * 0.3, dt);
    const nPitch = sp.neckPitch.step(pitchT * 0.3, dt);
    const hYaw = sp.headYaw.step(yawT * 0.7, dt);
    const hPitch = sp.headPitch.step(pitchT * 0.7, dt);
    if (neck) {
      e.set(MathUtils.degToRad(-nPitch + breath * 0.6), MathUtils.degToRad(nYaw), 0);
      neck.quaternion.copy(rest.neck).multiply(q.setFromEuler(e));
    }
    if (head) {
      const tilt = -hYaw * 0.08 + Math.sin(state.t * 0.5) * 0.8;   // inclina de leve ao virar
      e.set(MathUtils.degToRad(-hPitch + micro), MathUtils.degToRad(hYaw + micro * 0.6), MathUtils.degToRad(tilt));
      head.quaternion.copy(rest.head).multiply(q.setFromEuler(e));
    }

    // ---- giro 360°: inércia e volta para a frente
    if (!state.dragging) {
      state.spinVel *= Math.pow(0.04, dt);
      state.spin += state.spinVel;
      if (Math.abs(state.spinVel) < 0.01) {
        const target = Math.round(state.spin / (Math.PI * 2)) * Math.PI * 2;
        state.spin = damp(state.spin, target, 2.2, dt);
      }
    }
    spin.rotation.y = state.spin;
    spin.position.y = breath * 0.0025;
  }

  function frame(now: number) {
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    update(dt);
    renderer.render(scene, camera);
    if (visible && !reduced) raf = requestAnimationFrame(frame);
    else { raf = 0; last = 0; }
  }

  function loop() {
    if (raf) return;
    if (reduced) { update(0.016); renderer.render(scene, camera); return; }
    raf = requestAnimationFrame(frame);
  }

  loop();
}
