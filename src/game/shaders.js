export const NOISE = /* glsl */ `
float hash(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){
  vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i+vec3(0,0,0)),hash(i+vec3(1,0,0)),f.x),
                 mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),
                 mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*noise(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=.5; } return s; }
`;

// ───────── Planet surface (all 5 spherical worlds in one shader) ─────────
export const planetVert = /* glsl */ `
varying vec3 vDir; varying vec3 vNormalW; varying vec3 vPosW;
void main(){
  vDir = position;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vec4 w = modelMatrix * vec4(position,1.0);
  vPosW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export const planetFrag = /* glsl */ `
uniform int uType; uniform float uSeed; uniform float uTime; uniform float uCrack;
uniform vec3 uSun; uniform vec3 uHot; uniform vec3 uAtm; uniform float uRim;
varying vec3 vDir; varying vec3 vNormalW; varying vec3 vPosW;
${NOISE}
void main(){
  vec3 d = normalize(vDir);
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vPosW);
  if(uType==4){ N = normalize(cross(dFdx(vPosW), dFdy(vPosW))); if(dot(N,V)<0.) N=-N; }
  vec3 L = normalize(uSun);
  float ndl = dot(N,L);
  float diff = max(ndl,0.0);
  vec3 albedo = vec3(.5); float spec = 0.0; float specPow = 40.0; vec3 emis = vec3(0.0);

  if(uType==0){ // EARTH
    float h = fbm(d*2.6+uSeed);
    float land = smoothstep(.50,.535,h);
    vec3 ocean = mix(vec3(.01,.05,.22), vec3(.03,.22,.55), smoothstep(.25,.5,h));
    vec3 grass = mix(vec3(.07,.27,.07), vec3(.40,.32,.16), smoothstep(.56,.74,h));
    albedo = mix(ocean, grass, land);
    float polar = smoothstep(.80,.93,abs(d.y)); albedo = mix(albedo, vec3(.92), polar);
    spec = (1.0-land)*.9; specPow = 60.0;
    float cl = fbm(d*4.2 + vec3(uTime*.015,0.,0.) + 11.0);
    float clouds = smoothstep(.52,.76,cl);
    albedo = mix(albedo, vec3(1.0), clouds*.88); spec *= (1.0-clouds);
    float night = smoothstep(.12,-.2,ndl);
    emis = vec3(1.0,.72,.32) * land * smoothstep(.62,.78,fbm(d*16.)) * night * (1.0-clouds) * 1.6;
  } else if(uType==1){ // MARS
    float h = fbm(d*3.2+uSeed), h2 = fbm(d*9.0+uSeed*2.0);
    albedo = mix(vec3(.30,.09,.04), vec3(.82,.42,.21), smoothstep(.3,.7,h));
    albedo *= .72+.55*h2;
    albedo = mix(albedo, vec3(.17,.06,.045), smoothstep(.55,.72,fbm(d*2.1+vec3(7.,3.,1.)))*.75);
    albedo *= 1.0 - smoothstep(.025,.0,abs(fbm(d*4.0+vec3(2.,8.,5.))-.5))*.6;
    albedo = mix(albedo, vec3(.92,.9,.88), smoothstep(.87,.95,abs(d.y)));
    spec = .04;
  } else if(uType==2){ // NEPTUNE
    float warp = fbm(d*3.0+uSeed)*.5;
    float band = sin((d.y+warp*.35)*20.0)*.5+.5;
    float fine = fbm(d*vec3(2.,14.,2.)+uSeed);
    albedo = mix(vec3(.02,.07,.40), vec3(.10,.40,.96), clamp(band*.55+fine*.6,0.,1.));
    vec3 sc = normalize(vec3(.6,-.25,.75)); float sd = length((d-sc)*vec3(1.,2.4,1.));
    albedo = mix(albedo, vec3(.01,.04,.22), smoothstep(.28,.1,sd));
    albedo += vec3(.5,.7,1.)*smoothstep(.62,.82,fbm(d*5.0+vec3(uTime*.02,0.,0.)))*.35;
    spec = .3; specPow = 30.0;
  } else if(uType==3){ // SATURN
    float warp = fbm(d*2.5+uSeed)*.25;
    float b1 = noise(vec3(d.y*13.0+warp*3.0, uSeed, 0.));
    float b2 = noise(vec3(d.y*34.0+warp*5.0, uSeed+3., 1.));
    float band = clamp(b1*.75+b2*.35,0.,1.);
    albedo = mix(vec3(.50,.34,.15), vec3(.97,.84,.56), band);
    albedo *= .88+.24*fbm(d*vec3(3.,18.,3.));
    spec = .08;
  } else { // CRYSTAL
    float h = fbm(d*3.0+uSeed);
    vec3 deep = vec3(.05,.09,.38), mid = vec3(.12,.58,.98), hi = vec3(.78,.36,.96);
    albedo = mix(mix(deep, mid, clamp(h*1.5,0.,1.)), hi, smoothstep(.55,.8,fbm(d*5.0+9.0)));
    spec = 1.6; specPow = 70.0;
    float fr = pow(1.0-max(dot(N,V),0.),2.0);
    emis += vec3(.25,.75,1.0)*fr*1.3;
    emis += vec3(.5,.9,1.0)*smoothstep(.07,.0,abs(fbm(d*7.0+2.0)-.5))*1.8;
  }

  // pre-burst cracking: glowing fault lines + overall heat
  float vein = smoothstep(.075,.0,abs(fbm(d*5.5+uSeed*1.7)-.5));
  emis += uHot*(vein*5.0*uCrack + uCrack*uCrack*1.1);

  vec3 col = albedo*(diff*vec3(1.0,.96,.9)*1.25 + vec3(.035,.05,.09));
  vec3 H = normalize(L+V);
  col += spec*pow(max(dot(N,H),0.),specPow)*diff;
  float fres = pow(1.0-max(dot(N,V),0.),3.0);
  col += uAtm*fres*uRim*(.25+.75*smoothstep(-.2,.5,ndl));
  col += emis;
  gl_FragColor = vec4(col,1.0);
}`;

// ───────── Atmosphere glow (back-faces of a slightly larger sphere) ─────────
export const atmoVert = /* glsl */ `
varying vec3 vN; varying vec3 vV; varying vec3 vNW;
void main(){
  vN = normalize(normalMatrix*normal);
  vNW = normalize(mat3(modelMatrix)*normal);
  vec4 mv = modelViewMatrix*vec4(position,1.0);
  vV = -mv.xyz;
  gl_Position = projectionMatrix*mv;
}`;
export const atmoFrag = /* glsl */ `
uniform vec3 uColor; uniform float uIntensity; uniform float uPower; uniform float uC0; uniform vec3 uSun; uniform float uBoost;
varying vec3 vN; varying vec3 vV; varying vec3 vNW;
void main(){
  float c = -dot(normalize(vN), normalize(vV));
  float f = pow(smoothstep(0.0,uC0,c), uPower);
  float lit = .3+.7*smoothstep(-.35,.6,dot(normalize(-vNW), normalize(uSun)));
  gl_FragColor = vec4(uColor*uIntensity*lit*(1.0+uBoost*2.0), clamp(f,0.,1.));
}`;

// ───────── Saturn rings ─────────
export const ringVert = /* glsl */ `
varying vec3 vP; varying vec3 vPosW;
void main(){ vP = position; vec4 w = modelMatrix*vec4(position,1.0); vPosW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;
export const ringFrag = /* glsl */ `
uniform float uInner; uniform float uOuter; uniform float uSeed;
varying vec3 vP; varying vec3 vPosW;
${NOISE}
void main(){
  float r = (length(vP.xy)-uInner)/(uOuter-uInner);
  float b = noise(vec3(r*38.0,uSeed,0.))*.6 + noise(vec3(r*110.0,uSeed,4.))*.4;
  float a = smoothstep(0.0,.06,r)*smoothstep(1.0,.88,r)*(.25+.75*b);
  a *= 1.0 - smoothstep(.035,.0,abs(r-.60))*.95;
  vec3 col = mix(vec3(.55,.42,.24), vec3(.95,.84,.62), b);
  gl_FragColor = vec4(col*.95, a*.9);
}`;

// ───────── Sky bake (nebula, milky-way band, galaxies, sun) ─────────
export const skyVert = /* glsl */ `
varying vec3 vDir;
void main(){ vDir = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
export const skyFrag = /* glsl */ `
varying vec3 vDir;
${NOISE}
void main(){
  vec3 d = normalize(vDir);
  vec3 col = vec3(.003,.005,.016);
  float a = smoothstep(.38,.8,fbm(d*1.7+vec3(0.,2.,5.)));
  col += mix(vec3(.04,.07,.34), vec3(.32,.05,.46), fbm(d*2.4+3.0)) * a * .6;
  float b = smoothstep(.46,.86,fbm(d*3.1+vec3(9.,1.,3.)));
  col += vec3(.0,.34,.55)*b*b*.4;
  float c = max(fbm(d*2.0+20.0)-.52,0.0)*2.0;
  col += vec3(.55,.08,.38)*c*c*.5;
  float band = exp(-pow(dot(d, normalize(vec3(.3,1.,.2)))*3.2,2.0));
  col += band*(fbm(d*7.0)*.55+.12)*vec3(.22,.28,.5)*.55;
  col += band*pow(fbm(d*22.0),3.0)*vec3(.9,.95,1.)*.35;
  gl_FragColor = vec4(col,1.0);
}`;
export const galaxyVert = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
export const galaxyFrag = /* glsl */ `
uniform vec3 uTint; uniform float uSeed;
varying vec2 vUv;
${NOISE}
void main(){
  vec2 p = (vUv-.5)*2.0; float r = length(p); float ang = atan(p.y,p.x);
  float arms = pow(.5+.5*sin(2.0*ang - 7.5*log(r+.04) + uSeed), 3.0);
  float disk = exp(-r*2.6); float core = exp(-r*9.0);
  float dust = fbm(vec3(p*5.0,uSeed));
  float v = (arms*disk*(.5+dust) + core*1.6) * smoothstep(1.0,.55,r);
  vec3 col = mix(uTint, vec3(1.0,.86,.62), clamp(core*1.3,0.,1.)) * v;
  gl_FragColor = vec4(col*1.1, v);
}`;
export const glowFrag = /* glsl */ `
uniform vec3 uColor; uniform float uPow;
varying vec2 vUv;
void main(){ float d = length(vUv-.5)*2.0; float g = pow(clamp(1.0-d,0.,1.), uPow); gl_FragColor = vec4(uColor*g, g); }`;
