import * as THREE from "three";
import { projects } from "@/data/portfolio";
import { ParticleForm, cardParticles, knotParticles } from "./particleForms";
import { chapterVisibility } from "./scrollJourney";

const TAU = Math.PI * 2;
type WorldFrame = { time: number; delta: number; phase: number; work: number; selected: number; chapter: number; viewHeight: number; small: boolean; pointer: THREE.Vector2; pointerStrength: number; burstAge: number; burstOrigin: THREE.Vector2 };

// Six places in one particle world, joined by a reversible perspective-camera route.
export const chapterPositions = [
  new THREE.Vector3(0, 0, 0), new THREE.Vector3(12, 5, -25),
  new THREE.Vector3(-8, -2, -53), new THREE.Vector3(13, 2, -82),
  new THREE.Vector3(-10, 4, -112), new THREE.Vector3(0, -2, -143),
];

const particleVertex = `
  attribute vec4 aParticle;
  uniform float uTime,uViewport,uDpr,uOpacity,uEnter,uAspect,uPointerStrength,uBurstAge,uReveal;
  uniform vec2 uPointer,uBurstOrigin;
  varying float vAlpha,vGlyph;
  void main(){
    float seed=aParticle.x*6.283185;
    vec3 p=position;
    p+=vec3(sin(seed*3.1),cos(seed*2.7),sin(seed*4.3))*(1.-uReveal)*.42;
    p+=vec3(sin(uTime*.75+seed+position.y*2.),cos(uTime*.6+seed+position.x*2.),sin(uTime*.5+seed))*.009;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    vec4 projected=projectionMatrix*mv;
    vec2 screen=projected.xy/projected.w;
    vec2 delta=(screen-uPointer)*vec2(uAspect,1.);
    float push=exp(-dot(delta,delta)*16.)*uPointerStrength;
    vec2 burst=(screen-uBurstOrigin)*vec2(uAspect,1.);
    float wave=exp(-pow((length(burst)-max(0.,uBurstAge)*1.3)*6.,2.))*exp(-max(0.,uBurstAge)*1.7)*step(0.,uBurstAge);
    mv.xy+=normalize(delta+vec2(.001))*push*.10+normalize(burst+vec2(.001))*wave*.13;
    mv.z+=push*.12+wave*sin(seed)*.15;
    float facing=1.;
    if(abs(aParticle.w)>.5){
      vec3 normal=normalize(mat3(modelViewMatrix)*vec3(0.,0.,aParticle.w));
      facing=smoothstep(-.08,.22,dot(normal,normalize(-mv.xyz)));
    }
    float assemble=smoothstep(0.,.14,uReveal-aParticle.x*.12);
    vAlpha=aParticle.z*uOpacity*uEnter*uReveal*assemble*facing*(.86+.14*sin(uTime*.7+seed));
    vAlpha*=1.-smoothstep(32.,68.,-mv.z);
    vGlyph=floor(aParticle.x*16.);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(aParticle.y*1.25*uViewport*.5*projectionMatrix[1][1]/max(.1,-mv.z),1.35*uDpr,10.*uDpr);
  }
`;
const particleFragment = `
  uniform sampler2D uGlyphs;
  uniform vec3 uInk;
  varying float vAlpha,vGlyph;
  void main(){
    vec2 uv=vec2((vGlyph+gl_PointCoord.x)/16.,1.-gl_PointCoord.y);
    float alpha=texture2D(uGlyphs,uv).a*vAlpha;
    if(alpha<.012)discard;
    gl_FragColor=vec4(uInk,alpha);
    #include <colorspace_fragment>
  }
`;

