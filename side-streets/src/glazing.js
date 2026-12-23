import * as T from 'three';

// Two strips, one for each side of Main Street. Store the wall colour and
// eave at 50 cm intervals. A single lookup gives the opposite block's
// silhouette in a pane, without rendering the scene a second time.
export function streetscape(sim) {
  const width = 1536,
    left = 2860;
  const data = new Uint8Array(2 * width * 4);
  const depth = new Float32Array(2 * width).fill(50);
  const roads = sim.net.edges.filter(
    (e) => e.name === 'West Main Street' || e.name === 'East Main Street'
  );
  for (const house of sim.townBuildings.values()) {
    const { plan, p, wallColor } = house;
    if (!plan || p.z > -4190) continue;
    const c = new T.Color(wallColor);
    for (const [j, [x, z, h]] of plan.entries()) {
      const [u, w] = plan[(j + 1) % plan.length];
      if (Math.abs(u - x) < 0.21) continue;
      const first = Math.max(0, Math.round((Math.min(x, u) - left) * 2));
      const end = Math.min(width, Math.round((Math.max(x, u) - left) * 2));
      for (let i = first; i < end; i++) {
        const sample = left + i * 0.5 + 0.25;
        const road = roads.find((e) => (e.a.x - sample) * (e.b.x - sample) <= 0 && e.dx !== 0);
        if (!road) continue;
        const line = road.a.z + ((sample - road.a.x) * road.dz) / road.dx;
        const offset = z + ((w - z) * (sample - x)) / (u - x) - line;
        const k = i + (offset > 0 ? width : 0);
        if (depth[k] <= Math.abs(offset)) continue;
        depth[k] = Math.abs(offset);
        data[k * 4] = c.r * 255;
        data[k * 4 + 1] = c.g * 255;
        data[k * 4 + 2] = c.b * 255;
        data[k * 4 + 3] = Math.min(255, (p.y + h) * 7.969);
      }
    }
  }
  const map = new T.DataTexture(data, width, 2, T.RGBAFormat);
  map.needsUpdate = true;
  return map;
}

export const reflection = `
#if defined(COASTAL) && defined(USE_COLOR_ALPHA)
  if(vColor.a<.99) {
    vec3 toPane=townPos-cameraPosition;
    vec3 viewRay=normalize(toPane);
    vec3 faceDir=inverseTransformDirection(normal,viewMatrix);
    vec3 ray=reflect(viewRay,faceDir);
    float facing=abs(dot(viewRay,faceDir));
    vec3 samplePos=townPos+ray*min(55.,18./max(.27,facing));
    vec4 wall=texture2D(streetProfile,vec2((samplePos.x-2860.)/768.,ray.z>0.?.75:.25));
    float glint=smoothstep(-.033,.09,ray.y);
    vec3 reflected=mix(vec3(.14,.142,.135),vec3(.421,.657,.827),glint);
    if(samplePos.y<wall.a*32. && samplePos.y>1. && abs(ray.z)>.11 && townPos.z<-4200.){
      vec2 bays=abs(fract(vec2(samplePos.x/3.41,(samplePos.y-1.4)/3.55))-.5);
      float window=(1.-smoothstep(.148,.213,bays.x))*(1.-smoothstep(.199,.305,bays.y));
      reflected=mix(vec3(.046,.059,.089)+wall.rgb*.545,vec3(.061,.078,.093),window*.74);
    }
    float coverage=(1.-vColor.a)*(.451+.535*pow(max(0.,1.-facing),2.))*(1.-smoothstep(39.,105.,length(toPane)));
    outgoingLight=mix(outgoingLight,reflected,coverage);
    diffuseColor.a=1.;
  }
#endif
`;
