import six from './six/worlds.json'
import {setup,sixPose} from './six/scene'
import { buildDesk } from "./desk";
import { places } from "./activities";
import * as T from "three";
import { architecture } from "./architecture";
const V = (...a) => new T.Vector3(...a);
const lerp = T.MathUtils.lerp,
  clamp = T.MathUtils.clamp;
export function courtyard(el, world, control, labels, update) {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: !!control.capture,
  });
  const canvas = renderer.domElement;
  el.prepend(canvas);
  // Reconstruct each route's first target from its validated entry-view anchor and depth.
  const entry = new T.PerspectiveCamera(74, 390 / 844, 0.08, 150);
  entry.position.set(0.25, 4.67, 17.3);
  entry.lookAt(0.04, 1.35, -3.7);
  entry.updateMatrixWorld();
  const points = world.points.map((a) => V(...a));
  const extra=six[world.id]; if(!extra)for (const tr of world.tracks) {
    const [x, y] = tr.anchor,
      i = tr.steps[0].i;
    const ray = V(2 * x - 1, 1 - 2 * y, 0.5)
      .unproject(entry)
      .sub(entry.position);
    points[i] = entry.position
      .clone()
      .addScaledVector(ray, (points[i].z - entry.position.z) / ray.z);
  }
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(74, 1, 0.08, 150);
  const market = world.id === "market",
    bank = world.id === "bank";
  scene.add(new T.Mesh(new T.SphereGeometry(88,48,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 pos;
    void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 pos;
    void main(){
      vec3 d = normalize(pos-cameraPosition);
      vec3 c = mix(vec3(.96,.88,.74),vec3(.26,.59,.86),smoothstep(-.06,.58,d.y));
      gl_FragColor = vec4(c,1.);
      #include <colorspace_fragment>
    }`
  })));
  scene.fog = new T.FogExp2(0xdce8ee, bank ? 0.012 : 0.009);
  const sun = new T.DirectionalLight(0xffe5bc, 2.37);
  sun.position.set(-8, 19, 11);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -20,
    right: 20,
    top: 20,
    bottom: -20,
    near: 0.4,
    far: 60,
  });
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.normalBias = 0.012;
  sun.shadow.bias = -0.00023;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  scene.add(sun, new T.HemisphereLight(0xf9fbff, 0xffddbf, 1.96));
  let seed = 1938;
  function r() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const pick = (a) => a[Math.floor(r() * a.length)];
  const geos = {
    box: new T.BoxGeometry(),
    ball: new T.SphereGeometry(0.5, 12, 8),
    leaf: new T.IcosahedronGeometry(0.5, 0),
    tube: new T.CylinderGeometry(0.5, 0.5, 1, 28),
    shade: new T.CylinderGeometry(0.26, 0.5, 1, 28),
    dome: new T.SphereGeometry(0.5, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2),
  };
  const batches = {},
    dummy = new T.Object3D(),
    iron = market ? "#175249" : "#41433c",
    oak = "#b58253",
    linen = "#ffefd0";
  function add(key, x, y, z, w, h, d, c, a = 0, b = 0, f = 0) {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(a, b, f);
    if (a?.isQuaternion) dummy.quaternion.copy(a);
    dummy.updateMatrix();
    const id = key + (c.isMaterial ? c.uuid : "");
    const batch = (batches[id] ||= {
      geo: geos[key],
      mat: c.isMaterial ? c : new T.MeshLambertMaterial(),
      items: [],
    });
    batch.items.push([
      dummy.matrix.clone(),
      new T.Color(c.isMaterial ? 0xffffff : c),
    ]);
  }
  const box = (...a) => add("box", ...a),
    tube = (...a) => add("tube", ...a),
    ball = (...a) => add("ball", ...a);
  function rod(a, b, d, c) {
    let v = b.clone().sub(a);
    tube(
      ...a.clone().lerp(b, 0.5).toArray(),
      d,
      v.length(),
      d,
      c,
      new T.Quaternion().setFromUnitVectors(V(0, 1, 0), v.normalize()),
    );
  }
  function tex(w, h, draw) {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    draw(cv.getContext("2d"));
    const map = new T.CanvasTexture(cv);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }
  function sign(
    text,
    x,
    y,
    z,
    w,
    h,
    bg = "#f9efd9",
    ink = "#2d332b",
    angle = 0,
  ) {
    let map = tex(1024, 256, (g) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, 1024, 256);
      g.fillStyle = ink;
      g.font = "bold 135px Georgia, Songti SC";
      g.textAlign = "center";
      g.fillText(text, 512, 177, 927);
    });
    box(x, y, z, w, h, 0.065, new T.MeshLambertMaterial({ map }), 0, angle);
  }
  const lit = new T.MeshBasicMaterial({ color: 0xffe4ac });
  function flowers(x, y, z, s = 1) {
    add(
      "shade",
      x,
      y + 0.2 * s,
      z,
      0.5 * s,
      0.43 * s,
      0.5 * s,
      "#bf6e47",
      Math.PI,
    );
    for (let i = 0; i < 14; i++)
      add(
        "leaf",
        x + (r() - 0.5) * 0.5 * s,
        y + 0.58 * s,
        z + (r() - 0.5) * 0.5 * s,
        0.17 * s,
        (0.45 + r() * 0.55) * s,
        0.16 * s,
        pick(["#68804a", "#3f6136", "#909539"]),
        r(),
        r(),
        r() - 0.8,
      );
  }
  const assets = architecture(scene,world.id,control.capture);
  const animate=extra&&setup(world.id,scene,sun,cam,renderer);
  if(!extra){
  const contact = tex(128,128,g=>{
    const gradient=g.createRadialGradient(64,64,0,64,64,64);
    gradient.addColorStop(0,"#251a0cb5");
    gradient.addColorStop(.48,"#311c1165");
    gradient.addColorStop(1,"#281e0e00");
    g.fillStyle=gradient;
    g.fillRect(0,0,128,128);
  });
  const shade = new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false});
  function shadow(x,z,w,d,y=.004) {
    const mesh=new T.Mesh(new T.PlaneGeometry(w,d),shade);
    mesh.rotateX(-Math.PI/2);
    mesh.position.set(x,y,z);
    scene.add(mesh);
  }
  shadow(3.81,4.61,5.4,2.27);
  shadow(3.2,5,.94,.56,.896);
  shadow(4.58,-5,2.52,.85);
  if(market)for(let z of [-1,6,-8])shadow(-4,z+.61,5.4,2.27);
  if(world.id==="garden")shadow(-.83,8.12,2.49,1.97);
  // Mushroom reading lamp, the same silhouette as the placement cutout.
  tube(3.2, 0.93, 5, 0.39, 0.08, 0.39, "#73301b");
  tube(3.2, 1.19, 5, 0.095, 0.52, 0.095, "#a84221");
  add("dome", 3.2, 1.42, 5, 0.77, 0.58, 0.77, "#e45624");
  tube(3.2, 1.415, 5, 0.755, 0.025, 0.755, lit);
  for (const z of [-2.7,-7.85]) {
    const x=4.78;
    shadow(x,z,1.81,2.99);
    tube(x,.031,z,.49,.062,.49,iron);
    tube(x,.39,z,.085,.78,.085,iron);
    tube(x,.743,z,1.118,.05,1.118,iron);
    tube(x,.8,z,1.18,.076,1.18,oak);
    flowers(x,.84,z,.49);
    for (const side of [-1,1]) {
      const cz=z+side*.848;
      shadow(x,cz,.77,.77);
      for (const i of [-1,1])for (const k of [-1,1])
        tube(x+i*.16,.235,cz+k*.15,.034,.47,.034,iron);
      tube(x,.474,cz,.532,.056,.532,"#954327");
      for (const i of [-1,1])tube(x+.174*i,.68,cz+side*.18,.035,.44,.035,iron);
      for (const y of [.732,.86])box(x,y,cz+side*.20,.47,.108,.05,"#954327");
    }
  }
  for (let i = 0; i < 18; i++)
    flowers(
      (i % 2 ? 1 : -1) * (2.1 + r() * 3.6),
      0,
      -13.3 + r(),
      0.7 + r() * 0.74,
    );
  if (market) {
    for (let j = 0; j < 54; j++)
      ball(
        (j % 2 ? 1 : -1) * (2.1 + r() * 3),
        0.62 + r() * 0.27,
        -12.9 + r(),
        0.16,
        0.17,
        0.16,
        pick(["#ce622c", "#fe9992", "#f5e3ad"]),
      );
  } else {
    for (let x of [-2.05, 2.05]) {
      box(x, 1.38, -13.48, 1.31, 2.76, 0.14, "#e6dcc6");
      box(x, 1.48, -13.39, 1.11, 1.77, 0.08, "#902f19");
      ball(x, 1.51, -13.3, 0.91, 1.26, 0.064, "#e89d52");
      sign("A R T    03", x, 0.44, -13.3, 1, 0.3, linen, iron);
    }
  }
  }
  const seat = places[world.id].desk;
  const screen = seat && buildDesk({ box, tube, ball, rod, flowers, tex, V });
  let lastText = null,
    standing = [...(control.standing || [0, 0])];
  if (!control.seated) control.standing = [0, 0];
  let transition;
  for (let batch of Object.values(batches)) {
    const m = new T.InstancedMesh(batch.geo, batch.mat, batch.items.length);
    batch.items.forEach(([mat, col], i) => {
      m.setMatrixAt(i, mat);
      m.setColorAt(i, col);
    });
    m.receiveShadow = true;
    m.castShadow = !m.material.transparent;
    scene.add(m);
  }
  const resize = new ResizeObserver(() => {
    cam.aspect = el.clientWidth / el.clientHeight;
    if(control.capture)cam.setViewOffset(390,844,0,0,390,780);
    cam.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 3, 1170 / el.clientWidth));
    renderer.setSize(el.clientWidth, el.clientHeight);
    dirty = true;
  });
  resize.observe(el);
  let dirty = true,
    frame,
    last = 0,
    from,
    to,
    pan = 0,
    tilt = 0,
    grab,
    blend;
  function pose(k) {
    if (k === undefined)
      return [V(0.25, 4.67, cam.aspect > 1 ? 13.5 : 17.3), V(0.04, 1.35, -3.7)];
    const p = points[k].clone();
    return [V(p.x * 0.23, 1.72, p.z + 4.3), p];
  }
  function at(t) {
    if(extra)return sixPose(world.id,control);
    const { order, seconds } = control;
    let j = Math.min(Math.floor(t / seconds), order.length - 1),
      v = t / seconds - j;
    let a = pose(order[j - 1]),
      b = pose(order[j]),
      f = v < 0.79 ? 0.5 - 0.5 * Math.cos((v / 0.79) * Math.PI) : 1;
    a[0].lerp(b[0], f);
    a[1].lerp(b[1], f);
    a[0].x += Math.sin(v * Math.PI) * 0.11;
    return a;
  }
  // A drag may begin over a label. Keep taps on the label but transfer drags to the camera.
  let spotDrag
  function beginSpot(e){
    if(extra && e.target.closest('.spot')) spotDrag=[e.clientX,e.clientY,pan,tilt]
  }
  function moveSpot(e){
    if(!spotDrag || Math.hypot(spotDrag[0]-e.clientX,spotDrag[1]-e.clientY)<7)return
    grab=spotDrag
    spotDrag=null
    canvas.setPointerCapture(e.pointerId)
    canvas.onpointermove(e)
  }
  const releaseSpot=()=>spotDrag=null
  el.addEventListener('pointerdown',beginSpot)
  el.addEventListener('pointermove',moveSpot)
  el.addEventListener('pointerup',releaseSpot)
  el.addEventListener('pointercancel',releaseSpot)
  canvas.onpointerdown = (e) => {
    grab = [e.clientX, e.clientY, pan, tilt];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (grab) {
      pan = clamp(grab[2] + (e.clientX - grab[0]) * 0.005, -1.4, 1.4);
      tilt = clamp(grab[3] + (e.clientY - grab[1]) * 0.004, -0.58, 0.58);
      dirty = true;
    }
  };
  canvas.onpointerup = canvas.onpointercancel = () => (grab = null);
  if (control.initialPan) {
    [pan, tilt] = control.initialPan;
    control.initialPan = null;
  }
  const look = V();
  function draw(now) {
    frame = requestAnimationFrame(draw);
    const c = control;
    if (screen && lastText !== c.screen) {
      lastText = c.screen;
      screen(c.screen);
      dirty = true;
    }
    if (c.sitChange) {
      if (c.seated) {
        standing = [pan, tilt];
        c.standing = standing;
      }
      transition = {
        start: now,
        pos: cam.position.clone(),
        rotation: cam.quaternion.clone(),
      };
      [pan, tilt] = c.seated ? [0, 0] : standing;
      blend = null;
      c.sitChange = false;
      dirty = true;
    }
    if (!last) last=now;
    if (c.play) {
      c.t = Math.min(
        c.t + Math.min(0.1, (now - last) / 1000),
        c.order.length * c.seconds,
      );
      if (c.t >= c.order.length * c.seconds) c.play = false;
      dirty = true;
    }
    last = now;
    if (c.seek) {
      if (c.seek === 2)
        blend = { at: now - 12, pos: cam.position.clone(), look: look.clone() };
      else blend = null;
      pan = tilt = 0;
      c.seek = 0;
      dirty = true;
    }
    if(c.immersed){
      c.active=Math.max(1,now-c.immersed)
      if(c.active<2100)dirty=true
    }else c.active=0
    if (!dirty && !blend && !transition) return;
    dirty = false;
    const [p, q] = c.seated ? [V(...seat.eye), V(...seat.look)] : at(c.t);
    if (blend) {
      let f = clamp((now - blend.at) / 700, 0, 1);
      if (f === 1) blend = null;
      else {
        p.lerp(blend.pos, (1 - f) ** 2);
        q.lerp(blend.look, (1 - f) ** 2);
      }
    }
    if(c.lens){
      const {side,rise,phase}=c.lens, u=c.t/c.seconds;
      const lateral=q.clone().sub(p); lateral.y=0;
      lateral.normalize().cross(V(0,1,0)).multiplyScalar(side*(extra ? .43 : 1)*Math.cos(Math.PI*u));
      p.add(lateral); p.y+=rise*(.7+.3*Math.sin(phase+u*2*Math.PI));
      q.addScaledVector(lateral,-.2);
    }
    cam.position.copy(p);
    look.copy(q);
    cam.lookAt(q);
    cam.rotateY(pan);
    cam.rotateX(tilt);
    if (transition) {
      const t = clamp((now - transition.start) / 1050, 0, 1),
        f = t * t * (3 - 2 * t);
      cam.position.lerp(transition.pos, 1 - f);
      cam.position.y += Math.sin(Math.PI * t) * 0.65;
      cam.quaternion.slerp(transition.rotation, 1 - f);
      if (t === 1) transition = null;
    }
    c.pan = [pan, tilt];
    canvas.dataset.direction = cam.quaternion
      .toArray()
      .map((v) => v.toFixed(4))
      .join(",");
    if(animate)animate((c.t/c.seconds)%1,c.active);
    renderer.render(scene, cam);
    renderer.shadowMap.autoUpdate = false;
    const used = [];
    const w = el.clientWidth,
      h = el.clientHeight;
    labels.forEach((label, i) => {
      const pt = extra ? V(...extra.pins[i]) : points[i].clone();
      if(!extra)pt.y += i === 0 ? 0.4 : 0.8;
      const cabin=world.id==='matatu' && Math.abs(cam.position.x)<1.35 && Math.abs(cam.position.z)<3.9
      const occluded=world.id==='matatu' && (cabin ? i===1||i===3 : i===0||i===2) ||
        world.id==='bosang' && (cam.position.z<0 ? i===0||i===1 : i===3) ||
        world.id==='suryard' && i===2 && cam.position.y<3.2 ||
        world.id==='tabletop' && i===2 && cam.position.z>-3

      const v = pt.project(cam),
        x = ((v.x + 1) * w) / 2,
        y = ((1 - v.y) * h) / 2;
      const visible =
        !occluded && !c.seated && !c.immersed &&
        !transition &&
        v.z < 1 &&
        v.z > 0 &&
        x > 0 &&
        x < w &&
        y > (extra ? 130 : 85) &&
        y < h - (extra ? 212 : 152) &&
        (!extra || x>42 && x<w-62) &&
        !used.some(([u, t]) => Math.abs(u - x) < 96 && Math.abs(t - y) < 48);
      label.hidden = !visible;
      if (visible) {
        used.push([x, y]);
        label.style.left = clamp(x, 52, w - 52) + "px";
        label.style.top = y + "px";
      }
    });
    update(c.t, c.play);
    if (c.changed) {
      const then = c.changed;
      canvas.dataset.latency = (performance.now() - then).toFixed(2);
      requestAnimationFrame(
        () => (canvas.dataset.nextRaf = (performance.now() - then).toFixed(2)),
      );
      c.changed = 0;
    }
    canvas.dataset.eye = cam.position
      .toArray()
      .map((n) => n.toFixed(2))
      .join(",");
    canvas.dataset.frame = String(+canvas.dataset.frame + 1 || 1);
  }
  let disposed = false;
  assets.then(() => {
    if(disposed)return;
    renderer.shadowMap.needsUpdate = true;
    dirty=true;
    draw(performance.now());
    canvas.dataset.ready="yes";
    canvas.dataset.msaa=renderer.getContext().getParameter(32937);
  });
  return () => {
    disposed=true;
    el.removeEventListener('pointerdown',beginSpot)
    el.removeEventListener('pointermove',moveSpot)
    el.removeEventListener('pointerup',releaseSpot)
    el.removeEventListener('pointercancel',releaseSpot)
    cancelAnimationFrame(frame);
    resize.disconnect();
    scene.dispatchEvent({type:'cleanup'});
    scene.traverse((m) => {
      m.material?.map?.dispose();
      m.material?.dispose();
      m.geometry?.dispose();
      if (m.isInstancedMesh || m.isReflector) m.dispose();
    });
    sun.shadow.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}
