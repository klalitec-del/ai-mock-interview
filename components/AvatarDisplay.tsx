"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as THREE from "three";
import { Volume2, VolumeX, RotateCcw } from "lucide-react";

/**
 * Fine-tune where the mouth opening sits, in metres.
 * x: positive moves it to her left (screen right). y: positive moves it up. z: positive moves it forward.
 * Try small steps such as 0.003.
 */
const MOUTH_OFFSET = { x: 0, y: 0.008, z: 0 };

type Props = {
  text: string;
  onSpeakComplete?: () => void;
};

type Voice = {
  speaking: boolean;
  analyser: AnalyserNode | null;
};

/** The 3D interviewer. Built from simple shapes so no model file is needed. */
function Interviewer({ voice }: { voice: React.MutableRefObject<Voice> }) {
  const head = useRef<THREE.Group>(null);
  const mouth = useRef<THREE.Mesh>(null);
  const eyeL = useRef<THREE.Mesh>(null);
  const eyeR = useRef<THREE.Mesh>(null);
  const buffer = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const open = useRef(0);
  const nextBlink = useRef(2);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const v = voice.current;

    // target mouth opening, 0 to 1
    let target = 0;
    if (v.speaking) {
      if (v.analyser) {
        if (!buffer.current) buffer.current = new Uint8Array(new ArrayBuffer(v.analyser.fftSize));
        v.analyser.getByteTimeDomainData(buffer.current);
        let sum = 0;
        for (let i = 0; i < buffer.current.length; i++) {
          const x = (buffer.current[i] - 128) / 128;
          sum += x * x;
        }
        target = Math.min(1, Math.sqrt(sum / buffer.current.length) * 7);
      } else {
        // browser voice gives no audio stream, so move the mouth in a speech-like rhythm
        target = Math.abs(Math.sin(t * 11) * Math.sin(t * 4.3)) * 0.9;
      }
    }
    open.current += (target - open.current) * 0.35;
    if (mouth.current) {
      mouth.current.scale.set(1 + open.current * 0.15, 0.15 + open.current * 1.1, 1);
    }

    // idle motion: sway and nod, a little more when talking
    if (head.current) {
      const amount = v.speaking ? 1 : 0.5;
      head.current.rotation.y = Math.sin(t * 0.6) * 0.08 * amount;
      head.current.rotation.x = Math.sin(t * 0.9) * 0.03 + (v.speaking ? Math.sin(t * 3) * 0.02 : 0);
      head.current.rotation.z = Math.sin(t * 0.4) * 0.02;
    }

    // blinking
    if (t > nextBlink.current) nextBlink.current = t + 2 + Math.random() * 3;
    const blinking = t > nextBlink.current - 0.15 && t < nextBlink.current;
    const eyeScale = blinking ? 0.1 : 1;
    if (eyeL.current) eyeL.current.scale.y = eyeScale;
    if (eyeR.current) eyeR.current.scale.y = eyeScale;
  });

  const skin = "#8d5a3b";
  const hair = "#15110f";

  return (
    <group position={[0, -0.35, 0]}>
      {/* shoulders and suit */}
      <mesh position={[0, -1.25, 0]}>
        <capsuleGeometry args={[0.75, 1.3, 8, 24]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>
      <mesh position={[0, -0.78, 0.55]} rotation={[0.2, 0, 0]}>
        <boxGeometry args={[0.32, 0.5, 0.06]} />
        <meshStandardMaterial color="#f3f4f6" />
      </mesh>
      <mesh position={[0, -0.85, 0.6]} rotation={[0.2, 0, 0]}>
        <boxGeometry args={[0.1, 0.55, 0.05]} />
        <meshStandardMaterial color="#b91c1c" />
      </mesh>
      {/* neck */}
      <mesh position={[0, -0.45, 0]}>
        <cylinderGeometry args={[0.22, 0.26, 0.5, 24]} />
        <meshStandardMaterial color={skin} />
      </mesh>

      <group ref={head} position={[0, 0.25, 0]}>
        {/* head */}
        <mesh scale={[1, 1.12, 1]}>
          <sphereGeometry args={[0.62, 48, 48]} />
          <meshStandardMaterial color={skin} />
        </mesh>
        {/* hair */}
        <mesh position={[0, 0.12, -0.06]} scale={[1.04, 1.1, 1.04]}>
          <sphereGeometry args={[0.62, 48, 48, 0, Math.PI * 2, 0, Math.PI * 0.46]} />
          <meshStandardMaterial color={hair} />
        </mesh>
        {/* ears */}
        <mesh position={[-0.62, 0, 0]}>
          <sphereGeometry args={[0.09, 16, 16]} />
          <meshStandardMaterial color={skin} />
        </mesh>
        <mesh position={[0.62, 0, 0]}>
          <sphereGeometry args={[0.09, 16, 16]} />
          <meshStandardMaterial color={skin} />
        </mesh>
        {/* eyes */}
        {[-0.22, 0.22].map((x, i) => (
          <group key={x} position={[x, 0.1, 0.52]}>
            <mesh ref={i === 0 ? eyeL : eyeR}>
              <sphereGeometry args={[0.075, 20, 20]} />
              <meshStandardMaterial color="#ffffff" />
            </mesh>
            <mesh position={[0, 0, 0.055]}>
              <sphereGeometry args={[0.04, 16, 16]} />
              <meshStandardMaterial color="#1a0f0a" />
            </mesh>
          </group>
        ))}
        {/* eyebrows */}
        {[-0.22, 0.22].map((x) => (
          <mesh key={x} position={[x, 0.26, 0.54]} rotation={[0, 0, x < 0 ? 0.08 : -0.08]}>
            <boxGeometry args={[0.2, 0.035, 0.04]} />
            <meshStandardMaterial color={hair} />
          </mesh>
        ))}
        {/* nose */}
        <mesh position={[0, -0.05, 0.6]}>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshStandardMaterial color="#7d4d31" />
        </mesh>
        {/* mouth */}
        <mesh ref={mouth} position={[0, -0.28, 0.55]}>
          <sphereGeometry args={[0.13, 24, 24]} />
          <meshStandardMaterial color="#3b0d0d" />
        </mesh>
      </group>
    </group>
  );
}

function mouthTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 96;
  const x = c.getContext("2d")!;
  x.clearRect(0, 0, 256, 96);
  x.filter = "blur(3px)";
  x.beginPath();
  x.ellipse(128, 48, 112, 34, 0, 0, Math.PI * 2);
  x.fillStyle = "#2a0508";
  x.fill();
  x.filter = "none";
  x.save();
  x.beginPath();
  x.ellipse(128, 48, 108, 31, 0, 0, Math.PI * 2);
  x.clip();
  x.fillStyle = "#f1ece4";
  x.fillRect(40, 14, 176, 20);
  const g = x.createLinearGradient(0, 14, 0, 40);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(42,5,8,0.9)");
  x.fillStyle = g;
  x.fillRect(40, 14, 176, 26);
  x.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

type JawRig = {
  pos: THREE.BufferAttribute;
  orig: Float32Array;
  idx: number[];
  w: number[];
  sc: number;
  patch: THREE.Mesh;
  baseLocal: THREE.Vector3;
  downLocal: THREE.Vector3;
  last: number;
};

/** A realistic model dropped in at public/avatar.glb. Needs face blendshapes (ARKit or Ready Player Me style). */
function RealAvatar({ model, voice }: { model: THREE.Group; voice: React.MutableRefObject<Voice> }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const buffer = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const open = useRef(0);
  const nextBlink = useRef(2);

  const morphs = useRef<{ mesh: THREE.Mesh; map: Map<string, number> }[]>([]);
  const headNode = useRef<THREE.Object3D | null>(null);
  const headBase = useRef(new THREE.Quaternion());
  const jawNode = useRef<THREE.Object3D | null>(null);
  const jawBase = useRef(new THREE.Quaternion());
  const hasMouthMorph = useRef(false);
  const jaw = useRef<JawRig | null>(null);

  useEffect(() => {
    model.updateMatrixWorld(true);
    const found: { mesh: THREE.Mesh; map: Map<string, number> }[] = [];
    const bones: THREE.Object3D[] = [];
    const allNames = new Set<string>();

    model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.morphTargetDictionary && m.morphTargetInfluences) {
        const map = new Map<string, number>();
        for (const [name, idx] of Object.entries(m.morphTargetDictionary)) {
          map.set(name.toLowerCase(), idx);
          allNames.add(name);
        }
        found.push({ mesh: m, map });
      }
      if ((o as THREE.Bone).isBone) bones.push(o);
      const n = o.name.toLowerCase().replace(/^mixamorig:?/, "");
      if (n === "head") headNode.current = o;
      if (/jaw/.test(n) && (o as THREE.Bone).isBone) jawNode.current = o;
    });
    morphs.current = found;
    hasMouthMorph.current = found.some((f) =>
      ["jawopen", "mouthopen", "viseme_aa"].some((k) => f.map.has(k))
    );
    console.info("Avatar morph targets:", Array.from(allNames));
    if (headNode.current) headBase.current.copy(headNode.current.quaternion);
    if (jawNode.current) jawBase.current.copy(jawNode.current.quaternion);

    // bring the arms down from the T-pose
    for (const b of bones) {
      const n = b.name.toLowerCase().replace(/^mixamorig:?/, "");
      const isUpperArm = /upper_?arm/.test(n) || /^(left|right)_?arm$/.test(n);
      if (!isUpperArm || /fore|lower/.test(n) || !b.parent) continue;
      const child =
        b.children.find((c) => (c as THREE.Bone).isBone && /fore|lower/.test(c.name.toLowerCase())) ??
        b.children.find((c) => (c as THREE.Bone).isBone);
      if (!child) continue;
      const p = new THREE.Vector3();
      const c = new THREE.Vector3();
      b.getWorldPosition(p);
      child.getWorldPosition(c);
      const dir = c.sub(p).normalize();
      const full = new THREE.Quaternion().setFromUnitVectors(dir, new THREE.Vector3(0, -1, 0));
      const part = new THREE.Quaternion().slerp(full, 0.88);
      const bw = new THREE.Quaternion();
      const pw = new THREE.Quaternion();
      b.getWorldQuaternion(bw);
      b.parent.getWorldQuaternion(pw);
      b.quaternion.copy(pw.invert().multiply(part.multiply(bw)));
      b.updateMatrixWorld(true);
    }

    // No mouth blendshapes in the file: move the chin and open a dark mouth patch ourselves
    if (!hasMouthMorph.current && headNode.current) {
      const head = headNode.current;
      let skinned = null as THREE.SkinnedMesh | null;
      model.traverse((o) => {
        const sm = o as THREE.SkinnedMesh;
        if (sm.isSkinnedMesh && (!skinned || /body|head|face/i.test(o.name))) skinned = sm;
      });
      const sk = skinned as THREE.SkinnedMesh | null;
      if (sk) {
        model.updateMatrixWorld(true);
        const hp = new THREE.Vector3();
        head.getWorldPosition(hp);
        const b0 = new THREE.Box3().setFromObject(model);
        const sc = (b0.max.y - b0.min.y) / 1.88;
        const pos = sk.geometry.attributes.position as THREE.BufferAttribute;
        const orig = Float32Array.from(pos.array as ArrayLike<number>);
        const mouthY = hp.y + 0.0007 * sc;
        const chinY = hp.y - 0.0513 * sc;
        const ss = (a: number, b: number, x: number) => {
          const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
          return t * t * (3 - 2 * t);
        };
        const idx: number[] = [];
        const w: number[] = [];
        const v = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(sk.matrixWorld);
          const dx = (v.x - hp.x) / sc;
          const dz = (v.z - hp.z) / sc;
          let wt = ss(mouthY - 0.004 * sc, mouthY - 0.014 * sc, v.y) * (1 - ss(chinY, chinY - 0.04 * sc, v.y));
          wt *= (1 - ss(0.05, 0.085, Math.abs(dx))) * ss(-0.015 + 0.0363, 0.02 + 0.0363, dz);
          if (wt > 0.001) {
            idx.push(i);
            w.push(wt);
          }
        }
        const patch = new THREE.Mesh(
          new THREE.PlaneGeometry(1, 1),
          new THREE.MeshBasicMaterial({ map: mouthTexture(), transparent: true, depthTest: false })
        );
        patch.renderOrder = 10;
        patch.scale.set(0.001, 0.001, 1);
        model.add(patch);
        const baseWorld = new THREE.Vector3(
          hp.x + MOUTH_OFFSET.x * sc,
          mouthY + MOUTH_OFFSET.y * sc,
          hp.z + (0.108 + MOUTH_OFFSET.z) * sc
        );
        const baseLocal = head.worldToLocal(baseWorld.clone());
        const downLocal = head.worldToLocal(baseWorld.clone().add(new THREE.Vector3(0, -1, 0))).sub(baseLocal);
        jaw.current = { pos, orig, idx, w, sc, patch, baseLocal, downLocal, last: -1 };
      }
    }

    // frame the head and shoulders
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const headPos = new THREE.Vector3();
    if (headNode.current) headNode.current.getWorldPosition(headPos);
    else headPos.set(0, box.max.y - (box.max.y - box.min.y) * 0.08, 0);
    camera.position.set(headPos.x, headPos.y + 0.02, headPos.z + 0.95);
    camera.lookAt(headPos.x, headPos.y - 0.06, headPos.z);
    camera.updateProjectionMatrix();

    return () => {
      const j = jaw.current;
      if (j) {
        model.remove(j.patch);
        j.patch.geometry.dispose();
        (j.patch.material as THREE.Material).dispose();
        (j.pos.array as Float32Array).set(j.orig);
        j.pos.needsUpdate = true;
        jaw.current = null;
      }
    };
  }, [model, camera]);

  const setMorph = (names: string[], value: number) => {
    for (const { mesh, map } of morphs.current) {
      for (const n of names) {
        const i = map.get(n);
        if (i !== undefined && mesh.morphTargetInfluences) mesh.morphTargetInfluences[i] = value;
      }
    }
  };

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const v = voice.current;

    let target = 0;
    if (v.speaking) {
      if (v.analyser) {
        if (!buffer.current) buffer.current = new Uint8Array(new ArrayBuffer(v.analyser.fftSize));
        v.analyser.getByteTimeDomainData(buffer.current);
        let sum = 0;
        for (let i = 0; i < buffer.current.length; i++) {
          const x = (buffer.current[i] - 128) / 128;
          sum += x * x;
        }
        target = Math.min(1, Math.sqrt(sum / buffer.current.length) * 7);
      } else {
        target = Math.abs(Math.sin(t * 11) * Math.sin(t * 4.3)) * 0.9;
      }
    }
    open.current += (target - open.current) * 0.35;
    setMorph(["jawopen", "mouthopen"], open.current * 0.7);
    setMorph(["viseme_aa"], open.current * 0.5);
    setMorph(["viseme_o"], Math.max(0, open.current - 0.4) * 0.5);
    const j = jaw.current;
    if (j) {
      const o = open.current;
      if (Math.abs(o - j.last) > 0.004) {
        j.last = o;
        for (let k = 0; k < j.idx.length; k++) {
          const i = j.idx[k];
          j.pos.array[i * 3 + 1] = j.orig[i * 3 + 1] - o * 0.009 * j.sc * j.w[k];
        }
        j.pos.needsUpdate = true;
      }
      const h = (0.003 + o * 0.014) * j.sc;
      j.patch.scale.set(0.034 * j.sc, h, 1);
      const head = headNode.current;
      if (head) {
        head.updateWorldMatrix(true, false);
        model.updateWorldMatrix(true, false);
        // downLocal is the head-local vector for one world unit down, so scale by the world distance
        const local = j.baseLocal.clone().addScaledVector(j.downLocal, h * 0.5 - 0.001 * j.sc);
        const world = head.localToWorld(local);
        j.patch.position.copy(model.worldToLocal(world));
      }
    }
    if (!hasMouthMorph.current && jawNode.current) {
      jawNode.current.quaternion
        .copy(jawBase.current)
        .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(open.current * 0.3, 0, 0)));
    }

    if (t > nextBlink.current) nextBlink.current = t + 2 + Math.random() * 3;
    const blink = t > nextBlink.current - 0.15 && t < nextBlink.current ? 1 : 0;
    setMorph(["eyeblinkleft", "eyeblinkright", "eyesclosed", "blink", "eyes_closed"], blink);

    // idle motion: slow head sway, a little more while talking
    const amount = v.speaking ? 1 : 0.6;
    const ex = Math.sin(t * 0.9) * 0.03 * amount + (v.speaking ? Math.sin(t * 3.1) * 0.025 : 0);
    const ey = Math.sin(t * 0.55) * 0.09 * amount;
    const ez = Math.sin(t * 0.4) * 0.02 * amount;
    if (headNode.current) {
      headNode.current.quaternion
        .copy(headBase.current)
        .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(ex, ey, ez)));
    } else {
      model.rotation.y = ey * 0.5;
    }
    model.position.y = Math.sin(t * 1.2) * 0.003; // breathing
  });

  return <primitive object={model} />;
}

