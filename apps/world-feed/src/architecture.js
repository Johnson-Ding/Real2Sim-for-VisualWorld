import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { gunzipSync } from "three/examples/jsm/libs/fflate.module.js";
import garden from "./models/garden.json";
import market from "./models/market.json";
import bank from "./models/bank.json";

const textures = import.meta.glob("../studio/maps/*.{jpg,png}", {
  eager: true, query: "?inline", import: "default"
});
const models = { garden, market, bank };
for(const [path,model] of Object.entries(import.meta.glob("./six/*.json",{eager:true,import:'default'})))models[path.split('/').pop().split('.')[0]]=model;
const decoded = new Map();
function load(key) {
  const url = textures["../studio/maps/"+key+(key==="spray"?".png":".jpg")];
  if (!url) return;
  if (!decoded.has(key)) {
    const im = new Image();
    im.src = url;
    decoded.set(key, im);
  }
  return decoded.get(key);
}

function reflection(geo, river, capture) {
  geo.computeBoundingBox();
  const box = geo.boundingBox, center = box.getCenter(new T.Vector3());
  const size = box.getSize(new T.Vector3());
  const width = capture ? 1080 : Math.min(800, Math.ceil(innerWidth * devicePixelRatio));
  const water = new Reflector(new T.PlaneGeometry(size.x, size.z), {
    textureWidth: width, textureHeight: width*2,
    multisample: capture ? 4 : 0, clipBias: 0.001, color:0xa8babd
  });
  water.position.set(center.x,box.max.y,center.z);
  water.rotateX(-Math.PI/2);
  water.material.onBeforeCompile = (shader) => {
    shader.vertexShader = "varying vec2 surface;\n"+shader.vertexShader.replace(
      "vUv = textureMatrix", "surface = position.xy; vUv = textureMatrix");
    shader.fragmentShader = "varying vec2 surface;\n"+shader.fragmentShader.replace(
      "vec4 base = texture2DProj( tDiffuse, vUv );",
      `vec2 p = surface;
       float wave = sin(p.y*21.+p.x*1.2+sin(p.x*4.2))*.56 +
                     cos(p.y*48.+p.x*3.8+cos(p.x*6.))*.24 +
                     sin(72.*p.y+sin(p.x*3.)*2.)*.13;
       vec2 st = vUv.xy/vUv.w + vec2(.23,1.)*wave*${river?".009":".0028"};
       vec4 base = texture2D(tDiffuse,st);
       base.rgb = mix(vec3(.032,.112,.114),base.rgb, ${river?".62":".78"}); `);
  };
  return water;
}

