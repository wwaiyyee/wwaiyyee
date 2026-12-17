"use client";

import { useEffect, useRef, type RefObject } from "react";
import gsap from "gsap";
import * as THREE from "three";
import { buildReadingParticles, createGlyphAtlas } from "./particleGeometry";
import { createArcanaWorld } from "./ArcanaWorld";
import { followPhase } from "./scrollJourney";

export type ReadingSceneState = { phase: number; work: number; selected: number; chapter: number; burst: number; velocity: number; paused: boolean };

const vertexShader = `
  attribute vec2 aUv;
  attribute vec4 aData;
  attribute vec3 aRandom, aEye, aCards, aCode, aCamera, aCompass, aFlight;
  uniform float uPhase, uTime, uPointSize, uDpr, uHover, uBurstAge, uVelocity, uWork, uChapter, uEnter, uPresence, uReveal;
  uniform vec2 uArtwork, uOffset, uView, uPointer, uBurstOrigin;
  varying vec2 vUv;
  varying float vAlpha, vGlyph, vMorph;
  mat2 rotate(float angle){float s=sin(angle),c=cos(angle);return mat2(c,-s,s,c);}
  vec3 turn(vec3 p,float angle){p.xz=rotate(angle)*p.xz;return p;}
  vec3 travel(vec3 a,vec3 b,float t){
    float blend=smoothstep(0.,1.,t);
    vec3 swirl=vec3(aRandom.xy*2.4,aRandom.z*3.5);
    swirl.xy=rotate(blend*3.14159+aData.z*2.)*swirl.xy;
    return mix(a,b,blend)+swirl*sin(blend*3.14159);
  }
  void main(){
    float p=uPhase, t=uTime, group=aData.x, seed=aData.z*6.283185;
    vUv=aUv;vGlyph=aData.y;
    vec3 home=vec3(position.xy*uArtwork+uOffset,position.z);
    float isCard=step(.5,group)*(1.-step(3.5,group));
    vec2 pivot=vec2(0.,0.);
    if(group<.5)pivot=vec2(.05,-.25)*uArtwork+uOffset;
    else if(group<3.5)pivot=vec2(-.075+(group-1.)*.082,-.025-(group-1.)*.065)*uArtwork+uOffset;
    else pivot=vec2(.14,.18)*uArtwork+uOffset;
    float floatSpeed=.48+isCard*.34;
    float angle=sin(t*floatSpeed+group*1.9)*mix(.008,.045,isCard);
    if(group>3.5)angle=sin(t*.3)*.025;
    home.xy=pivot+rotate(angle)*(home.xy-pivot);
    home.y+=sin(t*floatSpeed+group*1.9)*mix(.025,.13,isCard);
    home.x+=cos(t*.37+group*1.2)*.025;
    home.z+=sin(t*.7+seed)*.1+isCard*sin(t*.5+group)*.3;
    home.xy+=vec2(sin(t*.9+seed+position.y*12.),cos(t*.7+seed+position.x*9.))*.009;
    if(group>4.5)home.xy+=vec2(sin(t*.4+seed),cos(t*.3+seed))*.16;
    home.xy+=aRandom.xy*(1.-uEnter)*1.4;

    float mobile=step(12.,uView.y);
    vec3 eye=turn(aEye,sin(t*.22)*.13);
    float blink=1.-.91*pow(max(0.,cos(t*.48)),40.);
    eye.y*=blink;
    eye.xy+=vec2(sin(t*.17)*.09,uView.y*.245);
    vec3 fan=aCards;
    fan.xz=rotate(sin(t*.2)*.17+uWork*.4)*fan.xz;
    fan.y+=sin(t*.65+floor(aData.z*3.)*2.)*.08;
    fan.xy=rotate(-.3+sin(t*.2)*.025)*fan.xy;
    fan=fan*mix(1.75,1.15,mobile)+vec3(uView.x*.28,uView.y*.04,-.2);
    vec3 code=turn(aCode,t*.08);
    code=code*1.2+vec3(uView.x*.22,uView.y*.02,0.);
    vec3 camera=turn(aCamera,sin(t*.32)*.3);
    camera.xy=rotate(sin(t*.22)*.05)*camera.xy;
    camera=camera*1.2+vec3(uView.x*.24,uView.y*.08,0.);
    vec3 chapter=mix(turn(aCode,sin(t*.3)*.25),turn(aEye,sin(t*.3)*.2),clamp(uChapter,0.,1.));
    chapter=mix(chapter,turn(aCompass,t*.06),clamp(uChapter-1.,0.,1.));
    chapter=chapter*.85+vec3(uView.x*.35,uView.y*.30,0.);
    vec3 flight=turn(aFlight,sin(t*.4)*.18);
    flight.xy=rotate(sin(t*.35)*.035-.12)*flight.xy;
    flight.y+=sin(t*.7)*.09;
    flight=flight*mix(.9,.68,mobile)+vec3(.45,uView.y*.055,0.);

    vec3 pos=home;
    float alpha=1.;
    if(p<1.){
      float m=clamp((p-.08)/.92,0.,1.);
      vec3 zoom=home*(1.+smoothstep(0.,.55,p)*1.4);
      pos=travel(zoom,eye,m);
      vMorph=smoothstep(.25,.75,p);
      alpha=mix(1.,.65,smoothstep(.35,.9,p));
    }else if(p<2.){
      pos=travel(eye,fan,p-1.);vMorph=1.;alpha=mix(.65,.22,smoothstep(1.1,1.9,p));
    }else if(p<3.){
      pos=travel(fan,code,clamp((p-2.18)/.82,0.,1.));vMorph=1.;alpha=mix(.22,.5,smoothstep(2.2,2.9,p));
    }else if(p<3.85){
      float m=smoothstep(3.2,3.65,p);
      pos=mix(code,camera,m)+aRandom*sin(m*3.14159)*.6;vMorph=1.;alpha=.65;
    }else if(p<4.4){
      pos=travel(camera,chapter,clamp((p-3.85)/.15,0.,1.));vMorph=1.;alpha=mix(.65,.12,smoothstep(3.85,4.,p));
    }else{
      pos=travel(chapter,flight,(p-4.4)/.6);vMorph=1.;alpha=mix(.12,.8,smoothstep(4.4,5.,p));
    }
    vec2 fromPointer=pos.xy-uPointer;
    float distance=length(fromPointer);
    float push=exp(-distance*distance/1.3)*uHover;
    pos.xy+=normalize(fromPointer+vec2(.001))*push*.75;
    pos.z+=push*.7;
    vec2 fromBurst=pos.xy-uBurstOrigin;
    float radius=length(fromBurst),age=max(0.,uBurstAge);
    float wave=exp(-pow((radius-age*4.4)*1.5,2.))*exp(-age*.9)*step(0.,uBurstAge);
    pos.xy+=normalize(fromBurst+vec2(.001))*wave*.85;
    pos.z+=wave*sin(seed+age*5.)*.8;
    pos.xy+=vec2(sin(t*.6+seed),cos(t*.5+seed))*.025*vMorph;
    pos.z+=sin(t*.55+seed)*.1*vMorph;
    pos.xy+=aRandom.xy*clamp(abs(uVelocity),0.,1.)*.12*vMorph;
    float sparse=mix(1.,step(aData.w,.19),vMorph);
    pos+=aRandom*(1.-uReveal)*.4;
    vAlpha=alpha*sparse*uEnter*uPresence*uReveal*(.94+.06*sin(t*1.1+seed));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
    gl_PointSize=mix(uPointSize,7.,vMorph)*uDpr*(1.+push*.28+wave*.2);
  }
`;

