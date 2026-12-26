"use client";
/* eslint-disable react-hooks/immutability -- three.js buffers and uniforms are mutated every frame by design */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { heroState, prefersReducedMotion, type OrbShape } from "@/lib/heroState";
import {
  barsPoints,
  cloudPoints,
  createPointGeometry,
  createPointMaterial,
  envelopePoints,
  glowTexture,
  logoPoints,
  serversPoints,
  spherePoints,
} from "./pointMaterial";

const SHAPES: Record<OrbShape, { make: (n: number) => Float32Array; extent: number; amp: number }> = {
  sphere: { make: spherePoints, extent: 3.9, amp: 0.2 },
  mail: { make: envelopePoints, extent: 4.0, amp: 0.05 },
  bars: { make: barsPoints, extent: 4.3, amp: 0.04 },
  servers: { make: serversPoints, extent: 4.0, amp: 0.04 },
  cloud: { make: cloudPoints, extent: 3.7, amp: 0.06 },
  logo: { make: logoPoints, extent: 4.4, amp: 0.02 },
};
const MORPH_MS = 1500;

type Pointer = { x: number; y: number; ndcX: number; ndcY: number; inside: number; burst: number };
type Assets = { tex: THREE.Texture; targets: (s: OrbShape) => Float32Array };

const shapeOf = (el: HTMLElement): OrbShape => {
  const s = el.dataset.orb as OrbShape;
  return s in SHAPES ? s : "sphere";
};

/**
 * One particle orb, pinned to its own `[data-orb]` anchor: it scrolls with the
 * page and only morphs when the anchor asks for another shape.
 */
function Orb({ anchor, assets, pointer }: { anchor: HTMLElement; assets: Assets; pointer: RefObject<Pointer> }) {
  const world = useRef<THREE.Group>(null!);
  const tilt = useRef<THREE.Group>(null!);
  const spin = useRef<THREE.Group>(null!);
  const glow = useRef<THREE.Sprite>(null!);
  const scale = useRef(0);
  const morph = useRef<{ shape: OrbShape; start: number }>({ shape: shapeOf(anchor), start: -99 });
  const { gl, size, viewport } = useThree();

  const { mat, geo } = useMemo(
    () => ({
      mat: createPointMaterial({ size: 26, amp: SHAPES[shapeOf(anchor)].amp }),
      geo: createPointGeometry(assets.targets(shapeOf(anchor))),
    }),
    [anchor, assets],
  );

  useEffect(
    () => () => {
      mat.dispose();
      geo.dispose();
    },
    [mat, geo],
  );

  /** Freeze the current in-between state as the new start, then aim at `shape`. */
  const retarget = (shape: OrbShape, now: number) => {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const tgt = geo.attributes.aTarget as THREE.BufferAttribute;
    const rnd = geo.attributes.aRandom as THREE.BufferAttribute;
    const m = mat.uniforms.uMorph.value as number;
    const a = pos.array as Float32Array, b = tgt.array as Float32Array, r = rnd.array as Float32Array;
    for (let i = 0; i < r.length; i++) {
      const x = Math.min(1, Math.max(0, m * 1.5 - r[i] * 0.5));
      const k = x * x * (3 - 2 * x);
      for (let j = i * 3; j < i * 3 + 3; j++) a[j] += (b[j] - a[j]) * k;
    }
    b.set(assets.targets(shape));
    pos.needsUpdate = tgt.needsUpdate = true;
    mat.uniforms.uMorph.value = 0;
    morph.current = { shape, start: now };
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const p = pointer.current;
    const u = mat.uniforms;
    const reduced = prefersReducedMotion();

    const wanted = shapeOf(anchor);
    if (wanted !== morph.current.shape) retarget(wanted, t);
    const shape = morph.current.shape;

    // ---- sit exactly on the anchor; skip anchors that are hidden or off screen
    const r = anchor.getBoundingClientRect();
    world.current.visible = r.width > 0 && r.bottom > -r.width && r.top < window.innerHeight + r.width;
    if (!world.current.visible) return;

    const ppu = size.height / viewport.height;
    const ts = r.width / (SHAPES[shape].extent * ppu);
    // only the size eases (shapes differ in extent), the position never lags
    scale.current = scale.current && !reduced ? scale.current + (ts - scale.current) * (1 - Math.exp(-dt * 5)) : ts;
    const s = scale.current;
    world.current.position.set((r.left + r.width / 2 - size.width / 2) / ppu, -(r.top + r.height / 2 - size.height / 2) / ppu, 0);
    world.current.scale.setScalar(s);
    u.uMorph.value = reduced ? 1 : Math.min(1, ((t - morph.current.start) * 1000) / MORPH_MS);

    // ---- uniforms: dim and shrink points for small slots, enlarge them for big ones
    const px = s * SHAPES[shape].extent * ppu;
    const small = Math.min(1, Math.max(0.25, px / 420));
    const big = Math.min(1.45, Math.max(1, px / 520));
    u.uTime.value = t;
    u.uReveal.value = heroState.reveal;
    u.uPulse.value = heroState.pulse;
    u.uPixelRatio.value = gl.getPixelRatio() * (0.45 + 0.55 * small) * big;
    u.uAlpha.value = 0.4 + 0.6 * small;
    u.uAmp.value += (SHAPES[shape].amp - u.uAmp.value) * Math.min(1, dt * 3);
    u.uMouse.value.set(p.ndcX, p.ndcY);
    u.uHover.value += (p.inside - u.uHover.value) * Math.min(1, dt * 4);
    u.uBurst.value = p.burst;
    u.uAspect.value = size.width / size.height;
    (glow.current.material as THREE.SpriteMaterial).opacity = Math.min(1, heroState.reveal * 1.2) * 0.55 * small;

    // ---- motion: spin while idle, face the viewer when showing something
    if (shape === "sphere") spin.current.rotation.y += dt * 0.09;
    else {
      const rest = Math.round(spin.current.rotation.y / (Math.PI * 2)) * Math.PI * 2 + Math.sin(t * 0.5) * 0.35;
      spin.current.rotation.y += (rest - spin.current.rotation.y) * Math.min(1, dt * 2.5);
    }
    const lean = shape === "sphere" ? 1 : 0.5;
    tilt.current.rotation.y += (p.x * 0.45 * lean - tilt.current.rotation.y) * Math.min(1, dt * 2.5);
    tilt.current.rotation.x += (p.y * 0.3 * lean + Math.sin(t * 0.3) * 0.05 - tilt.current.rotation.x) * Math.min(1, dt * 2.5);
  });

  return (
    <group ref={world}>
      <group ref={tilt}>
        <sprite ref={glow} scale={4.6}>
          <spriteMaterial map={assets.tex} blending={THREE.AdditiveBlending} depthWrite={false} transparent opacity={0} />
        </sprite>
        <group ref={spin}>
          <points geometry={geo} material={mat} frustumCulled={false} />
        </group>
      </group>
    </group>
  );
}

