import * as T from 'three';
import { v, random } from './math.js';

// Colours here are linear. The renderer performs one final conversion to sRGB.
export function daylight(scene, renderer, lightweight) {
  const sunDirection = v(0.63, 0.48, 0.82).normalize();
  scene.fog = new T.FogExp2(0xe89873, 0.0076);
  const ambient = new T.HemisphereLight(0xe3e5ff, 0xe5b6b0, 1.43);
  const sun = new T.DirectionalLight(0xffd498, 2.69);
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
  const uniforms = { time: { value: 0 }, sunDir: { value: v(0.67, 0.195, 0.72).normalize() } };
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
        vec2 p=ray.xz*2.6/(.135+h);
        p.x+=time*.014;
        p.y*=1.7;
        float vapor=.55*noise(p)+.27*noise(p*2.17)+.125*noise(p*4.43)+.055*noise(p*8.7);
        float cloud=smoothstep(.54,.65,vapor)*smoothstep(.01,.15,h);
        vec3 cloudColor=mix(vec3(1.1,.57,.28),vec3(.40,.23,.299),smoothstep(.57,.72,vapor));
        sky=mix(sky,cloudColor,cloud*.73);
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
export function townMaterial() {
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
  m.onBeforeCompile = (shader) => {
    shader.uniforms.grainTex = { value: grain };
    shader.vertexShader =
      'varying vec3 townPos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n townPos=position;'
      );
    shader.fragmentShader =
      'varying vec3 townPos;\nuniform sampler2D grainTex;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 p=townPos.xz+vec2(.52,1.24)*townPos.y;
      float fleck=texture2D(grainTex,p*.25).r-.50;
      float mottling=texture2D(grainTex,p*.012).r-.50;
      diffuseColor.rgb*=1.+fleck*.23+mottling*.087;
      if(townPos.y>.1)diffuseColor.rgb*=mix(.77,1.,smoothstep(.0,.99,townPos.y));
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
