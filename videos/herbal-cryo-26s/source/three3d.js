// 3D product + props for the Herbal Cryo ad. Exposes window.R3 with render() and project().
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const U = 150; // photo px per world unit (bottle body radius = 1)
const loader = new THREE.TextureLoader();
const loadTex = url => new Promise(r => loader.load(url, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; r(t); }));

function mkRenderer(w, h) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true });
  r.setPixelRatio(1); r.setSize(w, h, false);
  r.setClearColor(0x000000, 0);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NoToneMapping;
  return r;
}

// ---- glass shader (fresnel + fake studio softboxes), premultiplied-friendly ----
function glassMat({ tint = [1, 1, 1], baseA = 0.04, rimA = 0.55, specA = 0.85, side = THREE.DoubleSide } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side,
    uniforms: { tint: { value: new THREE.Color(...tint) }, baseA: { value: baseA }, rimA: { value: rimA }, specA: { value: specA } },
    vertexShader: `varying vec3 vWN; varying vec3 vV;
      void main(){ vec4 wp = modelMatrix*vec4(position,1.0); vWN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `uniform vec3 tint; uniform float baseA, rimA, specA; varying vec3 vWN; varying vec3 vV;
      void main(){ vec3 n = normalize(vWN); if(!gl_FrontFacing) n = -n; vec3 v = normalize(vV);
        float f = pow(1.0 - clamp(abs(dot(n,v)),0.0,1.0), 2.2);
        vec3 r = reflect(-v, n); float az = atan(r.x, r.z); float el = r.y;
        float b1 = smoothstep(0.22,0.06,abs(az-0.85))*smoothstep(-0.35,0.0,el)*smoothstep(0.95,0.6,el);
        float b2 = smoothstep(0.14,0.03,abs(az+1.05))*smoothstep(-0.25,0.05,el)*smoothstep(0.85,0.5,el);
        float tp = smoothstep(0.7,0.95,el);
        float s = max(b1, b2*0.75) + tp*0.5;
        float a = clamp(baseA + f*rimA + s*specA, 0.0, 1.0);
        vec3 col = mix(tint, vec3(1.0), clamp(f*0.7 + s, 0.0, 1.0));
        gl_FragColor = vec4(col, a); }`
  });
}

const KIND = {};
let RP, RS, envP, envS;

async function build() {
  RP = mkRenderer(1024, 1280); RS = mkRenderer(384, 384);
  const pm = new THREE.PMREMGenerator(RP); envP = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const pm2 = new THREE.PMREMGenerator(RS); envS = pm2.fromScene(new RoomEnvironment(), 0.04).texture;

  const [front, side, label] = await Promise.all(['assets/box_front.png', 'assets/box_side.png', 'assets/bottle_label.png'].map(loadTex));

  // ---------- bottle ----------
  const bottle = new THREE.Group();
  const Y = py => (1184 - py) / U;
  const prof = [[0, 0], [0.6, 0], [0.84, 0.03], [0.96, 0.11], [1.0, 0.28], [1.0, 3.12], [0.98, 3.3], [0.9, 3.46], [0.76, 3.6], [0.66, 3.68], [0.64, 3.75], [0.64, 4.2], [0, 4.2]].map(([r, y]) => new THREE.Vector2(r, y));
  const glass = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#5a2203'), roughness: 0.38, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.25, envMap: envP, envMapIntensity: 0.7, sheen: 0.12, sheenColor: new THREE.Color('#ff9a40'), sheenRoughness: 0.5 });
  bottle.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 128), glass));
  // printed label (thin shell on the front arc)
  const A = THREE.MathUtils.degToRad(62);
  const ly0 = Y(1128), ly1 = Y(672);
  const lab = new THREE.Mesh(new THREE.CylinderGeometry(1.004, 1.004, ly1 - ly0, 128, 1, true, -A, 2 * A),
    new THREE.MeshStandardMaterial({ map: label, transparent: true, roughness: 0.55, metalness: 0, envMap: envP, envMapIntensity: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }));
  lab.position.y = (ly0 + ly1) / 2; bottle.add(lab);
  // ribbed black collar
  const black = new THREE.MeshPhysicalMaterial({ color: 0x0d0f10, roughness: 0.32, clearcoat: 0.4, envMap: envP, envMapIntensity: 1.2 });
  const cg = new THREE.CylinderGeometry(0.75, 0.75, Y(410) - Y(548), 180, 8, false);
  const pos = cg.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i); const r = Math.hypot(x, z);
    if (r > 0.5 && Math.abs(y) < (Y(410) - Y(548)) / 2 - 0.001) { const a = Math.atan2(z, x); const k = 1 + 0.018 * Math.sign(Math.sin(a * 60)); pos.setX(i, x * k); pos.setZ(i, z * k); }
  }
  cg.computeVertexNormals();
  const collar = new THREE.Mesh(cg, black); collar.position.y = (Y(410) + Y(548)) / 2; bottle.add(collar);
  const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.77, 0.77, 0.12, 96), black); lip.position.y = Y(553); bottle.add(lip);
  const ctop = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.74, 0.1, 96), black); ctop.position.y = Y(405); bottle.add(ctop);
  // actuator + nozzle
  const act = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, Y(185) - Y(400), 64), black); act.position.y = (Y(185) + Y(400)) / 2; bottle.add(act);
  const actTop = new THREE.Mesh(new THREE.SphereGeometry(0.42, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), black); actTop.scale.y = 0.25; actTop.position.y = Y(185); bottle.add(actTop);
  const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 32), new THREE.MeshStandardMaterial({ color: 0xbfc5c9, roughness: 0.4, metalness: 0.2 }));
  noz.rotation.x = Math.PI / 2; noz.position.set(-0.11, Y(192), 0.42); bottle.add(noz);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.03, 24), new THREE.MeshBasicMaterial({ color: 0x111111 })); hole.position.set(-0.11, Y(192), 0.452); bottle.add(hole);
  // clear overcap
  const capProf = [[0.67, Y(405)], [0.67, Y(165)], [0.64, Y(150)], [0.55, Y(142)], [0, Y(140)]].map(([r, y]) => new THREE.Vector2(r, y));
  const cap = new THREE.Mesh(new THREE.LatheGeometry(capProf, 96), glassMat({ tint: [0.92, 0.96, 1], baseA: 0.05, rimA: 0.6, specA: 0.9 }));
  cap.renderOrder = 2; bottle.add(cap);
  KIND.bottle = { obj: bottle, R: RP, env: envP, ref: Y(140), anchor: new THREE.Vector3(0, Y(140) / 2, 0), camT: new THREE.Vector3(0, Y(140) / 2, 0), FH: Y(140) * 1.1, nozzle: new THREE.Vector3(-0.11, Y(192), 0.47) };

  // ---------- box ----------
  const BW = 366 / U, BH = 1094 / U, BD = BW;
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f6f6, roughness: 0.5, envMap: envP });
  const mSide = new THREE.MeshStandardMaterial({ map: side, roughness: 0.5, envMap: envP });
  const boxMats = [mSide, mSide, white, white, new THREE.MeshStandardMaterial({ map: front, color: 0xe4e4e4, roughness: 0.45, envMap: envP, envMapIntensity: 0.8 }), new THREE.MeshStandardMaterial({ map: front, roughness: 0.5, envMap: envP })];
  const boxG = new RoundedBoxGeometry(BW, BH, BD, 3, 0.03);
  // RoundedBoxGeometry has groups like BoxGeometry
  const box = new THREE.Mesh(boxG, boxMats);
  const teal = new THREE.Mesh(new THREE.BoxGeometry(BW * 1.002, 0.025, BD * 1.002), new THREE.MeshStandardMaterial({ color: 0x2aa0aa, roughness: 0.5 }));
  teal.position.y = BH / 2 - 0.012;
  const boxG2 = new THREE.Group(); boxG2.add(box, teal);
  // pack = box behind-left + bottle front-right
  const pack = new THREE.Group();
  const b2 = bottle.clone(); pack.add(b2);
  boxG2.position.set(-2.2, BH / 2 + 0.06, -1.5); boxG2.rotation.y = 0.2; pack.add(boxG2);
  const packCx = (-2.2 - BW * 0.55 + 1.0) / 2;
  KIND.pack = { obj: pack, R: RP, env: envP, ref: 7.35, anchor: new THREE.Vector3(packCx, 3.62, 0), camT: new THREE.Vector3(packCx, 3.62, 0), FH: 8.3 };

  // ---------- plate ----------
  const plate = new THREE.Group();
  const pprof = [[0, 0.02], [0.62, 0.02], [0.66, 0.0], [0.7, 0.05], [0.95, 0.12], [1.0, 0.15], [0.99, 0.17], [0.93, 0.15], [0.7, 0.085], [0.0, 0.08]].map(([r, y]) => new THREE.Vector2(r, y));
  plate.add(new THREE.Mesh(new THREE.LatheGeometry(pprof, 128), new THREE.MeshPhysicalMaterial({ color: 0xf3f0ea, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1, envMap: envP, side: THREE.DoubleSide })));
  KIND.plate = { obj: plate, R: RP, env: envP, ref: 2.0, anchor: new THREE.Vector3(0, 0.08, 0), camT: new THREE.Vector3(0, 0.08, 0), FH: 2.0 / 0.8 * 1.05 };

  // ---------- dome (cloche) ----------
  const dome = new THREE.Group();
  const dg = new THREE.SphereGeometry(1, 96, 48, 0, Math.PI * 2, 0, Math.PI / 2);
  const dm = new THREE.Mesh(dg, glassMat({ tint: [0.95, 0.97, 1], baseA: 0.03, rimA: 0.7, specA: 0.95 })); dm.scale.set(1, 2.3, 1); dm.renderOrder = 2; dome.add(dm);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 12, 128), glassMat({ baseA: 0.35, rimA: 0.5 })); rim.rotation.x = Math.PI / 2; dome.add(rim);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.13, 32, 16), glassMat({ baseA: 0.25, rimA: 0.7 })); knob.scale.y = 0.6; knob.position.y = 2.36; dome.add(knob);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.08, 24), glassMat({ baseA: 0.3 })); stem.position.y = 2.31; dome.add(stem);
  KIND.dome = { obj: dome, R: RP, env: envP, ref: 2.45, anchor: new THREE.Vector3(0, 0, 0), camT: new THREE.Vector3(0, 1.2, 0), FH: 3.1 };

  // ---------- props ----------
  for (let i = 0; i < 3; i++) {
    const tex = new THREE.CanvasTexture(window.SP.leaf[i]); tex.colorSpace = THREE.SRGBColorSpace;
    const cw = window.SP.leaf[i].width, ch = window.SP.leaf[i].height;
    const h = 2.4, w = h * cw / ch;
    const g = new THREE.PlaneGeometry(w, h, 16, 32); const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), y = p.getY(k);
      p.setZ(k, -0.32 * Math.abs(x) * (1 + 0.2 * i) + 0.12 * (y / h) * (y / h) * 4 + 0.05 * Math.sin(y * 3 + i));
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.5, envMap: envS, envMapIntensity: 0.5, emissive: 0x0a2a08 }));
    KIND['leaf' + i] = { obj: m, R: RS, env: envS, ref: 2.2, anchor: new THREE.Vector3(), camT: new THREE.Vector3(), FH: 3.0, prop: 1.6 };
  }
  for (let i = 0; i < 3; i++) {
    const s = [1, 1.08, 0.94][i];
    const g = new THREE.Group();
    const outer = new THREE.Mesh(new RoundedBoxGeometry(1 * s, 0.94, 1.02 / s, 4, 0.16), glassMat({ tint: [0.7, 0.88, 1.0], baseA: 0.42, rimA: 0.55, specA: 0.95 }));
    const core = new THREE.Mesh(new RoundedBoxGeometry(0.55 * s, 0.5, 0.55 / s, 3, 0.15), glassMat({ tint: [1, 1, 1], baseA: 0.22, rimA: 0.15, specA: 0.2 }));
    core.rotation.set(0.3, 0.5, 0.2); outer.renderOrder = 2; g.add(core, outer);
    KIND['ice' + i] = { obj: g, R: RS, env: envS, ref: 1.0, anchor: new THREE.Vector3(), camT: new THREE.Vector3(), FH: 1.75, prop: 0.62 };
  }
  for (let i = 0; i < 2; i++) {
    const g = new THREE.Group(); const rnd = mulberry(40 + i);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 24), new THREE.MeshStandardMaterial({ color: 0x2a1408, roughness: 0.9 })); core.scale.set(1, 1.9, 1); g.add(core);
    const sg = new THREE.SphereGeometry(1, 20, 12); sg.scale(0.26, 0.09, 0.4); sg.translate(0, 0, 0.32);
    const n = 150; const im = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ roughness: 0.7, envMap: envS, envMapIntensity: 0.35 }), n);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
    for (let k = 0; k < n; k++) {
      const t = k / (n - 1); const y = -1.05 + t * 2.2;
      const R = 0.78 * Math.pow(Math.sin(Math.PI * (0.06 + 0.9 * (1 - t) * 0.92 + 0.04)), 0.75) + 0.08;
      const phi = k * 2.39996;
      e.set(-0.55 - 0.3 * (1 - t), phi + Math.PI / 2 * 0 , 0, 'YXZ'); e.y = Math.PI / 2 - phi;
      q.setFromEuler(e);
      const sc = 0.55 + 0.65 * Math.sin(Math.PI * (0.1 + 0.85 * (1 - t)));
      M.compose(new THREE.Vector3(Math.cos(phi) * R * 0.75, y, Math.sin(phi) * R * 0.75), q, new THREE.Vector3(sc, sc, sc));
      im.setMatrixAt(k, M);
      col.setHSL(0.065 + rnd() * 0.015, 0.6 + rnd() * 0.1, 0.14 + rnd() * 0.08 + 0.05 * t); im.setColorAt(k, col);
    }
    g.add(im);
    KIND['cone' + i] = { obj: g, R: RS, env: envS, ref: 2.4, anchor: new THREE.Vector3(), camT: new THREE.Vector3(), FH: 3.1, prop: 1.15 };
  }
}
function mulberry(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// one scene per renderer, swap content
const sceneP = new THREE.Scene(), sceneS = new THREE.Scene();
function lights(s) {
  s.add(new THREE.HemisphereLight(0xffffff, 0x334455, 0.35));
  const k = new THREE.DirectionalLight(0xffffff, 1.5); k.position.set(-3, 5, 6); s.add(k);
  const rim = new THREE.DirectionalLight(0xdff6ff, 1.3); rim.position.set(5, 3, -4); s.add(rim);
  const f = new THREE.DirectionalLight(0xffffff, 0.25); f.position.set(2, 0, 6); s.add(f);
}
lights(sceneP); lights(sceneS);
const camP = new THREE.PerspectiveCamera(18, 1024 / 1280, 0.1, 200), camS = new THREE.PerspectiveCamera(20, 1, 0.1, 200);
let current = { P: null, S: null };

function setup(name, yaw, pitch, rx, rz) {
  const K = KIND[name]; const isP = K.R === RP; const sc = isP ? sceneP : sceneS; const cam = isP ? camP : camS;
  const key = isP ? 'P' : 'S';
  if (current[key] !== K.obj) { if (current[key]) sc.remove(current[key]); sc.add(K.obj); current[key] = K.obj; sc.environment = K.env; }
  K.obj.rotation.set(rx || 0, 0, rz || 0, 'YXZ'); K.obj.rotation.y = yaw || 0;
  // rotate around the camera target: offset object so camT stays fixed
  K.obj.position.set(0, 0, 0); K.obj.updateMatrixWorld(true);
  const tw = K.camT.clone().applyMatrix4(K.obj.matrixWorld);
  K.obj.position.sub(tw).add(K.camT); K.obj.updateMatrixWorld(true);
  const d = (K.FH / 2) / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const p = pitch || 0;
  cam.position.set(K.camT.x, K.camT.y + Math.sin(p) * d, K.camT.z + Math.cos(p) * d);
  cam.lookAt(K.camT); cam.updateMatrixWorld(true);
  return { K, cam, sc };
}
function projectLocal(K, cam, local) {
  const v = local.clone().applyMatrix4(K.obj.matrixWorld).project(cam);
  return [(v.x + 1) / 2, (1 - v.y) / 2];
}
window.R3 = {
  render(name, yaw, pitch, rx, rz) {
    const { K, cam, sc } = setup(name, yaw, pitch, rx, rz);
    K.R.render(sc, cam);
    const [ax, ay] = projectLocal(K, cam, K.anchor);
    return { canvas: K.R.domElement, FH: K.FH, ref: K.ref, aspect: cam.aspect, ax, ay, prop: K.prop || 1 };
  },
  project(name, yaw, pitch, local) {
    const { K, cam } = setup(name, yaw, pitch);
    const [ax, ay] = projectLocal(K, cam, K.anchor);
    const [u, v] = projectLocal(K, cam, local ? new THREE.Vector3(...local) : K.nozzle);
    return { u, v, ax, ay, FH: K.FH, ref: K.ref, aspect: cam.aspect };
  },
  ready: null,
};
window.R3.ready = (async () => { await window.SPREADY; await build(); })();