/** All orbs on the page, sharing one canvas, one pointer and the shape data. */
function Orbs() {
  const [anchors, setAnchors] = useState<{ el: HTMLElement; id: number }[]>([]);
  const pointer = useRef<Pointer>({ x: 0, y: 0, ndcX: 9, ndcY: 9, inside: 0, burst: 0 });

  const assets = useMemo<Assets>(() => {
    const count = window.innerWidth < 700 ? 4200 : window.innerWidth < 1600 ? 8000 : 11000;
    const targets = new Map<OrbShape, Float32Array>();
    return {
      tex: glowTexture(),
      targets: (s) => {
        if (!targets.has(s)) targets.set(s, SHAPES[s].make(count));
        return targets.get(s)!;
      },
    };
  }, []);

  useEffect(() => {
    const p = pointer.current;
    const onMove = (e: PointerEvent) => {
      p.x = (e.clientX / window.innerWidth) * 2 - 1;
      p.y = (e.clientY / window.innerHeight) * 2 - 1;
      p.ndcX = p.x;
      p.ndcY = -p.y;
      p.inside = e.pointerType === "mouse" ? 1 : 0;
    };
    const onDown = (e: PointerEvent) => {
      onMove(e);
      if (!(e.target as Element).closest("a,button,input,[role=tab]")) p.burst = 1;
    };
    const onLeave = () => (p.inside = 0);

    const ids = new WeakMap<HTMLElement, number>();
    let next = 0;
    const collect = () => {
      const els = [...document.querySelectorAll<HTMLElement>("[data-orb]")];
      setAnchors((prev) => {
        if (prev.length === els.length && els.every((el, i) => prev[i].el === el)) return prev;
        return els.map((el) => {
          if (!ids.has(el)) ids.set(el, next++);
          return { el, id: ids.get(el)! };
        });
      });
    };
    collect();
    const mo = new MutationObserver(collect);
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      mo.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      assets.tex.dispose();
    };
  }, [assets]);

  useFrame((_, delta) => {
    pointer.current.burst *= Math.exp(-Math.min(delta, 0.05) * 2.2);
  });

  return anchors.map(({ el, id }) => <Orb key={id} anchor={el} assets={assets} pointer={pointer} />);
}

export default function OrbScene() {
  return (
    <div className="pointer-events-none fixed inset-0 z-[5] [&_*]:pointer-events-none" aria-hidden="true">
      <Canvas
        camera={{ fov: 35, position: [0, 0, 8] }}
        dpr={[1, 1.75]}
        style={{ pointerEvents: "none" }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <Orbs />
      </Canvas>
    </div>
  );
}
