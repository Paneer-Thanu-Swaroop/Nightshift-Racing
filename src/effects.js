import * as T from "three";
import { Color, V, mesh } from "./car.js";
export const uniform = (value) => ({ value });
export function shade(mat, key, fn) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = function (sh, renderer) {
    prev.call(this, sh, renderer);
    fn(sh);
  };
  mat.customProgramCacheKey = () => key;
}
export function bindMaterials(scene, csm) {
  const done = new Set();
  scene.traverse((o) => {
    const m = o.material;
    if (!m || !m.isMeshStandardMaterial || done.has(m)) return;
    done.add(m);
    csm?.setupMaterial(m);
    if (m.userData.effect) m.userData.effect(m);
    if (m.userData.mirror) {
      const { reflection, flake } = m.userData.mirror;
      shade(m, "coat" + flake, (s) => {
        s.uniforms.probe = uniform(reflection);
        s.fragmentShader =
          "uniform samplerCube probe;\n" +
          s.fragmentShader.replace(
            "#include <opaque_fragment>",
            `
 vec3 eye=normalize(vViewPosition);
 vec3 envDir=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
 vec3 env=textureCube(probe,envDir).rgb;
 float fres=pow(1.0-clamp(dot(normal,eye),0.,1.),3.);
 outgoingLight += env*(.26+.74*fres);
 ${
   flake
     ? `float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 outgoingLight+=smoothstep(.964,1.,grain)*(.15+env)*.89;`
     : ""
 }
 #include <opaque_fragment>`,
          );
      });
    }
  });
}
const noise = `
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
`;
export function sky(scene, m, id, sun, time) {
  let sky = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      zen: uniform(new Color(m[2])),
      horizon: uniform(new Color(m[3])),
      orb: uniform(new Color(m[7])),
      sun: uniform(sun),
      t: time,
    },
    vertexShader:
      "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 dir;uniform vec3 zen,horizon,orb,sun;uniform float t;
 ${noise}
 void main(){vec3 d=normalize(dir);float h=max(0.,d.y);
 vec3 col=mix(horizon,zen,smoothstep(-.06,.48,h));
 vec2 p=d.xz/(.1+h)*3.+vec2(.025*t,0.);
 float f=noise(p)*.51+noise(p*2.)*.3+noise(p*4.4)*.125+noise(p*11.)*.065;
 col+=smoothstep(.41,.82,f)*${m[8] ? "vec3(.64,.58,.56)" : "horizon*.22"}*smoothstep(.0,.1,h);
 float a=distance(d,sun);
 col+=orb*exp(-7.*a)*.86;
 col=mix(col,orb*1.7*(.85+noise(d.xy*92.)*.3),1.-smoothstep(.077,.079,a));
 ${!m[8] ? `col+=vec3(step(.9985,hash(floor(d.xy*520.))))*.68*smoothstep(.08,.4,h);` : ""}
 ${id === 7 ? `col+=vec3(.02,1.,.51)*pow(max(0.,1.-abs(h-.44-.12*sin(d.x*7.+d.z*3.+t*.19))*3.),3.)*(.46+.54*noise(vec2(d.x*75.,t*.26)));` : ""}
 ${id === 2 ? `col*=.37;col+=vec3(.0,.46,.75)*pow(abs(sin(d.x*8.+noise(p)*4.+t*.17)),12.)*h;` : ""}
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
  });
  return mesh(scene, new T.SphereGeometry(660, 40, 24), sky);
}
export function roadShader(m, id, height, probe, quality, time, drops) {
  m.userData.effect = (mat) =>
    shade(mat, "asphalt" + quality + id, (s) => {
      Object.assign(s.uniforms, {
        heightField: uniform(height),
        probe: uniform(probe),
        tick: time,
        impacts: uniform(drops),
      });
      s.vertexShader =
        "varying vec3 wp;varying vec3 axis;attribute vec3 tangentX;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nwp=position;axis=tangentX;",
        );
      s.fragmentShader =
        `varying vec3 wp;varying vec3 axis;uniform sampler2D heightField;uniform samplerCube probe;uniform float tick;uniform vec3 impacts[6];
 ` +
        s.fragmentShader
          .replace(
            "#include <map_fragment>",
            `
 vec3 toEye=normalize(cameraPosition-wp);
 vec2 st=vMapUv;
 float across=(st.x-1.5)*8.;
 float along=st.y*8.;
 ${
   quality
     ? `
 if(distance(wp,cameraPosition)<36.){
 vec2 delta=vec2(dot(toEye,axis),dot(toEye,cross(vec3(0,1,0),axis)))*.0035/max(.22,toEye.y)/9.;
 float layer=0.;vec2 before=st;
 for(int i=0;i<9;i++){
 if(layer>=1.-texture2D(heightField,st).r)break;
 before=st;st-=delta;layer+=.111111;
 }
 float aft=1.-texture2D(heightField,st).r-layer;
 float bef=1.-texture2D(heightField,before).r-layer+.111111;
 st=mix(st,before,clamp(aft/(aft-bef-.0001),0.,1.));
 }`
     : ""
 }
 vec3 tex=texture2D(map,st).rgb;
 diffuseColor.rgb*=tex*1.55+.035;
 float lane=1.-smoothstep(.056,.095,abs(mod(across+3.,6.)-3.));
 float mark=max(lane*step(4.8,mod(along,9.)),1.-smoothstep(.085,.14,abs(abs(across)-10.5)));
 float edge=step(11.,abs(across));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.71,.82),mark);
 diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.76),vec3(.04,.065,.12),step(1.6,mod(along,3.2))),edge);
 `,
          )
          .replace(
            "#include <normal_fragment_maps>",
            T.ShaderChunk.normal_fragment_maps.replaceAll("vNormalMapUv", "st"),
          )
          .replace(
            "#include <opaque_fragment>",
            `
 vec3 wn=inverseTransformDirection(normal,viewMatrix);
 float water=${[0, 2, 4, 7].includes(id) ? "1." : "0."}*(1.-smoothstep(.075,.12,abs(across*.125-.57*sin(along*.14)-.18*cos(along*.127))));
 water*=step(.37,sin(along*.18));
 float ripple=0.;
 if(water>.01){
 for(int j=0;j<6;j++){
 float age=tick-impacts[j].z;
 vec2 radial=wp.xz-impacts[j].xy;
 float r=length(radial);float phase=r-age*2.6;
 float wave=sin(phase*15.)*exp(-abs(phase)*2.)*max(0.,1.-age);
 wn.xz+=radial/(r+.03)*wave*.17;
 ripple+=max(wave,0.);
 }}
 vec3 reflected=reflect(-toEye,normalize(wn));
 vec3 env=textureCube(probe,reflected).rgb;
 float wet=${[0, 2, 4, 7].includes(id) ? ".34" : ".115"}+water*.44;
 outgoingLight=mix(outgoingLight,env,wet*(.16+.84*pow(1.-clamp(toEye.y,0.,1.),2.))*(1.-mark*.75));
 outgoingLight+=vec3(.43,.8,1.)*ripple*.7*water;
 outgoingLight+=mix(vec3(.02,.38,.55),vec3(.61,.01,.23),step(0.,across))*pow(abs(across)/12.,6.)*.6;
 #include <opaque_fragment>`,
          );
    });
}
// Each smoke volume is a sphere. Integrate the noise density and incoming light along the view ray.
export function smokeMaterial(sun, time) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { sun: uniform(sun), time, fade: uniform(0.5) },
    vertexShader: `varying vec3 coord;varying vec3 eye;
 void main(){coord=position;eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 coord;varying vec3 eye;uniform float fade,time;uniform vec3 sun;
 ${noise}
 float density(vec3 p){return max(0.,1.-dot(p,p))*(.28+noise(p.xy*3.+p.z*1.71+time*.46)*.75);}
 void main(){vec3 dir=normalize(coord-eye);float len=max(0.,-2.*dot(dir,coord));
 vec3 color=vec3(0.);float alpha=0.;
 for(int i=0;i<7;i++){vec3 p=coord+dir*(float(i)+.5)*len/7.;
 float den=density(p),light=clamp((den-density(p+sun*.24))*1.8+.5,0.,1.);
 float k=den*len*.26*(1.-alpha);color+=mix(vec3(.12,.16,.28),vec3(.86,.87,1.),light)*k;alpha+=k;}
 gl_FragColor=vec4(color/max(.001,alpha),alpha*fade);
 #include <colorspace_fragment>
 }`,
  });
}
// Reconstruct world positions from the depth buffer. Vehicle motion is relative to the moving chase camera.
export class Post {
  constructor() {
    this.rt = new T.WebGLRenderTarget(1, 1, { depthTexture: new T.DepthTexture(1, 1) });
    this.prev = new T.Matrix4();
    this.inv = new T.Matrix4();
    this.sun = new V();
    this.positions = Array.from({ length: 6 }, () => new V(1e4, 1e4, 1e4));
    this.changes = this.positions.map(() => new V());
    this.last = this.positions.map((p) => p.clone());
    this.scene = new T.Scene();
    this.camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
    let u = (this.u = {
      image: uniform(this.rt.texture),
      depth: uniform(this.rt.depthTexture),
      inverseVP: uniform(this.inv),
      lastVP: uniform(this.prev),
      centers: uniform(this.positions),
      changes: uniform(this.changes),
      amount: uniform(0),
      light: uniform(this.sun),
      rays: uniform(0),
      pixel: uniform(new T.Vector2()),
    });
    this.plane = mesh(
      this.scene,
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: u,
        depthTest: false,
        depthWrite: false,
        vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: `varying vec2 v;uniform sampler2D image,depth;uniform mat4 inverseVP,lastVP;uniform vec3 centers[6],changes[6],light;uniform float amount,rays;uniform vec2 pixel;
 void main(){
 float z=texture2D(depth,v).r;vec4 world=inverseVP*vec4(v*2.-1.,z*2.-1.,1.);vec3 p=world.xyz/world.w;
 vec3 shift=vec3(0.);float blur=amount;
 for(int i=0;i<6;i++){
 vec3 diff=p-centers[i];
 if(dot(diff.xz,diff.xz)<7.5&&diff.y>0.04&&diff.y<2.2){shift=changes[i];if(i==0)blur=0.;}
 }
 vec4 old=lastVP*vec4(p-shift,1.);
 vec2 vel=clamp(v-(old.xy/old.w*.5+.5),vec2(-.05),vec2(.05))*blur;
 vec3 col=texture2D(image,v).rgb;
 if(blur>.0){for(int i=1;i<6;i++)col+=texture2D(image,v-vel*float(i)*.18).rgb;col/=6.;}
 vec2 delta=light.xy-v;
 float shafts=0.;
 if(rays>0.){
 for(int i=0;i<18;i++){
 vec2 q=v+delta*float(i)*.051;
 float open=step(.99967,texture2D(depth,q).r);
 shafts+=open*(.02+.023*float(i)/18.)*max(0.,1.-length(q-.5)*1.42);
 }
 col+=vec3(1.,.78,.58)*shafts*rays*max(0.,1.-length(delta)*1.37);
 }
 vec3 glow=vec3(0.);
 for(int j=0;j<8;j++){float a=float(j)*2.39996;vec2 tap=pixel*vec2(cos(a),sin(a))*(float(j)+1.)*1.15;vec3 c=texture2D(image,v+tap).rgb;glow+=c*smoothstep(.7,1.,max(c.r,max(c.g,c.b)));}
 col+=glow*.058;
 col*=1.06-.42*dot(v-.5,v-.5);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
      }),
    );
  }
  render(r, scene, cam, vehicles, sun, dt, blur) {
    const size = r.getDrawingBufferSize(new T.Vector2());
    this.rt.setSize(size.x, size.y);
    this.u.pixel.value.set(1 / size.x, 1 / size.y);
    r.setRenderTarget(this.rt);
    r.render(scene, cam);
    r.setRenderTarget(null);
    const vp = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    this.inv.copy(vp).invert();
    vehicles.forEach(({ root }, i) => {
      this.positions[i].copy(root.position);
      this.changes[i].subVectors(root.position, this.last[i]);
      this.last[i].copy(root.position);
    });
    this.sun.copy(sun).multiplyScalar(500).add(cam.position).project(cam);
    this.sun.multiplyScalar(0.5).addScalar(0.5);
    this.u.rays.value = Math.max(0, cam.getWorldDirection(new V()).dot(sun) - 0.56) * 0.91;
    this.u.amount.value = blur && this.started ? Math.min(0.66, 0.009 / Math.max(0.004, dt)) : 0;
    r.render(this.scene, this.camera);
    this.prev.copy(vp);
    this.started = true;
  }
  dispose() {
    this.rt.dispose();
    this.plane.geometry.dispose();
    this.plane.material.dispose();
  }
}
