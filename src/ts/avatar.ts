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
  const state = {
    pointerX: 0, pointerY: 0,          // -1..1 relativo ao avatar
    yaw: 0, pitch: 0,                  // cabeça (graus)
    smile: 0, smileTarget: 0,
    blink: 0, blinkT: -1, nextBlink: 1.2,
    look: 0, lookTarget: 0,            // olhar para baixo pela rolagem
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

  function update(dt: number) {
    state.t += dt;

    // piscar: fecha em 70 ms, abre em 110 ms
    state.nextBlink -= dt;
    if (state.blinkT < 0 && state.nextBlink <= 0) {
      state.blinkT = 0;
      state.nextBlink = Math.random() < 0.18 ? 0.32 : 2.2 + Math.random() * 3.8;
    }
    let blink = 0;
    if (state.blinkT >= 0) {
      state.blinkT += dt;
      const t = state.blinkT;
      blink = t < 0.07 ? t / 0.07 : t < 0.18 ? 1 - (t - 0.07) / 0.11 : 0;
      if (t >= 0.18) state.blinkT = -1;
    }

    state.smile = damp(state.smile, state.smileTarget, 7, dt);
    state.look = damp(state.look, state.lookTarget, state.lookTarget > state.look ? 9 : 4, dt);

    // olhar para baixo também baixa as pálpebras um pouco
    const lids = Math.max(blink, state.look * 0.42);
    setMorph('blink_L', lids);
    setMorph('blink_R', lids);
    setMorph('smile', state.smile);

    // cabeça: segue o mouse + olha para baixo + respiração leve
    const breath = Math.sin(state.t * 1.6) * 0.8;
    const yawT = state.dragging ? 0 : state.pointerX * 22;
    const pitchT = state.pointerY * 10 + state.look * 16;
    state.yaw = damp(state.yaw, yawT, 5, dt);
    state.pitch = damp(state.pitch, pitchT, 5, dt);
    if (head) {
      e.set(MathUtils.degToRad(-state.pitch * 0.75), MathUtils.degToRad(state.yaw * 0.75), MathUtils.degToRad(Math.sin(state.t * 0.7) * 1.2));
      head.quaternion.copy(rest.head).multiply(q.setFromEuler(e));
    }
    if (neck) {
      e.set(MathUtils.degToRad(-state.pitch * 0.25 + breath * 0.3), MathUtils.degToRad(state.yaw * 0.25), 0);
      neck.quaternion.copy(rest.neck).multiply(q.setFromEuler(e));
    }

    // giro 360°: inércia e volta para a frente
    if (!state.dragging) {
      state.spinVel *= Math.pow(0.04, dt);
      state.spin += state.spinVel;
      if (Math.abs(state.spinVel) < 0.01) {
        const target = Math.round(state.spin / (Math.PI * 2)) * Math.PI * 2;
        state.spin = damp(state.spin, target, 2.2, dt);
      }
    }
    spin.rotation.y = state.spin;
    spin.position.y = Math.sin(state.t * 1.6) * 0.002;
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