export function architecture(scene,id,capture) {
  const [batches, encoded] = models[id];
  const bytes = gunzipSync(Uint8Array.from(atob(encoded), c=>c.charCodeAt(0)));
  const data = new DataView(bytes.buffer,bytes.byteOffset);
  const colors = new T.Color(), pending=[];
  let offset=0;
  for (const [batch,count,n] of batches) {
    const key=batch.replace(/^cabin_/,"");
    const positions=new Float32Array(count*3), normals=new Int8Array(count*3),
      rgb=new Uint8Array(count*3), uv=new Float32Array(count*2);
    for(let j=0;j<count;j++,offset+=24) {
      for(let k=0;k<3;k++){
        positions[j*3+k]=data.getFloat32(offset+k*4,true);
        normals[j*3+k]=data.getInt8(offset+16+k);
      }
      uv[2*j]=data.getInt16(offset+12,true)/1024;
      uv[2*j+1]=data.getInt16(offset+14,true)/1024;
      colors.setRGB(...[19,20,21].map(k=>data.getUint8(offset+k)/255),T.SRGBColorSpace);
      rgb[3*j]=Math.round(255*colors.r);
      rgb[3*j+1]=Math.round(255*colors.g);
      rgb[3*j+2]=Math.round(255*colors.b);
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.BufferAttribute(positions,3));
    g.setAttribute("normal",new T.BufferAttribute(normals,3,true));
    g.setAttribute("color",new T.BufferAttribute(rgb,3,true));
    g.setAttribute("uv",new T.BufferAttribute(uv,2));
    g.setIndex(new T.BufferAttribute(new Uint32Array(bytes.buffer,bytes.byteOffset+offset,n),1));
    offset+=4*n;
    if(key==="water") {
      scene.add(reflection(g,["bank","ipanema","suryard","tabletop"].includes(id),capture));
      continue;
    }
    const props={vertexColors:true,side: ["garden","market","bank"].includes(id)?T.FrontSide:T.DoubleSide};
    const im=load(key);
    if(im){
      const map=new T.Texture(im);
      map.colorSpace=T.SRGBColorSpace;
      map.wrapS=map.wrapT=T.RepeatWrapping;
      map.anisotropy=8;
      if(im.complete && im.naturalWidth)map.needsUpdate=true;
      else pending.push(im.decode().then(()=>map.needsUpdate=true));
      props.map=map;
    }
    let mat;
    if (key==="spray") {
      mat=new T.MeshLambertMaterial({...props,side:T.DoubleSide,alphaTest:.43,alphaToCoverage:true,emissive:0x131b06});
    } else if(key==="glass"||key==="skylight") {
      mat=new T.MeshPhongMaterial({color:0x8ab3c1,specular:0xbcd4e8,shininess:67,transparent:true,depthWrite:false,opacity:key==="glass"?.34:.2});
    } else if(key==="glow") mat=new T.MeshBasicMaterial({color:0xffdda0});
    else if(key==="vermilion") mat=new T.MeshPhongMaterial({...props,color:0xc62b0a,shininess:54,specular:0x996345});
    else mat=new T.MeshLambertMaterial(props);
    if(key==="vermilion" || key==="glass") {
      mat.onBeforeCompile = shader=>{
        shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
          vec3 dir = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
          float rim = pow(1.-max(0.,dot(normalize(vViewPosition),normal)),3.);
          vec3 env = mix(vec3(.075,.054,.04),vec3(.67,.84,.98),smoothstep(.08,.65,dir.y));
          float stripe = smoothstep(.72,.77,dir.y)*(1.-smoothstep(.79,.87,dir.y));
          outgoingLight += env*(.03+.34*rim+stripe*.18);
          #include <opaque_fragment>
        `);
      };
    }
    if(id==='tabletop'&&batch==='solid')mat.onBeforeCompile=shader=>{
      shader.vertexShader="varying vec3 loc;\n"+shader.vertexShader.replace("#include <begin_vertex>","loc=position;\n#include <begin_vertex>")
      shader.fragmentShader="varying vec3 loc;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
        if(loc.y < -16. && loc.z > -29.5 && abs(normalize(cross(dFdx(loc),dFdy(loc))).y)<.15) {
          vec2 st=fract(vec2(loc.x+loc.z,loc.y)*vec2(4.2,3.1));
          float win=smoothstep(.23,.28,st.y)*(1.-smoothstep(.72,.78,st.y))*smoothstep(.23,.27,st.x);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.023,.09,.13),win*.9);
        }`)
    }
    if(id==='rumsky'&&key==='solid')mat.onBeforeCompile=shader=>{
      shader.vertexShader="varying vec3 loc;\n"+shader.vertexShader.replace("#include <begin_vertex>","loc=position;\n#include <begin_vertex>")
      shader.fragmentShader="varying vec3 loc;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
       float t=loc.y+sin(loc.x*.92)*.21+sin(loc.z*.51)*.47+sin(loc.x*4.4)*.019;
       float s=sin(t*12.)*.12+sin(t*47.)*.085+cos(t*4.)*.17+sin(t*177.)*.063;
       diffuseColor.rgb*=1.+s*smoothstep(3.,6.,length(loc.xz));`)
    }
    const mesh=new T.Mesh(g,mat);
    mesh.name=batch;
    mesh.castShadow=!mat.transparent;
    mesh.receiveShadow=true;
    scene.add(mesh);
  }
  return Promise.all(pending);
}