/** Every visible object is THREE.Points. Card picking uses math, without hidden meshes. */
export function createArcanaWorld(glyphs: THREE.Texture, small: boolean) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 90);
  const stages = chapterPositions.map(position => { const group = new THREE.Group(); group.position.copy(position); scene.add(group); return group; });
  const reveals = stages.map((_, index) => ({ value: index === 0 ? 1 : 0 }));
  const shared = {
    uGlyphs: { value: glyphs }, uInk: { value: new THREE.Color("#98435d") },
    uTime: { value: 0 }, uViewport: { value: 1 }, uDpr: { value: 1 }, uEnter: { value: 0 }, uAspect: { value: 1 },
    uPointer: { value: new THREE.Vector2(-100,-100) }, uPointerStrength: { value: 0 },
    uBurstAge: { value: 100 }, uBurstOrigin: { value: new THREE.Vector2() },
  };
  let particleCount = 0, particleObjects = 0;
  const add = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, opacity = 1) => {
    let branch = parent;
    while (branch.parent && branch.parent !== scene) branch = branch.parent;
    const chapter = stages.indexOf(branch as THREE.Group);
    const reveal = chapter >= 0 ? reveals[chapter] : { value: 1 };
    const material = new THREE.ShaderMaterial({ vertexShader: particleVertex, fragmentShader: particleFragment, transparent: true, depthWrite: false, uniforms: { ...shared, uOpacity: { value: opacity }, uReveal: reveal } });
    const points = new THREE.Points(geometry, material); parent.add(points);
    particleCount += geometry.getAttribute("position").count; particleObjects++;
    return points;
  };
  const ring = (parent: THREE.Group, radius: number, x = 0, y = 0, z = 0, opacity = .85) => {
    const points = add(parent, new ParticleForm().ring(radius, 0, Math.round((small ? 150 : 230)*radius)).geometry(), opacity);
    points.rotation.set(x,y,z); return points;
  };
  const orb = (parent: THREE.Group, radius: number, count: number) => add(parent, new ParticleForm().sphere(radius, Math.round(count*(small ? .65 : 1))).geometry());

  const observation = new THREE.Group(); stages[1].add(observation);
  const lensRings = [ring(observation,1.2),ring(observation,1.55,.65,.2),ring(observation,1.9,-.5,.2)];
  const iris = orb(observation,.48,1150);

  const deck = new THREE.Group(); stages[2].add(deck);
  const cards = projects.map((_, index) => {
    const group = new THREE.Group(); deck.add(group);
    add(group,cardParticles(index,false,small)); add(group,cardParticles(index,true,small));
    const edges = new ParticleForm();
    for (const x of [-1.15,1.15]) for (const y of [-1.76,1.76]) edges.line([x,y,-.043],[x,y,.043]);
    for (const z of [-.043,0,.043]) {
      edges.line([-1.03,-1.86,z],[1.03,-1.86,z],.6,.04); edges.line([-1.03,1.86,z],[1.03,1.86,z],.6,.04);
    }
    add(group,edges.geometry(),.7);
    return { group, angle: Math.PI, drag: 0 };
  });

  const astrolabe = new THREE.Group(); stages[3].add(astrolabe);
  add(astrolabe,knotParticles(small));
  const armillary = [ring(astrolabe,1.8,.75,.15),ring(astrolabe,2.03,-.4,.7),ring(astrolabe,2.2,0,.9,.5)];
  const satellite = orb(astrolabe,.17,220), ticks = new ParticleForm();
  for (let i = 0; i < 24; i++) {
    const a = i/24*TAU, radius = 2.2;
    ticks.line([Math.cos(a)*radius,Math.sin(a)*radius,0],[Math.cos(a)*(radius+(i%3 ? .07 : .15)),Math.sin(a)*(radius+(i%3 ? .07 : .15)),0],.8,.018);
  }
  add(astrolabe,ticks.geometry());

  const personal = new THREE.Group(), photoCamera = new THREE.Group(), compass = new THREE.Group(); stages[4].add(personal); personal.add(photoCamera,compass);
  const cameraBody = new ParticleForm().box(2.7,1.7,.78).box(1.1,.35,.7,[-.25,1,-.01]);
  add(photoCamera,cameraBody.geometry());
  for (let i = 0; i < 5; i++) {
    const barrel = ring(photoCamera,.7-i*.043,0,0,0,.8); barrel.position.set(.35,0,.45+i*.14);
  }
  const glass = new ParticleForm();
  for (let i = 0; i < 500; i++) {
    const r = Math.sqrt(glass.random())*.49, a = glass.random()*TAU;
    glass.point(.35+Math.cos(a)*r,Math.sin(a)*r,1.03,.25+glass.random()*.4,.038);
  }
  add(photoCamera,glass.geometry());
  const shutter = orb(photoCamera,.14,100); shutter.position.set(.95,.91,0);
  ring(compass,1.35); ring(compass,1.13,0,0,.3);
  const needleForm = new ParticleForm().triangle([0,1,.07],[.22,-.7,.07],[0,-.4,.16],180).triangle([0,1,.07],[0,-.4,.16],[-.22,-.7,.07],180);
  const needle = add(compass,needleForm.geometry());

  const flight = new THREE.Group(); stages[5].add(flight);
  const plane = new ParticleForm()
    .triangle([-2,.7,-.25],[2.25,1.3,0],[-.35,-.3,.65],small ? 420 : 750)
    .triangle([-.35,-.3,.65],[2.25,1.3,0],[.3,-1.35,.1],small ? 420 : 750)
    .triangle([-.35,-.3,.65],[.3,-1.35,.1],[-.75,-.75,-.1],200)
    .triangle([-.35,-.3,.65],[-.75,-.75,-.1],[-2,.7,-.25],200);
  add(flight,plane.geometry());
  const flightRings = [ring(flight,2.9,.5,-.4,0,.5),ring(flight,3.2,-.5,.5,0,.5)];

  const dust = new ParticleForm();
  chapterPositions.forEach(origin => { for (let i = 0; i < (small ? 45 : 80); i++) dust.point(origin.x+(dust.random()-.5)*27,origin.y+(dust.random()-.5)*19,origin.z+(dust.random()-.5)*27,.32,.06); });
  add(scene,dust.geometry());
  const path = new THREE.CatmullRomCurve3(chapterPositions,false,"centripetal");
  const cameraPoints = chapterPositions.map((position,i) => position.clone().add(new THREE.Vector3([0,1.5,-.5,2,-1.4,0][i],[0,.7,.2,-.7,.5,0][i],20)));
  const cameraPath = new THREE.CatmullRomCurve3(cameraPoints,false,"centripetal");
  const raycaster = new THREE.Raycaster(), localRay = new THREE.Ray(), cardPlane = new THREE.Plane(new THREE.Vector3(0,0,1),0);
  const inverse = new THREE.Matrix4(), intersection = new THREE.Vector3(), focus = new THREE.Vector3(), cameraPosition = new THREE.Vector3(), target = new THREE.Vector3();
  let hovered = -1, currentPhase = 0, disposed = false;
  return {
    scene,camera,stages,reveals,particleCount,particleObjects,
    pick(ndc: THREE.Vector2) {
      if (currentPhase < 1.93 || currentPhase > 2.3 || !deck.visible) return -1;
      raycaster.setFromCamera(ndc,camera);
      let nearest = Infinity, selected = -1;
      cards.forEach((card,index) => {
        inverse.copy(card.group.matrixWorld).invert(); localRay.copy(raycaster.ray).applyMatrix4(inverse);
        if (!localRay.intersectPlane(cardPlane,intersection) || Math.abs(intersection.x)>1.16 || Math.abs(intersection.y)>1.87) return;
        const distance = intersection.applyMatrix4(card.group.matrixWorld).distanceTo(raycaster.ray.origin);
        if (distance<nearest) { nearest = distance; selected = index; }
      });
      return selected;
    },
    hover(index: number) { hovered = index; },
    drag(index: number,amount: number) { cards[index].drag = amount; },
    release() { cards.forEach(card => { card.drag = 0; }); },
    resize(width: number,height: number,dpr: number) {
      camera.aspect = width/height; camera.fov = THREE.MathUtils.radToDeg(2*Math.atan((16*height/width)/40)); camera.updateProjectionMatrix();
      shared.uViewport.value = height*dpr; shared.uDpr.value = dpr; shared.uAspect.value = width/height;
    },
    update({time,delta,phase,work,selected,chapter,viewHeight,small,pointer,pointerStrength,burstAge,burstOrigin}: WorldFrame) {
      currentPhase = phase;
      const smooth = THREE.MathUtils.smoothstep, follow = 1-Math.exp(-delta*8);
      const travel = THREE.MathUtils.clamp(phase,0,5);
      const t = THREE.MathUtils.clamp(travel/5,0,1);
      path.getPoint(t,focus); cameraPath.getPoint(t,cameraPosition);
      const px = pointer.x < -50 ? 0 : THREE.MathUtils.clamp(pointer.x/8,-1,1), py = pointer.x < -50 ? 0 : THREE.MathUtils.clamp(pointer.y/(viewHeight/2),-1,1);
      const parallax = smooth(phase,.02,.8)*(small ? .15 : .4);
      camera.position.copy(cameraPosition); camera.position.x += px*parallax; camera.position.y += py*parallax*.5;
      camera.lookAt(focus); camera.rotateZ(Math.sin(t*TAU)*(small ? .025 : .065));
      stages.forEach((stage,i) => {
        reveals[i].value = chapterVisibility(travel,i);
        stage.visible = reveals[i].value > .0001;
      });
      observation.position.set(0,viewHeight*.24,0); observation.rotation.y = Math.sin(time*.25)*.25+px*.12;
      lensRings.forEach((points,i) => { points.rotation.z = time*(.08+i*.025); }); iris.scale.y = 1-.7*Math.pow(Math.max(0,Math.cos(time*.45)),40);
      deck.position.set(small ? 0 : 3.15,small ? -viewHeight*.15 : -.15,.1); deck.rotation.set(-.09,-.04+work*.1,-.05); deck.scale.setScalar(small ? 2.25 : 1);
      cards.forEach((card,index) => {
        const offset = ((index-selected+projects.length*1.5)%projects.length)-projects.length/2;
        const active = index===selected, hover = hovered===index ? 1 : 0;
        card.group.position.lerp(target.set(offset*1.45,-Math.abs(offset)*.27+Math.sin(time*.6+index)*.045+hover*.3,active ? 1.1 : -Math.abs(offset)*.85+hover*.75),follow);
        card.angle = THREE.MathUtils.lerp(card.angle,active ? 0 : Math.PI-offset*.18,follow);
        card.group.rotation.set(.06+py*.04,card.angle+card.drag+px*.035,-offset*.1); card.group.scale.lerp(target.setScalar(active ? 1.08 : .94),follow);
      });
      astrolabe.position.set(small ? 4.4 : 4.5,small ? viewHeight*.24 : .4,0); astrolabe.rotation.set(time*.12+py*.1,time*.16+px*.2,.2); astrolabe.scale.setScalar(small ? 1.2 : 1.25);
      armillary.forEach((points,i) => { points.rotation.z = time*(.12+i*.025); }); satellite.position.set(Math.cos(time*.4)*2.2,Math.sin(time*.4)*2.2,.2);
      personal.position.set(small ? 4.6 : 5.4,viewHeight*.30,0); personal.scale.setScalar(small ? .95 : .85); personal.rotation.set(.12,-.3+Math.sin(time*.3)*.15+px*.1,-.1);
      photoCamera.visible = chapter!==1; compass.visible = chapter===1; needle.rotation.z = Math.sin(time*.4)*.25;
      flight.position.set(.2,viewHeight*.055,0); flight.scale.setScalar(small ? .82 : .85); flight.rotation.set(Math.sin(time*.3)*.12,Math.sin(time*.4)*.2+px*.12,-.1+Math.sin(time*.5)*.035);
      flightRings.forEach((points,i) => { points.rotation.z = time*(i ? -.08 : .1); });
      shared.uTime.value = time; shared.uEnter.value = smooth(time,0,1.25); shared.uPointer.value.set(px,py); shared.uPointerStrength.value = pointerStrength;
      shared.uBurstAge.value = burstAge; shared.uBurstOrigin.value.set(burstOrigin.x/8,burstOrigin.y/(viewHeight/2));
      scene.updateMatrixWorld(); camera.updateMatrixWorld();
    },
    dispose() {
      if (disposed) return; disposed = true;
      const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
      scene.traverse(object => { if (object instanceof THREE.Points) { geometries.add(object.geometry); (Array.isArray(object.material) ? object.material : [object.material]).forEach(material => materials.add(material)); } });
      geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose()); scene.clear();
    },
  };
}