/** Uses /avatar.glb if it exists, otherwise the simple built-in character. */
function Stage({ voice }: { voice: React.MutableRefObject<Voice> }) {
  const [model, setModel] = useState<THREE.Group | null | false>(null);

  useEffect(() => {
    let cancelled = false;
    new GLTFLoader().load(
      "/avatar.glb",
      (gltf) => !cancelled && setModel(gltf.scene),
      undefined,
      () => !cancelled && setModel(false)
    );
    return () => {
      cancelled = true;
    };
  }, []);

  if (model === null) return null;
  if (model === false) return <Interviewer voice={voice} />;
  return <RealAvatar model={model} voice={voice} />;
}

export default function AvatarDisplay({ text, onSpeakComplete }: Props) {
  const voice = useRef<Voice>({ speaking: false, analyser: null });
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const doneRef = useRef(onSpeakComplete);
  doneRef.current = onSpeakComplete;
  const mutedRef = useRef(false);

  const [muted, setMuted] = useState(false);
  const [status, setStatus] = useState<"loading" | "speaking" | "idle">("idle");
  const [replayKey, setReplayKey] = useState(0);

  useEffect(() => {
    mutedRef.current = muted;
    if (audioRef.current) audioRef.current.muted = muted;
  }, [muted]);

  useEffect(() => {
    if (!text) return;
    let cancelled = false;
    let finished = false;

    const finish = () => {
      if (finished || cancelled) return;
      finished = true;
      voice.current = { speaking: false, analyser: null };
      setStatus("idle");
      doneRef.current?.();
    };

    const speakWithBrowser = () => {
      if (typeof window === "undefined" || !window.speechSynthesis) return finish();
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const female = window.speechSynthesis
        .getVoices()
        .find(
          (vo) =>
            /^en/i.test(vo.lang) &&
            /(zira|aria|jenny|samantha|susan|hazel|libby|sonia|natasha|karen|moira|female)/i.test(vo.name)
        );
      if (female) u.voice = female;
      u.volume = mutedRef.current ? 0 : 1;
      u.onstart = () => {
        voice.current = { speaking: true, analyser: null };
        setStatus("speaking");
      };
      u.onend = finish;
      u.onerror = finish;
      window.speechSynthesis.speak(u);
    };

    (async () => {
      setStatus("loading");
      try {
        const res = await fetch("/api/text-to-speech", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
        if (!res.ok) throw new Error(`tts failed ${res.status}: ${await res.text()}`);
        const blob = await res.blob();
        if (cancelled) return;

        const audio = new Audio(URL.createObjectURL(blob));
        audio.muted = mutedRef.current;
        audioRef.current = audio;

        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = ctxRef.current ?? new AC();
        ctxRef.current = ctx;
        const source = ctx.createMediaElementSource(audio);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        source.connect(analyser);
        analyser.connect(ctx.destination);

        audio.onended = finish;
        audio.onerror = () => {
          if (!finished) speakWithBrowser();
        };
        await ctx.resume();
        await audio.play();
        voice.current = { speaking: true, analyser };
        setStatus("speaking");
      } catch (err) {
        console.warn("ElevenLabs audio failed, using browser voice:", err);
        if (!cancelled) speakWithBrowser();
      }
    })();

    return () => {
      cancelled = true;
      audioRef.current?.pause();
      audioRef.current = null;
      voice.current = { speaking: false, analyser: null };
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    };
  }, [text, replayKey]);

  return (
    <div className="relative w-full h-80 rounded-2xl overflow-hidden bg-gradient-to-b from-slate-700 to-slate-900">
      <Canvas camera={{ position: [0, 0.2, 3.2], fov: 35 }}>
        <ambientLight intensity={0.9} />
        <directionalLight position={[2, 3, 4]} intensity={1.6} />
        <directionalLight position={[-3, 1, 2]} intensity={0.5} />
        <Stage voice={voice} />
      </Canvas>
      <div className="absolute top-3 left-3 text-xs px-2 py-1 rounded-full bg-black/40 text-white">
        {status === "loading" ? "Preparing..." : status === "speaking" ? "Speaking" : "Listening"}
      </div>
      <div className="absolute bottom-3 right-3 flex gap-2">
        <button
          onClick={() => setMuted((m) => !m)}
          className="p-2 rounded-full bg-white/20 text-white hover:bg-white/30"
          aria-label="Toggle sound"
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <button
          onClick={() => setReplayKey((k) => k + 1)}
          className="p-2 rounded-full bg-white/20 text-white hover:bg-white/30"
          aria-label="Replay question"
        >
          <RotateCcw size={18} />
        </button>
      </div>
    </div>
  );
}
