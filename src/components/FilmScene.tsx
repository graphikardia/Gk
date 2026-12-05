"use client";

import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import { live } from "./Shell";

const vert = /* glsl */ `
uniform float uBend; uniform float uTime; uniform float uWave;
varying vec2 vUv;
void main(){
  vUv = uv;
  vec3 p = position;
  // film curls slightly, and ripples with scroll velocity
  p.z += sin(uv.y*3.14159)*uBend + sin(uv.x*6.0 + uTime*2.0)*uWave;
  gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.0);
}`;

const frag = /* glsl */ `
uniform sampler2D uTex; uniform float uTime; uniform float uDim; uniform float uSeed;
varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
void main(){
  // film base: picture area inset between two sprocket rails
  float rail = 0.12;
  vec2 uv = vUv;
  vec3 base = vec3(0.07,0.055,0.04);
  vec3 col = base;
  bool inPic = uv.x > rail && uv.x < 1.0-rail && uv.y > 0.03 && uv.y < 0.97;
  if (inPic) {
    vec2 puv = vec2((uv.x-rail)/(1.0-2.0*rail), (uv.y-0.03)/0.94);
    vec3 img = texture2D(uTex, puv).rgb;
    // warm tungsten grade
    img = pow(img, vec3(0.95));
    img *= vec3(1.08, 0.98, 0.86);
    float vig = smoothstep(0.85, 0.2, length(puv-0.5));
    col = img * mix(0.6, 1.0, vig);
  } else {
    // sprocket holes
    float holes = step(0.5, fract(uv.y*14.0 + 0.25));
    float inRailL = step(0.03, uv.x)*step(uv.x, rail-0.03);
    float inRailR = step(1.0-rail+0.03, uv.x)*step(uv.x, 0.97);
    float hole = (inRailL+inRailR)*holes;
    col = mix(base, vec3(0.96,0.92,0.84), hole*0.92);
  }
  float g = hash(uv*vec2(640.0,360.0) + fract(uTime*24.0)+uSeed);
  col += (g-0.5)*0.08;
  col *= uDim;
  gl_FragColor = vec4(col, 1.0);
}`;

function Frames({ posters }: { posters: string[] }) {
  const group = useRef<THREE.Group>(null!);
  const textures = useLoader(THREE.TextureLoader, posters);
  textures.forEach((t) => (t.colorSpace = THREE.SRGBColorSpace));
  const { size } = useThree();
  const mobile = size.width < 900;
  const count = textures.length;
  const mats = useMemo(
    () =>
      textures.map(
        (tex, i) =>
          new THREE.ShaderMaterial({
            vertexShader: vert,
            fragmentShader: frag,
            side: THREE.DoubleSide,
            uniforms: {
              uTex: { value: tex },
              uTime: { value: 0 },
              uBend: { value: 0.08 },
              uWave: { value: 0 },
              uDim: { value: 1 },
              uSeed: { value: i * 1.7 },
            },
          })
      ),
    [textures]
  );
  const geo = useMemo(() => new THREE.PlaneGeometry(1.15, 1.75, 16, 24), []);
  const R = mobile ? 2.4 : 2.7;
  const spin = useRef(0);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const v = Math.max(-60, Math.min(60, live.velocity));
    spin.current += dt * 0.12 + v * 0.0009;
    const g = group.current;
    g.rotation.y = spin.current;
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, -0.18 + live.my * 0.12, 0.05);
    g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, 0.16 + live.mx * 0.08, 0.05);
    g.position.x = THREE.MathUtils.lerp(g.position.x, mobile ? 0.4 : 2.1, 0.05);
    g.position.y = THREE.MathUtils.lerp(g.position.y, (mobile ? 0.2 : -0.2) + live.progress * 14, 0.1);
    const camZ = state.camera.position;
    mats.forEach((m, i) => {
      m.uniforms.uTime.value = t;
      m.uniforms.uWave.value = THREE.MathUtils.lerp(m.uniforms.uWave.value, v * 0.004, 0.1);
      // frames on the far side of the helix fall into shadow
      const child = g.children[i];
      const wp = new THREE.Vector3();
      child.getWorldPosition(wp);
      m.uniforms.uDim.value = THREE.MathUtils.clamp(0.25 + (wp.z + R) / (2 * R), 0.25, 1.05) * (wp.distanceTo(camZ) < 4 ? 1.05 : 1);
    });
  });

  return (
    <group ref={group}>
      {mats.map((m, i) => {
        const a = (i / count) * Math.PI * 2;
        const y = (i - count / 2) * 0.17;
        return (
          <mesh
            key={i}
            geometry={geo}
            material={m}
            position={[Math.sin(a) * R, y, Math.cos(a) * R]}
            rotation={[0, a, 0]}
          />
        );
      })}
    </group>
  );
}

export default function FilmScene({ posters }: { posters: string[] }) {
  return (
    <Canvas dpr={[1, 1.75]} camera={{ position: [0, 0.4, 8.2], fov: 35 }} gl={{ antialias: true, alpha: true }}>
      <Suspense fallback={null}>
        {posters.length > 0 && <Frames posters={posters} />}
      </Suspense>
    </Canvas>
  );
}
