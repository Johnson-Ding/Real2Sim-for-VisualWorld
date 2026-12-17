import { useEffect, useRef } from "react";
import * as T from "three";

// Render only on changes. Alpha composites the model over the local photograph.
export function Lamp3D({ angle = 0 }) {
  const ref = useRef(),
    draw = useRef();
  useEffect(() => {
    const canvas = ref.current;
    const renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    renderer.setSize(480, 500, false);
    const camera = new T.OrthographicCamera(-0.55, 0.55, 0.57, -0.57, 0.1, 20);
    const scene = new T.Scene(),
      body = new T.Group();
    camera.position.set(0, 1.08, 3.8);
    camera.lookAt(0, 0.47, 0);
    scene.add(body, new T.HemisphereLight(0xffede0, 0xf4b18b, 1.32));
    const light = new T.DirectionalLight(0xffefd7, 2.55);
    light.position.set(-2, 4, 2);
    scene.add(light);
    const bounce = new T.DirectionalLight(0xffb368, 1.7);
    bounce.position.set(3, 2, -2);
    scene.add(bounce);
    const enamel = new T.MeshPhongMaterial({
      color: 0xe84b1a,
      shininess: 48,
      specular: 0x69473b,
    });
    const brass = new T.MeshPhongMaterial({ color: 0xcb863a, shininess: 70 });
    const add = (geo, y, mat = enamel, x = 0, z = 0) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z);
      body.add(m);
      return m;
    };
    add(new T.CylinderGeometry(0.223, 0.25, 0.065, 64), 0.041);
    add(new T.CylinderGeometry(0.061, 0.071, 0.535, 48), 0.334);
    add(new T.CylinderGeometry(0.073, 0.073, 0.022, 48), 0.091, brass);
    add(new T.SphereGeometry(0.028, 16, 12), 0.078, brass, 0.135, 0.073);
    add(
      new T.SphereGeometry(0.493, 64, 36, 0, Math.PI * 2, 0, Math.PI / 2),
      0.578,
    ).scale.y = 0.78;
    add(
      new T.CylinderGeometry(0.49, 0.484, 0.018, 64),
      0.573,
      new T.MeshBasicMaterial({ color: 0xffdc8f }),
    );
    const shade = document.createElement("canvas");
    shade.width = shade.height = 128;
    const g = shade.getContext("2d"),
      gradient = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, "#321a10ef");
    gradient.addColorStop(1, "#2b150c00");
    g.fillStyle = gradient;
    g.fillRect(0, 0, 128, 128);
    add(
      new T.PlaneGeometry(1.07, 1.04),
      0,
      new T.MeshBasicMaterial({
        map: new T.CanvasTexture(shade),
        transparent: true,
        depthWrite: false,
      }),
      0.05,
    ).rotation.x = -Math.PI / 2;
    draw.current = (deg) => {
      body.rotation.y = (deg * Math.PI) / 180;
      renderer.render(scene, camera);
    };
    return () => {
      body.children.forEach((m) => {
        m.geometry.dispose();
        m.material.map?.dispose();
        m.material.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }, []);
  useEffect(() => draw.current(angle), [angle]);
  return <canvas ref={ref} className="lampMesh" aria-label="柿红蘑菇灯" />;
}
