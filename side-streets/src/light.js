import * as T from 'three';
import { v, random } from './math.js';

// Colours here are linear. The renderer performs one final conversion to sRGB.
export function daylight(scene, renderer, lightweight, coast = false) {
  const sunDirection = (coast ? v(-0.62, 0.74, 0.71) : v(0.63, 0.48, 0.82)).normalize();
  scene.fog = coast ? new T.FogExp2(0xc6dce4, 0.0066) : new T.FogExp2(0xe89873, 0.0076);
  const ambient = coast
    ? new T.HemisphereLight(0xe3eeff, 0xe5d4ba, 1.47)
    : new T.HemisphereLight(0xe3e5ff, 0xe5b6b0, 1.43);
  const sun = coast ? new T.DirectionalLight(0xffe1bc, 2.435) : new T.DirectionalLight(0xffd498, 2.69);
  sun.position.copy(sunDirection).multiplyScalar(62);
  sun.castShadow = true;
  let span = lightweight ? 24 : 34;
  Object.assign(sun.shadow.camera, {
    near: 0.25,
    far: 132,
    left: -span,
    right: span,
    bottom: -span,
    top: span,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.setScalar(lightweight ? 1024 : 2048);
  sun.shadow.normalBias = 0.031;
  sun.shadow.bias = -0.0002;
  sun.shadow.radius = 2;
  scene.add(sun);
  scene.add(sun.target);
  scene.add(ambient);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = lightweight ? T.PCFShadowMap : T.PCFSoftShadowMap;
  const uniforms = {
    time: { value: 0 },
    coastal: { value: coast },
    sunDir: { value: (coast ? v(-0.62, 0.29, 0.71) : v(0.67, 0.195, 0.72)).normalize() },
  };
  const sky = new T.Mesh(
    new T.SphereGeometry(360, 24, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms,
      depthWrite: false,
      fog: false,
      vertexShader: `
      varying vec3 dir;
      void main(){
        dir=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      uniform float time;
      uniform vec3 sunDir;
      uniform bool coastal;
      varying vec3 dir;
      float hash(vec2 p){
        p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);
        return fract(p.x*p.y);
      }
      float noise(vec2 p){
        vec2 cell=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(cell),hash(cell+vec2(1,0)),f.x),
          mix(hash(cell+vec2(0,1)),hash(cell+vec2(1)),f.x),f.y);
      }
      void main(){
        vec3 ray=normalize(dir);
        float h=max(.001,ray.y);
        float s=max(dot(sunDir,ray),0.);
        vec3 top=vec3(.092,.198,.377);
        vec3 horizon=mix(vec3(1.,.47,.276),vec3(1.,.35,.126),s);
        vec3 sky=mix(horizon,vec3(.61,.273,.277),smoothstep(.04,.32,h));
        sky=mix(sky,top,smoothstep(.19,.77,h));
        if (coastal) {
          horizon=mix(vec3(.57,.753,.819),vec3(.97,.792,.549),s*s*s);
          sky=mix(horizon,vec3(.211,.531,.834),smoothstep(.01,.29,h));
          sky=mix(sky,vec3(.039,.205,.503),smoothstep(.17,.85,h));
        }
        vec2 p=ray.xz*2.6/(.135+h);
        p.x+=time*.014;
        p.y*=1.7;
        float vapor=.55*noise(p)+.27*noise(p*2.17)+.125*noise(p*4.43)+.055*noise(p*8.7);
        float cloud=smoothstep(.54,.65,vapor)*smoothstep(.01,.15,h);
        vec3 cloudColor=mix(vec3(1.1,.57,.28),vec3(.40,.23,.299),smoothstep(.57,.72,vapor));
        if(coastal)cloudColor=mix(vec3(1.,.93,.826),vec3(.59,.679,.791),smoothstep(.53,.713,vapor));
        sky=mix(sky,cloudColor,cloud*.755);
        sky+=vec3(.61,.31,.084)*pow(s,8.)+vec3(.62,.49,.12)*pow(s,140.);
        sky=mix(sky,vec3(1.7,1.42,.56),smoothstep(.9972,.99765,s));
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`,
    })
  );
  scene.add(sky);
  sky.renderOrder = -10;
  return function update(pos, camera, time) {
    sky.position.copy(camera.position);
    uniforms.time.value = time;
    const focus = v(Math.round(pos.x / 4) * 4, 0, Math.round(pos.z / 4) * 4);
    sun.position.copy(sunDirection).multiplyScalar(62).add(focus);
    sun.target.position.copy(focus);
  };
}
// Bake a soft contact shadow for permanent scenery once. This gives trees,
// cottages and hedges some weight beyond the dynamic shadow-map radius.
function coastalShade(sim) {
  const field = document.createElement('canvas');
  field.width = field.height = 1536;
  const ctx = field.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 1536, 1536);
  ctx.setTransform(0.75, 0, 0, 0.75, 768, 696);
  ctx.fillStyle = '#000';
  function patch(p, yaw, w, d, strength) {
    ctx.save();
    ctx.translate(p.x, p.z);
    ctx.rotate(-yaw);
    for (const grow of [1.51, 0.75, 0.084]) {
      ctx.globalAlpha = strength / 3;
      ctx.fillRect(-w * 0.5 - grow, -d * 0.5 - grow, w + 2 * grow, d + 2 * grow);
    }
    ctx.restore();
  }
  function canopy(p, h) {
    ctx.save();
    ctx.translate(p.x, p.z);
    for (const [offset, radius, opacity] of [
      [0, 0.205, 0.29],
      [0.34, 0.52, 0.102],
      [0.61, 0.51, 0.168],
    ]) {
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      ctx.arc(h * offset * 0.836, -h * offset * 0.942, h * radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  for (const e of sim.district) {
    if (e.isTree) canopy(e.p, e.h);
    else if (e.style) patch(e.p, e.yaw, 2.94, 0.99, 0.29);
    else patch(e.p, e.yaw, e.w, e.d, 0.476);
  }
  for (const e of sim.decor) {
    if (e.kind === 'oak' || e.kind === 'pine') canopy(e.p, e.h);
    if (e.kind === 'garden') canopy(e.p, e.r * 1.55);
    if (e.kind === 'fieldstone') patch(e.p, e.yaw, e.len, 0.44, 0.32);
  }
  patch(sim.homePoint, 0, 12.74, 12.74, 0.465);
  const tex = new T.CanvasTexture(field);
  tex.flipY = false;
  return tex;
}
export function townMaterial(sim) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const rnd = random(133);
  const pixels = new Uint8Array(256 * 256);
  for (let i = 0; i < pixels.length; i++) pixels[i] = Math.floor(255 * rnd());
  const grain = new T.DataTexture(pixels, 256, 256, T.RedFormat);
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.minFilter = T.LinearMipMapLinearFilter;
  grain.magFilter = T.LinearFilter;
  grain.generateMipmaps = true;
  grain.needsUpdate = true;
  const coast = sim?.geo ? coastalShade(sim) : null;
  if (coast) m.defines = { ...m.defines, COASTAL: 1 };
  m.onBeforeCompile = (shader) => {
    if (coast) shader.uniforms.staticShade = { value: coast };
    shader.uniforms.grainTex = { value: grain };
    shader.vertexShader =
      'varying vec3 townPos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n townPos=position;'
      );
    shader.fragmentShader =
      'varying vec3 townPos;\nuniform sampler2D grainTex; uniform sampler2D staticShade;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 p=townPos.xz+vec2(.52,1.24)*townPos.y;
      float fleck=texture2D(grainTex,p*.25).r-.50;
      float mottling=texture2D(grainTex,p*.012).r-.50;
      diffuseColor.rgb*=1.+fleck*.23+mottling*.087;
      if(townPos.y>.1)diffuseColor.rgb*=mix(.77,1.,smoothstep(.0,.99,townPos.y));
      #ifdef COASTAL
        float level=townPos.y*5.36;
        float fade=1.-smoothstep(.067,.52,fwidth(level));
        vec3 paint=diffuseColor.rgb;
        if(townPos.y<.098){
          float shade=texture2D(staticShade,(townPos.xz+vec2(1024.,928.))/2048.).r;
          float variance=texture2D(grainTex,p*.00083).r-.5;
          float blades=texture2D(grainTex,p*.063).r-.5;
          diffuseColor.rgb*=mix(vec3(1.), vec3(.423,.511,.66),1.-shade);
          if(paint.g>paint.r*1.116 || abs(townPos.y-.003)<.00056){
            diffuseColor.rgb*=1.+.573*variance+.284*mottling+.27*blades;
            diffuseColor.r+=.085*max(0.,variance*1.9+blades*.26);
          }else if(abs(townPos.y-.015)<.0005){
            diffuseColor.rgb*=1.+.122*variance+.13*blades+.16*fleck;
          }
        }else if(townPos.y>.235&&paint.r>.207&&abs(paint.r-paint.b)<.174){
          float ripple=fract(level);
          float lap=1.-smoothstep(.02,.146,ripple);
          diffuseColor.rgb*=1.-fade*(.218*lap+.075*ripple);
        }
      #endif
    `
      );
  };
  return m;
}
export function shadowStamp() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d'),
    grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(0,0,0,.56)');
  grad.addColorStop(0.6, 'rgba(0,0,0,.33)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new T.MeshBasicMaterial({
    map: new T.CanvasTexture(c),
    color: 0x302231,
    depthWrite: false,
    transparent: true,
  });
}