const fragmentShader = `
  uniform sampler2D uMap,uGlyphs;
  uniform vec2 uCell,uTileAspect;
  uniform vec3 uInk;
  varying vec2 vUv;
  varying float vAlpha,vGlyph,vMorph;
  void main(){
    vec2 local=vec2(gl_PointCoord.x,1.-gl_PointCoord.y)-.5;
    vec2 tile=local/uTileAspect;
    vec3 source=texture2D(uMap,vUv+tile*uCell).rgb;
    float chroma=max(0.,source.r-source.g-.023);
    float sourceAlpha=clamp(chroma*3.8,0.,1.);
    sourceAlpha*=step(abs(tile.x),.5)*step(abs(tile.y),.5);
    vec2 glyphUv=vec2((vGlyph+gl_PointCoord.x)/16.,1.-gl_PointCoord.y);
    float glyph=texture2D(uGlyphs,glyphUv).a;
    float alpha=mix(sourceAlpha,glyph,vMorph)*vAlpha;
    if(alpha<.006)discard;
    gl_FragColor=vec4(uInk,alpha);
    #include <colorspace_fragment>
  }
`;

const formForPhase = (phase: number) => phase < .65 ? 'hand-and-cards' : phase < 1.65 ? 'observation-lens' : phase < 2.6 ? 'tarot-selection' : phase < 3.65 ? 'astrolabe' : phase < 4.65 ? 'personal-objects' : 'paper-plane';
type Props = { state: RefObject<ReadingSceneState>; motion: boolean; onReady: () => void; onUnavailable: () => void; onSelectProject: (index: number, open: boolean) => void };

