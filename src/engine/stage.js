import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import gsap from 'gsap';

export class Stage {
  constructor(host) {
    this.host = host;
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }));
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.95;
    r.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(r.domElement);

    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 600);
    this.camera.position.set(0, 24, 26);
    this.controls = new OrbitControls(this.camera, r.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.47;
    this.controls.minDistance = 3;
    this.controls.maxDistance = 140;

    // Studio lighting: a placeholder room first, then the real HDRI (Poly Haven, CC0) once it loads.
    const pm = new THREE.PMREMGenerator(r);
    this.envMap = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    new HDRLoader().load(import.meta.env.BASE_URL + 'assets/env/studio_small_09_2k.hdr', (hdr) => {
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      this.envMap = pm.fromEquirectangular(hdr).texture;
      hdr.dispose();
      if (this.scene) this.scene.environment = this.envMap;
    });

    this.scene = new THREE.Scene();
    const rt = new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType });
    this.composer = new EffectComposer(r, rt);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.42, 1.1);
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.insets = { left: 0, right: 0, top: 0, bottom: 0 };
    this.frameFns = new Set();
    this.clock = new THREE.Clock();
    this.time = 0;
    this.raycaster = new THREE.Raycaster();
    window.addEventListener('resize', () => this.resize());
    this.resize();
    r.setAnimationLoop(() => this.tick());
  }

  setScene(scene) {
    this.scene = scene;
    scene.environment = this.envMap;
    if (scene.environmentIntensity === undefined) scene.environmentIntensity = 0.6;
    this.renderPass.scene = scene;
  }

  setInsets(insets) {
    Object.assign(this.insets, insets);
    this.resize();
  }

  resize() {
    const w = this.host.clientWidth || window.innerWidth;
    const h = this.host.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    // Shift the projection centre into the free area between HUD panels.
    const dx = (this.insets.right - this.insets.left) / 2;
    const dy = (this.insets.bottom - this.insets.top) / 2;
    if (dx || dy) this.camera.setViewOffset(w, h, dx, dy, w, h);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
    this.size = { w, h };
  }

  onFrame(fn) {
    this.frameFns.add(fn);
    return () => this.frameFns.delete(fn);
  }

  tick() {
    if (this.paused) return;
    const dt = Math.min(0.05, this.clock.getDelta());
    this.time += dt;
    for (const fn of this.frameFns) fn(dt, this.time);
    this.controls.update();
    this.composer.render();
  }

  flyTo(pos, target, duration = 1.4, ease = 'power3.inOut') {
    gsap.killTweensOf(this.camera.position);
    gsap.killTweensOf(this.controls.target);
    if (duration <= 0) {
      this.camera.position.copy(pos);
      this.controls.target.copy(target);
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      gsap.to(this.camera.position, { x: pos.x, y: pos.y, z: pos.z, duration, ease });
      gsap.to(this.controls.target, { x: target.x, y: target.y, z: target.z, duration, ease, onComplete: resolve });
    });
  }

  // Frame a set of points from a viewing direction.
  frame(points, { dir = new THREE.Vector3(0, 1.05, 0.95), pad = 1.35, min = 5, duration = 1.3 } = {}) {
    const box = new THREE.Box3().setFromPoints(points);
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const r = Math.max(min, sphere.radius * pad);
    // Fit inside the free area between HUD panels, whichever way is tighter.
    const { w, h } = this.size;
    const freeW = Math.max(200, w - this.insets.left - this.insets.right);
    const vHalf = (this.camera.fov * Math.PI) / 360;
    const hHalf = Math.atan(Math.tan(vHalf) * (freeW / h));
    const dist = r / Math.sin(Math.min(hHalf, vHalf));
    const pos = sphere.center.clone().add(dir.clone().normalize().multiplyScalar(dist));
    return this.flyTo(pos, sphere.center, duration);
  }

  pick(event, objects) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(objects, true);
    return hits[0] || null;
  }

  project(v) {
    const p = v.clone().project(this.camera);
    return { x: (p.x * 0.5 + 0.5) * this.size.w, y: (-p.y * 0.5 + 0.5) * this.size.h, behind: p.z > 1 };
  }

  snapshot() {
    this.composer.render();
    return this.renderer.domElement.toDataURL('image/jpeg', 0.9);
  }
}
