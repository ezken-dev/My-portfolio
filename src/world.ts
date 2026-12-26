import * as THREE from 'three';
import { createDoor } from './door';
import { sound } from './sound';
import { ball, helix, hero, load, N, planet, Shape, wave } from './shapes';

// base, drift, drift amount, light from the left, light from the right, white light
const LOOKS: Record<string, [string, string, number, string, string, number]> = {
  noir: ['#070608', '#3a0815', 0.95, '#3f6bff', '#ff2447', 0.75],
  news: ['#f3f1ec', '#e6d9d6', 0.8, '#9db4ff', '#ff8a96', 1.15],
  paper: ['#f6f1e7', '#ffc9a6', 0.62, '#fff3e4', '#ffb48a', 1.2],
  signal: ['#040706', '#0f4a31', 0.8, '#48ffb0', '#ff2a3d', 1.3],
  neon: ['#0b0713', '#5c1d5a', 0.85, '#ff4fc3', '#ffa02e', 0.95],
  cinema: ['#050817', '#1c2f9e', 0.85, '#4f7dff', '#ff2a4b', 0.95],
  red: ['#c40f38', '#ff4a63', 0.7, '#ffd9df', '#ffffff', 1.2]
};
const lin = (c: string) => new THREE.Color(c);
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const FOV = 28;

export interface World {
  start(): void;
  ready: Promise<unknown>;
  /** 0 to 1: how far the ring of the opening has closed. False until it can be seen. */
  fill(p: number): boolean;
  /** Through the ring, into the page. */
  dive(): void;
  tint(c: string | null): void;
  /** Hold one object in front of the page, whatever the scroll position. */
  focus(f: { el: HTMLElement; shape: string; look: string } | null): void;
  nudge(): void;
  /** The held object flies off; the next one grows in its place. */
  launch(): void;
  destroy(): void;
}