/** One continuous world, six camera stops, and a raycastable project-card spread. */
export default function ReadingScene({ state, motion, onReady, onUnavailable, onSelectProject }: Props) {
  const host = useRef<HTMLDivElement>(null), select = useRef(onSelectProject), readyCallback = useRef(onReady), unavailableCallback = useRef(onUnavailable);
  useEffect(() => { select.current = onSelectProject; readyCallback.current = onReady; unavailableCallback.current = onUnavailable; }, [onSelectProject, onReady, onUnavailable]);
  useEffect(() => {
    const element = host.current;
    if (!element || !motion) return;
    let cancelled = false, cleanup = () => {};
    const portfolio = element.closest('.portfolio');
    async function start() {
      if (!element) return;
      let renderer: THREE.WebGLRenderer | undefined, source: THREE.Texture | undefined;
      let world: ReturnType<typeof createArcanaWorld> | undefined;
      try {
        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
        renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor(0, 0);
        source = await new THREE.TextureLoader().loadAsync('/reading/hero-reference.webp');
        await document.fonts.ready;
        if (cancelled) { source.dispose(); renderer.dispose(); return; }
        source.minFilter = THREE.LinearFilter; source.magFilter = THREE.LinearFilter;
        let small = innerWidth < 900;
        const sampled = buildReadingParticles(source.image as HTMLImageElement, small), glyphs = createGlyphAtlas();
        world = createArcanaWorld(glyphs, small);
        const shared = {
          uMap: { value: source }, uGlyphs: { value: glyphs }, uInk: { value: new THREE.Color('#98435d') },
          uCell: { value: new THREE.Vector2(sampled.step / sampled.width, sampled.step / sampled.height) }, uTileAspect: { value: new THREE.Vector2(1, 1) },
          uTime: { value: 0 }, uPointSize: { value: 5 }, uDpr: { value: 1 },
          uArtwork: { value: new THREE.Vector2(16, 10.667) }, uOffset: { value: new THREE.Vector2() }, uView: { value: new THREE.Vector2(16, 10) },
          uPointer: { value: new THREE.Vector2(-100, -100) }, uHover: { value: 0 }, uBurstOrigin: { value: new THREE.Vector2() }, uBurstAge: { value: 100 },
          uVelocity: { value: 0 }, uWork: { value: 0 }, uChapter: { value: 0 }, uEnter: { value: 0 },
        };
        const presence = [1, .55, 0, .23, .35, 0];
        world.stages.forEach((stage, i) => {
          const uniforms = { ...shared, uPhase: { value: i === 4 ? 4.1 : i }, uPresence: { value: presence[i] }, uReveal: world!.reveals[i] };
          const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, transparent: true, depthWrite: false, depthTest: true, uniforms });
          const particles = new THREE.Points(sampled.geometry, material); particles.frustumCulled = false; stage.add(particles);
        });
        const pointer = new THREE.Vector2(-100, -100), easedPointer = pointer.clone(), ndc = new THREE.Vector2();
        let viewHeight = 10, lastFrame = -1, lastMove = -10, burstTime = -100, burstValue = state.current.burst, lost = false, ready = false;
        let elapsed = 0, lastTick = -1, lastStats = -1, form = '', chapter = state.current.chapter;
        let layoutFrame = 0;
        const follower = { value: state.current.phase, velocity: 0 };
        let drag: { index: number; id: number; x: number; moved: boolean; target: HTMLElement } | null = null;
        const resize = () => {
          if (!element || !renderer) return;
          const { width, height } = element.getBoundingClientRect(); if (!width || !height) return;
          small = width < 900;
          const dpr = Math.min(devicePixelRatio, small ? 1.25 : 1.5);
          renderer.setPixelRatio(dpr); renderer.setSize(width, height, false); world?.resize(width, height, dpr);
          viewHeight = 16 * height / width;
          const artWidth = small ? 19.3 : 16, artHeight = small ? artWidth / 1.5 : viewHeight;
          shared.uArtwork.value.set(artWidth, artHeight); shared.uOffset.value.set(small ? -1 : 0, small ? -viewHeight * .11 : 0);
          shared.uView.value.set(16, viewHeight);
          const xScale = artWidth / 16 * width / sampled.width, yScale = artHeight / viewHeight * height / sampled.height, largest = Math.max(xScale, yScale);
          shared.uPointSize.value = sampled.step * largest * 1.02; shared.uTileAspect.value.set(xScale / largest, yScale / largest); shared.uDpr.value = dpr;
        };
        const locate = (event: PointerEvent) => {
          const bounds = element.getBoundingClientRect();
          ndc.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2);
          pointer.set(ndc.x * 8, ndc.y * viewHeight / 2);
        };
        const inSpread = (target: EventTarget | null) => target instanceof Element && Boolean(target.closest('[data-tarot-playground]'));
        const release = (event?: PointerEvent) => {
          if (!drag || event && event.pointerId !== drag.id) return;
          if (event?.type === 'pointerup' && !drag.moved) { select.current(drag.index, drag.index === state.current.selected); element.dataset.lastInteraction = 'select-card'; }
          if (drag.target.hasPointerCapture(drag.id)) drag.target.releasePointerCapture(drag.id);
          drag = null; world?.release(); portfolio?.removeAttribute('data-card-dragging');
        };
        const onPointer = (event: PointerEvent) => {
          if (state.current.paused) return;
          if (event.pointerType === 'mouse' || drag) {
            const first = pointer.x < -50; locate(event); if (first) easedPointer.copy(pointer); lastMove = elapsed;
            if (drag && drag.id === event.pointerId) {
              const dx = event.clientX - drag.x; drag.moved ||= Math.abs(dx) > 7;
              world?.drag(drag.index, THREE.MathUtils.clamp(dx / innerWidth * 8, -1.2, 1.2));
            } else {
              const index = inSpread(event.target) ? world?.pick(ndc) ?? -1 : -1;
              world?.hover(index); portfolio?.setAttribute('data-card-hover', index >= 0 ? 'true' : 'false');
            }
          }
        };
        const onLeave = () => { lastMove = -10; world?.hover(-1); portfolio?.removeAttribute('data-card-hover'); };
        const onBlur = () => { release(); onLeave(); };
        const onDown = (event: PointerEvent) => {
          if (event.button !== 0 || state.current.paused || !(event.target instanceof Element) || event.target.closest('a,button,dialog,input')) return;
          locate(event);
          const index = inSpread(event.target) ? world?.pick(ndc) ?? -1 : -1;
          if (index >= 0 && event.target instanceof HTMLElement) {
            drag = { index, id: event.pointerId, x: event.clientX, moved: false, target: event.target };
            event.target.setPointerCapture(event.pointerId); portfolio?.setAttribute('data-card-dragging', 'true');
          } else { shared.uBurstOrigin.value.copy(pointer); burstTime = elapsed; }
        };
        const onLost = (event: Event) => { event.preventDefault(); lost = true; release(); portfolio?.removeAttribute('data-scene'); };
        const onRestored = () => { lost = false; ready = false; };
        renderer.domElement.setAttribute('aria-hidden', 'true'); element.appendChild(renderer.domElement);
        element.dataset.particleCount = String(sampled.count); element.dataset.particleGroups = sampled.groups.join(',');
        element.dataset.renderMode = 'particles-only'; element.dataset.particleObjects = String(world.particleObjects);
        element.dataset.worldParticleCount = String(world.particleCount);
        renderer.domElement.addEventListener('webglcontextlost', onLost); renderer.domElement.addEventListener('webglcontextrestored', onRestored);
        window.addEventListener('pointermove', onPointer, { passive: true }); window.addEventListener('pointerdown', onDown, { passive: true });
        window.addEventListener('pointerup', release); window.addEventListener('pointercancel', release); window.addEventListener('blur', onBlur);
        document.documentElement.addEventListener('pointerleave', onLeave);
        const observer = new ResizeObserver(resize); observer.observe(element); resize();
        const render = (time: number) => {
          const delta = lastTick < 0 ? 0 : Math.min(time - lastTick, .05); lastTick = time;
          if (cancelled || lost || document.hidden || state.current.paused || !renderer || !world) return;
          elapsed += delta;
          if (small && lastFrame >= 0 && time - lastFrame < 1 / 30) return;
          const firstFrame = lastFrame < 0;
          const frameDelta = firstFrame ? delta : Math.min(time - lastFrame, .08); lastFrame = time;
          if (firstFrame) { follower.value = state.current.phase; follower.velocity = 0; }
          const phase = followPhase(follower, state.current.phase, frameDelta);
          if (phase < 1.9 || phase > 2.3) release();
          easedPointer.lerp(pointer, 1 - Math.exp(-frameDelta * 10)); shared.uPointer.value.copy(easedPointer);
          shared.uHover.value = THREE.MathUtils.lerp(shared.uHover.value, elapsed - lastMove < .25 ? 1 : 0, 1 - Math.exp(-frameDelta * 5));
          if (burstValue !== state.current.burst) { burstValue = state.current.burst; burstTime = elapsed; shared.uBurstOrigin.value.set(0, -viewHeight * .1); }
          chapter = THREE.MathUtils.lerp(chapter, state.current.chapter, 1 - Math.exp(-frameDelta * 4)); shared.uChapter.value = chapter;
          shared.uBurstAge.value = elapsed - burstTime; shared.uTime.value = elapsed;
          shared.uWork.value = state.current.work; shared.uVelocity.value = state.current.velocity; state.current.velocity *= Math.exp(-frameDelta * 3.7);
          shared.uEnter.value = THREE.MathUtils.smoothstep(elapsed, 0, 1.25);
          world.update({ time: elapsed, delta: frameDelta, phase, work: state.current.work, selected: state.current.selected, chapter: state.current.chapter, viewHeight, small, pointer: easedPointer, pointerStrength: shared.uHover.value, burstAge: elapsed - burstTime, burstOrigin: shared.uBurstOrigin.value });
          renderer.render(world.scene, world.camera);
          if (!ready && elapsed > .06) {
            portfolio?.setAttribute('data-scene', 'ready'); ready = true;
            layoutFrame = requestAnimationFrame(() => { if (!cancelled) readyCallback.current(); });
          }
          const nextForm = formForPhase(phase); if (nextForm !== form) { form = nextForm; element.dataset.form = form; }
          if (elapsed - lastStats >= .1) {
            element.dataset.phase = phase.toFixed(2);
            element.dataset.targetPhase = state.current.phase.toFixed(2);
            element.dataset.cameraPosition = world.camera.position.toArray().map(value => value.toFixed(2)).join(',');
            element.dataset.selectedCard = String(state.current.selected); lastStats = elapsed;
          }
        };
        cleanup = () => {
          release(); gsap.ticker.remove(render); observer.disconnect(); cancelAnimationFrame(layoutFrame);
          window.removeEventListener('pointermove', onPointer); window.removeEventListener('pointerdown', onDown); window.removeEventListener('pointerup', release); window.removeEventListener('pointercancel', release); window.removeEventListener('blur', onBlur);
          document.documentElement.removeEventListener('pointerleave', onLeave);
          renderer?.domElement.removeEventListener('webglcontextlost', onLost); renderer?.domElement.removeEventListener('webglcontextrestored', onRestored); renderer?.domElement.remove();
          world?.dispose(); source?.dispose(); glyphs.dispose(); renderer?.dispose();
          portfolio?.removeAttribute('data-scene'); portfolio?.removeAttribute('data-card-hover'); portfolio?.removeAttribute('data-card-dragging');
          for (const key of ['particleCount', 'particleGroups', 'form', 'phase', 'targetPhase', 'cameraPosition', 'selectedCard', 'lastInteraction', 'renderMode', 'particleObjects', 'worldParticleCount']) delete element.dataset[key];
        };
        // Compile every chapter's materials before starting the scroll journey.
        // The original artwork remains visible while the GPU prepares the scene.
        await renderer.compileAsync(world.scene, world.camera);
        if (cancelled) { cleanup(); return; }
        render(0); gsap.ticker.add(render);
      } catch { cleanup(); world?.dispose(); source?.dispose(); renderer?.dispose(); portfolio?.removeAttribute('data-scene'); if (!cancelled) unavailableCallback.current(); }
    }
    void start();
    return () => { cancelled = true; cleanup(); };
  }, [motion, state]);
  return <div className="continuity-canvas" ref={host} aria-hidden="true" />;
}
