'use strict';
/* 금속·유리 질감: 금속에 비칠 어두운 환경, 유리(홀로그램) 재질, 붓결 */
const TIME = { value:0 };       // 움직이는 질감이 함께 쓰는 시간 (app.js 가 매 장면 갱신)
let ENV_SPACE = null;           // 어두운 바탕에 선명한 빛 띠: 금속이 금속답게 번쩍이는 반사 환경

function buildSpaceEnv(pm){
  const env = new THREE.Scene();
  mesh(env, new THREE.BoxGeometry(20,20,20), basic({ color:new THREE.Color(.014,.022,.045), side:THREE.BackSide }));
  const panel = (w,h,col,x,y,z) => plane(env, w,h, basic({ color:new THREE.Color(...col), side:THREE.DoubleSide }), x,y,z).lookAt(0,0,0);
  panel(7,7, [2.3,2.6,3.1], 0,9.4,1);             // 머리 위의 넓은 빛
  panel(1.1,13, [.7,3.4,4.8], -9.2,1,-2);         // 청록 띠
  panel(1.1,12, [3.2,1.0,3.8], 9.2,0,-4);         // 보랏빛 띠
  panel(.8,15, [4.6,4.8,5.2], 5,2,8.4);           // 흰 띠
  panel(.8,9, [4.0,2.5,1.2], -7,-1,7);            // 따뜻한 띠
  panel(12,3.4, [.75,.86,1.1], -1,1.5,9.6);       // 정면의 부드러운 빛
  panel(14,14, [.05,.08,.17], 0,-9.4,0);          // 바닥의 어렴풋한 빛
  panel(13,1.3, [.45,1.3,2.8], 0,-1,-9.4);        // 뒤쪽 가로 띠
  ENV_SPACE = pm.fromScene(env, .02).texture;
}

/* 색이 있는 금속 */
const metal = (color, o={}) => phy({ color, metalness:1, roughness:.2, envMap:ENV_SPACE, envMapIntensity:1.5, clearcoat:.6, clearcoatRoughness:.12, ...o });

/* 유리: 가장자리가 밝게 빛나고, 빛 띠가 비친다. add 를 켜면 홀로그램처럼 빛을 더한다
   color 정면의 색, edge 가장자리의 색, alpha 정면의 진하기, rim 가장자리에서 더하는 진하기, shine 반사광, scan 가로 주사선 */
const GLASS_VERT = `varying vec3 vN; varying vec3 vW;
  void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const GLASS_FRAG = `uniform vec3 color; uniform vec3 edge; uniform float alpha; uniform float rim; uniform float shine; uniform float scan; uniform float time;
  varying vec3 vN; varying vec3 vW;
  void main(){
    vec3 V = normalize(cameraPosition - vW);
    vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
    float f = pow(1.0 - clamp(abs(dot(N,V)), 0.0, 1.0), 2.2);
    vec3 R = reflect(-V, N);
    float s = pow(max(dot(R, normalize(vec3(.45,.75,.5))), 0.0), 38.0) + .7*pow(max(dot(R, normalize(vec3(-.75,.3,.55))), 0.0), 70.0);
    float band = (1.0 - smoothstep(0.0, .09, abs(R.y - .3)))*.34 + (1.0 - smoothstep(0.0, .05, abs(R.y + .34)))*.2;
    vec3 c = mix(color, edge, f) + vec3(s + band*.6) * shine;
    float a = clamp(alpha + f*rim + (s + band*.45)*shine, 0.0, 1.0);
    if (scan > 0.0) a *= .55 + .45*sin(vW.y*scan - time*4.0);
    gl_FragColor = vec4(c, a);
    #include <colorspace_fragment>
  }`;
function glassMat(o={}){
  const v = (value, d) => ({ value: value === undefined ? d : value });
  const m = new THREE.ShaderMaterial({
    uniforms:{ color:{ value:new THREE.Color(o.color || '#9fdcff') }, edge:{ value:new THREE.Color(o.edge || '#ffffff') },
      alpha:v(o.alpha,.08), rim:v(o.rim,.5), shine:v(o.shine,.7), scan:v(o.scan,0), time:TIME },
    vertexShader:GLASS_VERT, fragmentShader:GLASS_FRAG, transparent:true, depthWrite:false,
    side: o.side === undefined ? THREE.FrontSide : o.side, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending });
  m.toneMapped = false; m.forceSinglePass = true; return m;
}
/* 가운데가 밝고 가장자리로 사라지는 빛 방울 */
const halo = (parent, r, color, a, x=0,y=0,z=0) => mesh(parent, new THREE.SphereGeometry(r,24,16), glassMat({ color, edge:color, alpha:a, rim:-a, shine:0, add:true }), x,y,z);

/* 붓으로 긁은 금속의 결 (가로 방향) */
function brushed(x, W, H, n, light, dark){
  for (let i=0;i<n;i++){
    x.fillStyle = rnd() < .5 ? `rgba(255,255,255,${rnd(.015,light)})` : `rgba(0,0,0,${rnd(.015,dark)})`;
    x.fillRect(rnd(-W*.3,W), rnd(H), rnd(W*.1,W*.7), rnd(.7,1.8));
  }
}