/** Two layers: a slow coloured sky under the page's big type, and the beads (with the portrait) above it. */
export function createWorld(sky: HTMLCanvasElement, canvas: HTMLCanvasElement, reduced: boolean): World | null {
  let back: THREE.WebGLRenderer, gl: THREE.WebGLRenderer;
  try {
    back = new THREE.WebGLRenderer({ canvas: sky, antialias: false });
    gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  const small = innerWidth < 800, count = small ? 5200 : N, fat = small ? 1.5 : 1;

  // ---- sky
  const flat = new THREE.Scene(), eye = new THREE.Camera();
  const u = {
    uT: { value: 0 }, uP: { value: 1 }, uA: { value: 1 }, uM: { value: new THREE.Vector2(0.5, 0.5) }, uW: { value: 9 },
    a0: { value: lin(LOOKS.noir[0]) }, a1: { value: lin(LOOKS.noir[1]) }, ak: { value: 0.95 },
    b0: { value: lin(LOOKS.noir[0]) }, b1: { value: lin(LOOKS.noir[1]) }, bk: { value: 0.95 }
  };
  flat.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `varying vec2 v;uniform float uT,uP,uA,ak,bk,uW;uniform vec2 uM;uniform vec3 a0,a1,b0,b1;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      float f(vec2 p){return n(p)*.6+n(p*2.1+7.)*.28+n(p*4.3+3.)*.12;}
      void main(){vec2 p=vec2(v.x*uA,v.y);
        float w=f(p*1.4+vec2(uT*.05,-uT*.04)+f(p*1.1-uT*.03)*1.6);
        float g=smoothstep(.36,.86,w)*smoothstep(-.1,1.1,v.y+.35*(v.x-.4))+.2*exp(-5.*distance(p,vec2(uM.x*uA,uM.y)));
        vec3 A=mix(a0,a1,g*ak),B=mix(b0,b1,g*bk);
        float e=v.y*.55+f(p*3.)*.6,m=1.-smoothstep(uP*1.5-.28,uP*1.5-.2,e);
        gl_FragColor=vec4(mix(A,B,uP>=1.?1.:m),1.);
        float o=distance(p,vec2(uA*.5,.5)),y=max(0.,1.-uW/1.5);gl_FragColor.rgb+=vec3(.6,.012,.05)*y*y*(.5*exp(-pow((o-uW)*(8.-uW*3.),2.))+.3*y*exp(-3.*o));
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(h(gl_FragCoord.xy+floor(uT*20.))-.5)*.022;
      }`
  })));

  // ---- beads
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  cam.position.z = 1 / Math.tan((FOV * Math.PI) / 360); // the page's half height is 1 here
  const pos = new Float32Array(count * 3), vel = new Float32Array(count * 3), colr = new Float32Array(count * 3), nor = new Float32Array(count * 3);
  const wait = new Float32Array(count), stiff = new Float32Array(count), size = new Float32Array(count), own = new Float32Array(count), loose = new Float32Array(count);
  const seed = ball();
  for (let i = 0; i < count; i++) { stiff[i] = 14 + Math.random() * 20; size[i] = own[i] = 0.8 + Math.random() * 0.36; loose[i] = 1.6 + Math.random() ** 3 * 8; }
  colr.set(seed.c.subarray(0, count * 3)); nor.set(seed.n.subarray(0, count * 3));
  const geo = new THREE.BufferGeometry();
  const at = (a: Float32Array, k: number) => new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', at(pos, 3)); geo.setAttribute('aC', at(colr, 3)); geo.setAttribute('aN', at(nor, 3)); geo.setAttribute('aS', at(size, 1));
  const b = {
    uR: { value: seed.r * fat }, uPx: { value: 1 }, uG: { value: 1 }, uL: { value: lin(LOOKS.noir[3]) }, uRt: { value: lin(LOOKS.noir[4]) }, uK: { value: 0.75 }, uBg: { value: lin(LOOKS.noir[0]) }, uFog: { value: 0 }
  };
  const beads = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: b, alphaToCoverage: true,
    vertexShader: `attribute vec3 aC,aN;attribute float aS;uniform float uR,uPx,uG;varying vec3 vC,vN;varying float vZ,vP;
      void main(){vC=aC;vN=normalize(mat3(modelViewMatrix)*aN);vec4 m=modelViewMatrix*vec4(position,1.);vZ=-m.z;
      gl_Position=projectionMatrix*m;gl_PointSize=clamp(2.*uR*aS*uG*projectionMatrix[1][1]*uPx/-m.z,1.4,90.);vP=gl_PointSize;}`,
    fragmentShader: `varying vec3 vC,vN;varying float vZ,vP;uniform vec3 uL,uRt,uBg;uniform float uK,uFog;
      void main(){vec2 q=gl_PointCoord*2.-1.;q.y=-q.y;float r=dot(q,q);if(r>1.&&vP>3.)discard;r=min(r,1.);
        vec3 n=vec3(q,sqrt(1.-r)),s=normalize(vN);s=s.z<0.?normalize(vec3(s.xy,-s.z*.2)):s;vec3 m=normalize(n*.62+s*.75);
        float k=pow(max(dot(m,normalize(vec3(-.25,.75,.7)))*.62+.38,0.),1.6);
        float l=pow(max(dot(m,normalize(vec3(-.95,.12,.18))),0.),1.35),t=pow(max(dot(m,normalize(vec3(.95,.05,.16))),0.),1.35);
        vec3 c=vC*(.16+k*uK*1.25)+(vC*.75+.14)*(uL*l*.95+uRt*t*.95);
        c+=pow(max(dot(n,normalize(vec3(-.3,.62,.72))),0.),42.)*(.35*uK+.12);
        c*=mix(.5,1.,smoothstep(-.35,.45,vN.z));
        c=mix(c,uBg,uFog*smoothstep(3.6,6.2,vZ));
        float a=1.-smoothstep(1.-fwidth(r)*1.4,1.,r);
        gl_FragColor=vec4(c,mix(1.,a,smoothstep(2.5,6.,vP)));
        #include <colorspace_fragment>
      }`
  }));
  beads.frustumCulled = false; beads.visible = false; scene.add(beads);
  let door: ReturnType<typeof createDoor> | null = createDoor(small, reduced);

  // ---- portrait: lit a little more on the side the pointer is on
  const tex = new THREE.TextureLoader();
  const pu = { map: { value: null as THREE.Texture | null }, uO: { value: 0 }, uX: { value: 0 } };
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: pu, transparent: true,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v;uniform sampler2D map;uniform float uO,uX;void main(){vec4 c=texture2D(map,v);
      float s=(v.x-.5)*2.;c.rgb*=1.+.45*max(0.,s*uX);c.a*=smoothstep(0.,.2,v.y)*uO;if(c.a<.02)discard;gl_FragColor=c;
      #include <colorspace_fragment>
    }`
  }));
  face.visible = false; scene.add(face);
  const portrait = tex.loadAsync('/media/me.webp').then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; pu.map.value = t; face.visible = true; });

  const shapes: Record<string, Shape> = { ball: seed, white: ball([0.95, 0.92, 0.93]), wave, planet, helix, hero };
  // The ground can wait; the first screen only needs the portrait.
  const more = () => Promise.allSettled(([
    ['chuchu', { r: 0.0166, sway: 0.32, yaw: -0.12, tilt: 0.05 }],
    ['radio', { r: 0.0094, lift: 3.2, sway: 0.4, yaw: 0.35, tilt: 0.08 }],
    ['car', { r: 0.0108, spin: 0.35, tilt: 0.2 }],
    ['camera', { r: 0.012, sway: 0.55, yaw: -0.5, tilt: 0.12 }],
    ['phone', { r: 0.0115, sway: 0.5, yaw: -0.35, tilt: 0.08 }],
    ['pad', { r: 0.0125, sway: 0.4, yaw: 0.2, tilt: 0.5 }],
    ['site', { r: 0.0125, sway: 0.45, yaw: 0.35, tilt: 0.08 }],
    ['ask', { r: 0.0115, sway: 0.6 }],
    ['plane', { r: 0.011, sway: 0.18, yaw: 0.5, tilt: 0.28 }]
  ] as [string, Partial<Shape>][]).map(async ([n, o]) => { shapes[n] = await load(n, o); }));

  let cur = seed, name = 'ball', look = 'noir', want: string | null = null, live = false, dead = false, raf = 0;
  let W = 1, H = 1, last = performance.now(), spin = 0, pull = 1;
  const mouse = new THREE.Vector2(9, 9), soft = new THREE.Vector2(), rest = new THREE.Vector2(), v3 = new THREE.Vector3();
  const place = { x: 0, y: 0, s: 0.0001 }, turn = { yaw: 0, tilt: 0 };
  let zones: { el: HTMLElement; anchors: HTMLElement[] }[] = [], held: { el: HTMLElement; shape: string; look: string } | null = null;
  let beat = 0, hop = 0, hopV = 0, fled = -1;
  let nameBall: HTMLElement | null = null, faceBox: HTMLElement | null = null;
  const tl = lin(LOOKS.noir[3]), tr = lin(LOOKS.noir[4]), tb = lin(LOOKS.noir[0]);
  let tk = 0.75;

  const collect = () => {
    zones = [...document.querySelectorAll<HTMLElement>('[data-zone]')].map((el) => ({
      el, anchors: [...el.querySelectorAll<HTMLElement>('[data-anchor]')]
    }));
    nameBall = document.querySelector('[data-ball]'); faceBox = document.querySelector('[data-face]');
  };
  const resize = () => {
    W = innerWidth; H = canvas.clientHeight || innerHeight;
    const d = Math.min(devicePixelRatio, small ? 2 : 1.75);
    gl.setPixelRatio(d); gl.setSize(W, H, false); back.setPixelRatio(small ? 0.6 : 0.5); back.setSize(W, H, false);
    cam.aspect = W / H; cam.updateProjectionMatrix(); u.uA.value = W / H; b.uPx.value = (H * d) / 2;
  };
  const dot = { x: 0, y: 0, r: 0.1 }; // the hero's ball, in the portrait's own units
  const findDot = () => {
    const f = faceBox!.getBoundingClientRect(), q = nameBall!.getBoundingClientRect(), s = Math.min(f.width, f.height) / 2;
    dot.x = (q.x + q.width / 2 - f.x - f.width / 2) / s; dot.y = -(q.y + q.height / 2 - f.y - f.height / 2) / s; dot.r = q.width / 2 / s;
  };

  const become = (n: string) => {
    if (n === name || !shapes[n]) return;
    name = n; cur = shapes[n];
    for (let i = 0; i < count; i++) wait[i] = (cur.p[i * 3] + 1) * 0.16 + Math.random() * 0.22;
  };
  const setLook = (n: string) => {
    if (n === look) return;
    if (u.uP.value > 0.4) { u.a0.value.copy(u.b0.value); u.a1.value.copy(u.b1.value); u.ak.value = u.bk.value; u.uP.value = 0; }
    const L = LOOKS[n]; look = n;
    u.b0.value.set(L[0]); u.b1.value.set(want && n === 'neon' ? want : L[1]); u.bk.value = L[2];
    tl.set(L[3]); tr.set(want && n === 'neon' ? want : L[4]); tk = L[5]; tb.set(L[0]);
    document.body.dataset.look = n;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', L[0]);
  };

  let started = false;
  function step(dt: number, time: number) {
    const { p, c, n } = cur, sw = Math.sin(time * 0.35), cw = Math.cos(time * 0.35);
    const mx = v3.x, my = v3.y, near = 0.055, damp = Math.exp(-dt * 7.6), soak = 1 - Math.exp(-dt * 3.4);
    for (let i = 0; i < count; i++) {
      const j = i * 3;
      if (wait[i] > 0) { wait[i] -= dt; vel[j] *= 0.96; vel[j + 1] *= 0.96; vel[j + 2] *= 0.96; }
      else {
        let x = p[j], y = p[j + 1], z = p[j + 2];
        let big = 1;
        if (cur.orbit && i >= cur.orbit) { x = dot.x + x * dot.r; y = dot.y + y * dot.r; z = z * dot.r + 0.04; }
        else if (cur.orbit) { big = loose[i]; const q = x * cw - z * sw; z = x * sw + z * cw; x = q; y += x * 0.18 - z * 0.24 - 0.06 + Math.sin(time * 0.8 + i) * 0.02; }
        else if (cur.wave) y += Math.sin(x * 3.2 + time * 0.7) * 0.06 + Math.cos(z * 4.1 - time * 0.55 + x) * 0.07;
        const dx = x - pos[j], dy = y - pos[j + 1], dz = z - pos[j + 2], k = stiff[i], w = k * 0.55;
        // A little sideways pull makes the beads curl into place instead of flying straight.
        vel[j] += (k * dx + w * (dz * 0.9 - dy * 0.35)) * dt;
        vel[j + 1] += (k * dy + w * dx * 0.35) * dt;
        vel[j + 2] += (k * dz - w * dx * 0.9) * dt;
        size[i] += (own[i] * big - size[i]) * soak; colr[j] += (c[j] - colr[j]) * soak; colr[j + 1] += (c[j + 1] - colr[j + 1]) * soak; colr[j + 2] += (c[j + 2] - colr[j + 2]) * soak;
        nor[j] += (n[j] - nor[j]) * soak; nor[j + 1] += (n[j + 1] - nor[j + 1]) * soak; nor[j + 2] += (n[j + 2] - nor[j + 2]) * soak;
      }
      if (live) {
        const ax = pos[j] - mx, ay = pos[j + 1] - my, d = ax * ax + ay * ay;
        if (d < near) { const f = (1 - d / near) * 26 * dt; const l = Math.sqrt(d) + 0.02; vel[j] += (ax / l) * f; vel[j + 1] += (ay / l) * f; vel[j + 2] += f * 0.8; }
      }
      vel[j] *= damp; vel[j + 1] *= damp; vel[j + 2] *= damp;
      pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt;
    }
  }
  function still() {
    pos.set(cur.p.subarray(0, count * 3));
    if (cur.orbit) for (let i = 0; i < count; i++) { const j = i * 3, big = i < cur.orbit; size[i] = own[i] * (big ? loose[i] : 1); if (big) pos[j + 1] += pos[j] * 0.18 - pos[j + 2] * 0.24 - 0.06; if (!big) { pos[j] = dot.x + pos[j] * dot.r; pos[j + 1] = dot.y + pos[j + 1] * dot.r; pos[j + 2] *= dot.r; } }
    else size.set(own);
    colr.set(cur.c.subarray(0, count * 3)); nor.set(cur.n.subarray(0, count * 3)); }

  function frame(now: number) {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, (now - last) / 1000), time = reduced ? 0 : now / 1000; last = now;
    const k = 1 - Math.exp(-dt * 5.5);
    soft.lerp(live ? mouse : rest, k * 0.7);

    // Which part of the page are we in?
    let box: DOMRect | null = null, seen = 0;
    if (started) {
      let z = zones[0];
      for (const q of zones) if (q.el.getBoundingClientRect().top < H * 0.55) z = q;
      const lit = (l = 'noir') => setLook(l === 'noir' && document.body.classList.contains('light') ? 'news' : l);
      if (held) { lit(held.look); if (fled < 0) become(held.shape); box = held.el.getBoundingClientRect(); }
      else if (z) {
        lit(z.el.dataset.look); become(z.el.dataset.zone!);
        for (const a of z.anchors) { const r = a.getBoundingClientRect(); if (!box || Math.abs(r.y + r.height / 2 - H / 2) < Math.abs(box.y + box.height / 2 - H / 2)) box = r; }
        const e = z.el.getBoundingClientRect(); seen = clamp((H - e.top) / (e.height + H));
      }
    }
    const s = box ? Math.min(box.width / (cur.w || 1), box.height / (cur.h || 1)) / H : small ? 0.24 : 0.3;
    const x = box ? ((box.x + box.width / 2) / W * 2 - 1) * cam.aspect : 0, y = box ? 1 - (box.y + box.height / 2) / H * 2 : 0;
    // The hero must sit exactly on the name; everything else trails the page a little.
    pull += ((name === 'hero' ? 1 : 0) - pull) * k * 0.6;
    const g = reduced ? 1 : Math.max(k * 1.5, pull > 0.93 ? 1 : 0);
    place.x += (x - place.x) * g; place.y += (y - place.y) * g; place.s += (s - place.s) * (reduced ? 1 : pull > 0.93 ? 1 : k * 0.8);

    const o = cur;
    spin = o.spin ? spin + dt * o.spin * (reduced ? 0 : 1) : spin + (Math.round(spin / 6.28318) * 6.28318 - spin) * k;
    const calm = name === 'hero' || o.wave ? 0 : 1;
    turn.yaw += ((o.yaw || 0) + (Math.sin(time * 0.55) * (o.sway || 0) + soft.x * 0.35) * calm + (o.scroll || 0) * seen - turn.yaw) * k;
    turn.tilt += ((o.tilt || 0) - soft.y * 0.18 * calm - turn.tilt) * k;
    beads.position.set(place.x, place.y, 0); beads.scale.setScalar(Math.max(place.s * (1 + hop + beat * 0.07), 1e-4));
    beat += (sound.level() - beat) * k * 2.4; hopV += (-hop * 260 - hopV * 15) * dt; hop += hopV * dt;
    u.uW.value += dt * 1.25;
    if (fled >= 0) {
      fled += dt / 1.15;
      const q = Math.max(0, fled - 0.18) / 0.82, f = q * q * q - Math.sin(Math.min(1, fled / 0.3) * Math.PI) * 0.03; // leans back, then goes
      beads.position.x += f * (cam.aspect + 1.6); beads.position.y += f * 1.5; beads.position.z += f * 1.2;
      if (fled >= 1) { fled = -1; place.s = 1e-4; if (held && shapes[held.shape]) { name = held.shape; cur = shapes[name]; wait.fill(0); vel.fill(0); still(); } }
    } beads.rotation.set(turn.tilt, spin + turn.yaw, 0); beads.updateMatrixWorld();
    if (o.orbit) findDot();
    b.uR.value += (o.r * fat * (o.orbit ? dot.r : 1) - b.uR.value) * k; b.uG.value = place.s * (1 + beat * 0.55); b.uFog.value += ((o.wave || name === 'helix' ? 1 : 0) - b.uFog.value) * k;
    b.uL.value.lerp(tl, k * 0.5); b.uRt.value.lerp(tr, k * 0.5); b.uBg.value.lerp(tb, k * 0.5); b.uK.value += (tk - b.uK.value) * k * 0.5;

    if (live) { v3.set(soft.x, soft.y, 0.5).unproject(cam).sub(cam.position); v3.multiplyScalar(-cam.position.z / v3.z).add(cam.position); beads.worldToLocal(v3); } else v3.set(9, 9, 0);
    if (reduced) still(); else if (started) step(dt, time);
    for (const a of ['position', 'aC', 'aN', 'aS']) geo.attributes[a].needsUpdate = true;

    if (faceBox && face.visible) {
      const f = faceBox.getBoundingClientRect(), on = started && !held && f.bottom > 0;
      pu.uO.value += ((on ? clamp(f.bottom / H * 2.2 - 0.35) : 0) - pu.uO.value) * k * 0.7; pu.uX.value = soft.x;
      face.position.set(((f.x + f.width / 2) / W * 2 - 1) * cam.aspect + soft.x * 0.012, 1 - (f.y + f.height / 2) / H * 2 - (1 - pu.uO.value) * 0.16, 0);
      face.scale.set(f.width / H, f.height / H, 1); face.rotation.y = soft.x * 0.05;
    }
    if (u.uP.value < 1) u.uP.value = reduced ? 1 : Math.min(1, u.uP.value + dt / 1.15);
    u.uT.value = time; u.uM.value.set(soft.x / 2 + 0.5, soft.y / 2 + 0.5);
    back.render(flat, eye); gl.render(scene, cam);
    if (door) {
      const before = door.opened; door.tick(dt, time, b.uPx.value); if (!before && door.opened) u.uW.value = 0;
      gl.autoClear = false; gl.render(door.scene, cam); gl.autoClear = true;
      if (door.done || (reduced && started)) { door.destroy(); door = null; }
    }
  }

  const move = (e: PointerEvent) => { mouse.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); live = e.pointerType !== 'touch' && !reduced; };
  const lost = () => { canvas.style.display = 'none'; };
  addEventListener('pointermove', move, { passive: true }); addEventListener('resize', resize); canvas.addEventListener('webglcontextlost', lost);
  collect(); resize(); raf = requestAnimationFrame(frame);

  return {
    ready: portrait,
    fill(p) { return !door || door.fill(p); },
    dive() { door?.dive(); },
    start() {
      collect(); started = true; pull = 1; beads.visible = true;
      for (let i = 0; i < count; i++) { const j = i * 3, a = Math.random() * 6.283, r = 1.4 + Math.random() * 4; pos[j] = Math.cos(a) * r * 1.4; pos[j + 1] = Math.sin(a) * r; pos[j + 2] = -Math.random() * 9; } // the beads come in from the edges as the ring leaves
      document.body.dataset.look = look; void more(); },
    tint(c) { want = c; if (look === 'neon') { u.b1.value.set(c || LOOKS.neon[1]); tr.set(c || LOOKS.neon[4]); } },
    focus(f) { held = f; },
    nudge() { if (!reduced) hopV += 0.55; },
    launch() { if (!reduced) fled = 0; },
    destroy() {
      dead = true; door?.destroy(); cancelAnimationFrame(raf); removeEventListener('pointermove', move); removeEventListener('resize', resize);
      geo.dispose(); gl.dispose(); back.dispose();
    }
  };
}
