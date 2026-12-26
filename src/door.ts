// The opening: a ring of light that closes as the page loads. Pressed, it draws a breath and opens past you into the first page.
import * as THREE from 'three';

const FALL = 0.62, OPEN = 1.2; // seconds: the breath, and the opening. The hit in the 'burst' sound (sound/cut.py) sits at FALL.
export const ARRIVE = FALL + 0.12; // when the first page starts to appear

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const light = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;

export function createDoor(small: boolean, still: boolean) {
  const scene = new THREE.Scene(), count = small ? 5000 : 11000, R = 0.36;
  const u = { uT: { value: 0 }, uP: { value: 0 }, uF: { value: 0 }, uS: { value: 1 }, uO: { value: 0 }, uA: { value: 0 }, uR: { value: R }, uPx: { value: 1 } };
  const seeds = new Float32Array(count * 4); for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3)); geo.setAttribute('s', new THREE.BufferAttribute(seeds, 4));
  const ring = new THREE.Points(geo, new THREE.ShaderMaterial({
    ...light, uniforms: u,
    vertexShader: `attribute vec4 s;uniform float uT,uP,uF,uS,uO,uA,uR,uPx;varying vec3 vC;
      const vec3 RED=vec3(1.,.04,.13),HOT=vec3(1.,.7,.62);
      float bell(float x){return (x-.5)*abs(x-.5)*4.;}
      void main(){
        float track=step(s.w,.1),m=clamp((uP*1.07-s.x)/.07,0.,1.);m=1.-pow(1.-m,3.); // each light flies in as the ring reaches it
        float a=1.5708-s.x*6.2832,r=uR*(1.+bell(s.y)*.05+.012*sin(a*5.+uT*1.6)+.01*sin(a*3.-uT*2.1));
        float fly=1.-m;a+=fly*(.5+s.z*.7);r+=fly*(.12+s.y*.75);
        r*=uS*(1.+uO*s.z*.9);
        vec3 p=vec3(cos(a)*r,sin(a)*r,bell(s.z)*.03);
        float head=exp(-max(0.,uP-s.x)*22.)*(1.-uF),wave=.5+.5*sin(s.x*12.566-uT*2.6);
        float l=m*(.1+.13*wave+head*.6+uF*.03)*smoothstep(0.,.35,m);
        vC=mix(RED,HOT,clamp(head+pow(wave,6.)*.35,0.,1.))*l;
        if(track>.5&&m<.02){a=1.5708-s.x*6.2832;p=vec3(cos(a)*uR*uS,sin(a)*uR*uS,0.);vC=vec3(.2,.05,.075);} // the way still to go
        vC*=uA;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
        gl_PointSize=clamp((.0055+.013*pow(fract(s.z*37.+s.y*11.),4.))*(1.+uO*1.4)*2.*projectionMatrix[1][1]*uPx/-v.z,1.6,34.);
      }`,
    fragmentShader: `varying vec3 vC;void main(){float d=length(gl_PointCoord*2.-1.),a=max(0.,1.-d);gl_FragColor=vec4(vC*(a*a*1.7+smoothstep(.45,.2,d)*.4),0.);
      #include <colorspace_fragment>
    }`
  }));
  // One soft glow: it rides the tip of the ring, and later fills the opening.
  const gu = { uI: { value: 0 } };
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    ...light, uniforms: gu, vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v;uniform float uI;void main(){float e=max(0.,1.-length(v));gl_FragColor=vec4(vec3(1.,.12,.2)*(pow(e,3.)*.6+pow(e,9.)*.9)*uI,0.);
      #include <colorspace_fragment>
    }`
  }));
  for (const m of [ring, glow]) { m.frustumCulled = false; scene.add(m); }

  let age = 0, dive = -1, open = false;
  return {
    scene,
    /** 0 to 1: how much of the page has loaded. Says whether the ring is on screen yet. */
    fill(p: number) { u.uP.value = p; return age > 0.4; },
    dive() { if (dive < 0) dive = 0; },
    get done() { return dive > FALL + OPEN; },
    get opened() { return open; },
    tick(dt: number, time: number, px: number) {
      age += dt; u.uPx.value = px; u.uT.value = still ? 0 : time % 3000; u.uA.value = still ? 1 : clamp(age / 0.6);
      const p = u.uP.value, a = Math.PI / 2 - p * Math.PI * 2;
      if (p >= 1) u.uF.value += (1 - u.uF.value) * (1 - Math.exp(-dt * 4));
      const f = u.uF.value, beat = still ? 0 : Math.sin(time * 2.2) * 0.5 + 0.5;
      u.uS.value = 1 + 0.018 * beat * f;
      if (dive < 0) {
        glow.position.set(Math.cos(a) * R * (1 - f), Math.sin(a) * R * (1 - f), 0); glow.scale.setScalar(0.2 + 0.75 * f); gu.uI.value = u.uA.value * (0.85 - f * (0.5 - 0.12 * beat));
      } else {
        dive += dt; const g = clamp(dive / FALL), w = Math.max(0, dive - FALL); open = dive >= FALL;
        const o = clamp(w / OPEN), out = Math.pow(o, 1.35);
        u.uS.value = (1 - 0.3 * g * g * (3 - 2 * g)) * (1 + out * 11); u.uO.value = out; u.uA.value = Math.pow(1 - o, 1.4);
        glow.position.set(0, 0, 0); glow.scale.setScalar(0.95 - 0.35 * g + 1.9 * (1 - Math.exp(-w * 4))); gu.uI.value = open ? 0.8 * Math.exp(-w * 4) : 0.4 + 0.4 * g * g;
      }
    },
    destroy() { for (const m of [ring, glow]) { m.geometry.dispose(); m.material.dispose(); } }
  };
}
