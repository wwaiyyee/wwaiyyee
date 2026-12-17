"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Check, Copy, Moon, Volume2, VolumeX, X } from "lucide-react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { chapters, findProject, interests, profile, projects, readingCopy, type PortfolioProject } from "@/data/portfolio";
import type { ReadingSceneState } from "./ReadingScene";
import HeroArtwork from "./HeroArtwork";
import TextMotion from "./TextMotion";
import IntroScreen from "./IntroScreen";
import { createJourneyStops, phaseAtScroll, type JourneyStop } from "./scrollJourney";

gsap.registerPlugin(ScrollTrigger, useGSAP);
const ReadingScene = dynamic(() => import("./ReadingScene"), { ssr: false });
const sectionNames = ["home", "about", "work", "connect"] as const;


export default function Portfolio() {
  const root = useRef<HTMLDivElement>(null);
  const home = useRef<HTMLElement>(null);
  const work = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const story = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLElement>(null);
  const lenis = useRef<Lenis | null>(null);
  const triggerButton = useRef<HTMLElement | null>(null);
  const projectScroll = useRef<number | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const scene = useRef<ReadingSceneState>({ phase: 0, work: 0, selected: 0, chapter: 0, burst: 0, velocity: 0, paused: false });
  const [motion, setMotion] = useState<boolean | null>(null);
  const [activeSection, setActiveSection] = useState<string>("home");
  const [chapter, setChapter] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [activeProject, setActiveProject] = useState<PortfolioProject | null>(null);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState("");
  const [introPhase, setIntroPhase] = useState<"waiting" | "leaving" | "entered">("waiting");
  const [entryReady, setEntryReady] = useState(false);
  const [scenePrepared, setScenePrepared] = useState(false);
  const introEntered = introPhase === "entered";
  const introRevealing = introPhase !== "waiting";
  const textMotion = motion === true;

  useEffect(() => {
    if (introEntered) return;
    // A failed or slow WebGL setup must never trap visitors on the welcome screen.
    const fallback = window.setTimeout(() => setEntryReady(true), 6500);
    return () => window.clearTimeout(fallback);
  }, [introEntered]);

  useEffect(() => {
    if (motion === null || motion && !scenePrepared) return;
    let cancelled = false;
    void document.fonts.ready.then(() => { if (!cancelled) setEntryReady(true); });
    return () => { cancelled = true; };
  }, [motion, scenePrepared]);

  const finishIntro = useCallback(() => {
    setIntroPhase("entered");
    requestAnimationFrame(() => main.current?.focus({ preventScroll: true }));
  }, []);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      let saved: string | null = null;
      try { saved = localStorage.getItem("reading-motion"); } catch {}
      setMotion(saved ? saved === "full" : !preference.matches);
    };
    update(); preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const sync = () => {
      const project = findProject(new URLSearchParams(location.search).get("project"));
      setActiveProject(project ?? null); setGalleryIndex(0);
      if (project) setActiveIndex(projects.indexOf(project));
      else if (projectScroll.current !== null) {
        const top = projectScroll.current; projectScroll.current = null;
        requestAnimationFrame(() => {
          if (lenis.current) lenis.current.scrollTo(top, { immediate: true });
          else window.scrollTo({ top, behavior: "instant" });
          triggerButton.current?.focus({ preventScroll: true });
        });
      }
    };
    sync(); window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  useEffect(() => {
    const sections = sectionNames.map(name => document.getElementById(name)).filter((element): element is HTMLElement => Boolean(element));
    let frame = 0;
    const update = () => {
      frame = 0;
      const marker = window.innerHeight * .42;
      const passed = sections.map(section => ({ id: section.id, top: section.getBoundingClientRect().top }))
        .filter(section => section.top <= marker).sort((a, b) => b.top - a.top);
      setActiveSection(passed[0]?.id ?? "home");
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); };
  }, []);

  useEffect(() => {
    if (!motion || !window.matchMedia("(min-width: 900px) and (pointer: fine)").matches) return;
    const scroller = new Lenis({ duration: 1.1, smoothWheel: true, syncTouch: false, anchors: false, prevent: node => Boolean(node.closest("[data-lenis-prevent]")) });
    lenis.current = scroller; scroller.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => scroller.raf(time * 1000);
    gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); scroller.destroy(); lenis.current = null; };
  }, [motion]);

  useEffect(() => {
    if (!introEntered || activeProject) lenis.current?.stop(); else lenis.current?.start();
  }, [motion, introEntered, activeProject]);

  useGSAP(() => {
    if (!motion || !introRevealing) return;
    gsap.from(".hero-role, .hero-title", { y: 12, opacity: 0, duration: .95, stagger: .09, ease: "power2.out" });
  }, { scope: root, dependencies: [motion, introRevealing], revertOnUpdate: true });

  useGSAP(() => {
    if (!motion) { scene.current.phase = 0; return; }
    const media = gsap.matchMedia();
    gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach(element => {
      gsap.from(element, { y: 20, opacity: 0, duration: .8, ease: "power2.out", scrollTrigger: { trigger: element, start: "top 92%", once: true } });
    });
    gsap.utils.toArray<HTMLElement>("[data-text-block]").forEach(element => {
      gsap.timeline({ scrollTrigger: { trigger: element, start: "top 94%", end: "bottom 4%", scrub: .45 } })
        .fromTo(element, { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: .24, ease: "power2.out" }, 0)
        .to(element, { y: -22, opacity: 0, duration: .2, ease: "power2.in" }, .8);
    });
    let journey: JourneyStop[] = [];
    const measure = () => {
      const top = (id: string) => { const element = document.getElementById(id); return element ? element.getBoundingClientRect().top + window.scrollY : 0; };
      journey = createJourneyStops({ story: top("introduction"), work: top("work"), workEnd: top("work") + (work.current?.offsetHeight ?? 0) - innerHeight, skills: top("perspectives"), about: top("about"), connect: top("connect") }, innerHeight);
    };
    const updatePhase = () => {
      scene.current.phase = phaseAtScroll(window.scrollY, journey);
    };
    measure();
    ScrollTrigger.create({ start: 0, end: () => ScrollTrigger.maxScroll(window), onUpdate: self => { updatePhase(); scene.current.velocity = gsap.utils.clamp(-1, 1, self.getVelocity() / 2000); }, onRefresh: () => { measure(); updatePhase(); } });
    updatePhase();
    media.add("(min-width: 900px)", () => {
      gsap.to(".hero-art-fallback, .hero-bottom", { opacity: 0, ease: "none", scrollTrigger: { trigger: home.current, start: "top top", end: "30% top", scrub: .5 } });
      const planes = gsap.utils.toArray<HTMLElement>(".project-plane");
      const slots = [
        { x: -.77, y: .37, z: 200, ry: 24, rz: -7 },
        { x: -.51, y: .28, z: 145, ry: 20, rz: -7 },
        { x: -.40, y: .02, z: -540, ry: 14, rz: -5 },
        { x: 0, y: 0, z: 0, ry: -16, rz: 6.5 },
        { x: .32, y: -.19, z: -350, ry: -18, rz: -4 },
        { x: .59, y: -.43, z: -850, ry: -20, rz: -5 },
        { x: .82, y: -.5, z: -1200, ry: -25, rz: -8 },
      ];
      let previous = -1;
      const draw = (progress: number) => {
        const cursor = progress * (projects.length - 1); scene.current.work = progress;
        planes.forEach((plane, index) => {
          const raw = index - cursor;
          const delta = ((raw + projects.length * 1.5) % projects.length) - projects.length / 2;
          const lower = Math.floor(delta), fraction = delta - lower;
          const t = fraction * fraction * (3 - 2 * fraction);
          const a = slots[Math.max(0, Math.min(6, lower + 3))], b = slots[Math.max(0, Math.min(6, lower + 4))];
          const blend = (key: keyof typeof a) => a[key] + (b[key] - a[key]) * t;
          const distance = Math.abs(delta);
          gsap.set(plane, { xPercent: -50, yPercent: -50, x: blend("x") * innerWidth, y: blend("y") * innerHeight, z: blend("z"), rotationY: blend("ry"), rotationZ: blend("rz"), autoAlpha: 1 - gsap.utils.clamp(0, 1, (distance - 2.1) / .36), zIndex: Math.round(1000 + blend("z")) });
          plane.inert = distance > .6;
        });
        const next = Math.max(0, Math.min(projects.length - 1, Math.round(cursor)));
        if (next !== previous && root.current?.dataset.scene !== "ready") { previous = next; setActiveIndex(next); }
      };
      const projectTrigger = ScrollTrigger.create({ trigger: work.current, start: "top top", end: "bottom bottom", onUpdate: self => draw(self.progress), onRefresh: self => draw(self.progress), invalidateOnRefresh: true });
      draw(projectTrigger.progress);
      gsap.fromTo(".project-spread", { opacity: 0, scale: .7, y: 160, rotationX: 12, rotationY: -14 }, { opacity: 1, scale: 1, y: 0, rotationX: 0, rotationY: 0, scrollTrigger: { trigger: work.current, start: "top 85%", end: "top top", scrub: .8 } });
      gsap.to(".project-spread", { scale: .83, rotationY: 9, opacity: 0, scrollTrigger: { trigger: work.current, start: "bottom bottom", end: "bottom 10%", scrub: .7 } });
      gsap.from(".about-visual img", { clipPath: "inset(15% 15% 15% 15%)", opacity: 0, scale: .92, duration: 1.4, stagger: .18, ease: "power3.out", scrollTrigger: { trigger: ".about-visual", start: "top 90%", once: true } });
      gsap.to(".about-portrait", { y: -55, rotation: 1.5, ease: "none", scrollTrigger: { trigger: "#about", start: "top bottom", end: "bottom top", scrub: 1 } });
      gsap.to(".about-memory", { y: 45, rotation: -3, ease: "none", scrollTrigger: { trigger: "#about", start: "top bottom", end: "bottom top", scrub: 1.1 } });
      return () => { planes.forEach(plane => { plane.inert = false; }); };
    });
    let disposed = false;
    void document.fonts.ready.then(() => { if (!disposed) ScrollTrigger.refresh(); });
    return () => { disposed = true; media.revert(); };
  }, { scope: root, dependencies: [motion], revertOnUpdate: true });

  useGSAP(() => {
    scene.current.chapter = chapter;
    if (motion && story.current) gsap.fromTo(story.current, { y: 8, opacity: .3 }, { y: 0, opacity: 1, duration: .4, ease: "power2.out" });
    const frame = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(frame);
  }, { scope: root, dependencies: [chapter, motion], revertOnUpdate: true });

  useGSAP(() => {
    scene.current.selected = activeIndex;
    if (!motion) return;
    gsap.fromTo(".project-plane.is-selected [data-project-copy]", { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .55, stagger: .06, ease: "power2.out" });
  }, { scope: root, dependencies: [activeIndex, motion], revertOnUpdate: true });

  useEffect(() => {
    const element = dialog.current;
    if (!element || !introEntered) return;
    if (!activeProject) { if (element.open) element.close(); return; }
    if (!element.open) element.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden"; lenis.current?.stop(); scene.current.paused = true;
    return () => { document.body.style.overflow = previous; lenis.current?.start(); scene.current.paused = false; if (element.open) element.close(); triggerButton.current?.focus({ preventScroll: true }); };
  }, [activeProject, introEntered]);

  useEffect(() => () => { void audio.current?.close(); }, []);

  const scrollTo = useCallback((target: string | number) => {
    if (lenis.current) lenis.current.scrollTo(target, { duration: 1.15 });
    else if (typeof target === "number") window.scrollTo({ top: target, behavior: motion ? "smooth" : "instant" });
    else document.querySelector(target)?.scrollIntoView({ behavior: motion ? "smooth" : "instant" });
  }, [motion]);

  const navigate = (event: MouseEvent<HTMLAnchorElement>, name: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); history.pushState(null, "", `#${name}`); scrollTo(`#${name}`);
  };
  const selectProject = (index: number) => {
    setActiveIndex(index);
    if (motion && root.current?.dataset.scene === "ready") return;
    if (motion && window.matchMedia("(min-width: 900px)").matches && work.current) {
      const top = work.current.getBoundingClientRect().top + window.scrollY;
      scrollTo(top + index / (projects.length - 1) * (work.current.offsetHeight - window.innerHeight));
    } else scrollTo(`#project-${projects[index].id}`);
  };
  const openProject = (project: PortfolioProject, target: HTMLElement) => {
    triggerButton.current = target;
    projectScroll.current = window.scrollY;
    const url = new URL(location.href); url.searchParams.set("project", project.id); url.hash = "work";
    history.pushState({ readingProject: true }, "", url); setGalleryIndex(0); setActiveProject(project);
  };
  const closeProject = () => {
    if (history.state?.readingProject) history.back();
    else { const url = new URL(location.href); url.searchParams.delete("project"); history.replaceState(null, "", url); setActiveProject(null); }
  };
  const toggleMotion = () => {
    const next = !motion; setMotion(next);
    try { localStorage.setItem("reading-motion", next ? "full" : "reduced"); } catch {}
    setStatus(next ? "Full motion enabled." : "Reduced motion enabled.");
  };
  const toggleSound = async () => {
    if (soundOn) { await audio.current?.close(); audio.current = null; setSoundOn(false); return; }
    try {
      const context = new AudioContext(); audio.current = context;
      const volume = context.createGain(); volume.gain.value = .012; volume.connect(context.destination);
      [130.81, 196, 261.63].forEach(frequency => { const oscillator = context.createOscillator(); oscillator.frequency.value = frequency; oscillator.type = "sine"; oscillator.connect(volume); oscillator.start(); });
      await context.resume(); setSoundOn(true);
    } catch { setStatus("Sound is unavailable in this browser."); }
  };
  const copyEmail = async () => {
    try { await navigator.clipboard.writeText(profile.email); setCopied(true); setStatus("Email address copied."); window.setTimeout(() => setCopied(false), 2400); }
    catch { setStatus(`You can select and copy ${profile.email}.`); }
  };
  const tilt = (event: MouseEvent<HTMLButtonElement>) => {
    if (!motion || !window.matchMedia("(pointer: fine)").matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--tilt-x", `${-(event.clientY - bounds.top - bounds.height / 2) / bounds.height * 5}deg`);
    event.currentTarget.style.setProperty("--tilt-y", `${(event.clientX - bounds.left - bounds.width / 2) / bounds.width * 5}deg`);
  };

  return (
    <div ref={root} className="portfolio" data-motion={motion === false ? "reduced" : "full"} data-enhanced={motion !== null} data-intro={introPhase}>
      {!introEntered && <IntroScreen ready={entryReady} leaving={introPhase === "leaving"} motion={motion === true} onEntered={finishIntro} onEnter={sound => { setIntroPhase("leaving"); if (sound) void toggleSound(); }} />}
      <noscript><style>{`.intro-screen{display:none!important}.portfolio-content{opacity:1!important}`}</style></noscript>
      <div className="portfolio-content" inert={motion !== null && !introEntered} aria-hidden={motion !== null && !introEntered ? true : undefined}>
      <a className="skip-link" href="#about">Skip the visual introduction</a>
      <header className="site-header">
        <a href="#home" className="site-mark" aria-label="Wai Yee — home" onClick={event => navigate(event, "home")}><Moon size={25} strokeWidth={1.15} /></a>
        <nav className="primary-nav" id="primary-navigation" aria-label="Main navigation">{sectionNames.map(name => <a key={name} href={`#${name}`} aria-current={activeSection === name ? "location" : undefined} onClick={event => navigate(event, name)}>{name}</a>)}</nav>

      </header>
      <ReadingScene state={scene} motion={motion === true} onReady={() => { ScrollTrigger.refresh(); setScenePrepared(true); }} onUnavailable={() => setScenePrepared(true)} onSelectProject={(index, open) => {
        setActiveIndex(index);
        if (open) {
          const target = root.current?.querySelector<HTMLElement>(".tarot-open-project");
          if (target) openProject(projects[index], target);
        }
      }} />
      <main ref={main} tabIndex={-1}>
        <section ref={home} id="home" className="home-section" aria-labelledby="home-title"><div className="home-stage">
          <div className="hero-art-fallback" aria-hidden="true"><HeroArtwork /></div>
          <div className="hero-intro"><TextMotion className="hero-role micro" text={readingCopy.hero.role} motion={textMotion} mode="hero" /><TextMotion as="h1" id="home-title" className="hero-title" text={readingCopy.hero.lines} motion={textMotion} mode="hero" detail="chars" /></div>
          <div className="hero-bottom"><span className="micro">01 — the reading</span><a className="scroll-cue" href="#introduction" onClick={event => navigate(event, "introduction")}><span>scroll to explore</span><ArrowDown size={17} strokeWidth={1} /></a><button type="button" className="stir-particles micro" onClick={() => { scene.current.burst += 1; }} disabled={motion !== true}>stir the particles <span aria-hidden="true">↗</span></button></div>
        </div></section>

        <section id="introduction" className="narrative-section" aria-label="Introduction"><div className="narrative-stage"><TextMotion className="narrative-copy" text={readingCopy.introduction.text} motion={textMotion} mode="narrative" trigger="#introduction" detail="words" /><TextMotion className="narrative-note micro" text={readingCopy.introduction.note} motion={textMotion} mode="narrative" trigger="#introduction" /></div></section>

        <section ref={work} id="work" className="work-section" aria-labelledby="work-title"><div className="work-stage">
          <div className="work-intro"><TextMotion as="h2" id="work-title" text={readingCopy.work} motion={textMotion} mode="stage" trigger="#work" detail="chars" /><div className="work-current" aria-live="polite"><TextMotion as="span" key={activeIndex} className="micro" text={`${projects[activeIndex].number} / ${String(projects.length).padStart(2, "0")} — ${projects[activeIndex].title}`} motion={textMotion} mode="stage" trigger="#work" /></div></div>
          <div className="tarot-playground" data-tarot-playground aria-hidden="true" />
          <div className="tarot-selection-copy" key={projects[activeIndex].id}><p className="micro tarot-category">{projects[activeIndex].category}</p><p className="tarot-summary">{projects[activeIndex].summary}</p><button type="button" className="text-link tarot-open-project" onClick={event => openProject(projects[activeIndex], event.currentTarget)}>explore {projects[activeIndex].title} <ArrowUpRight size={14} /></button></div>
          <p className="tarot-selection-hint micro">choose a card · select again to open</p>
          <div className="project-spread">{projects.map((project, index) => <article id={`project-${project.id}`} key={project.id} className={`project-plane ${activeIndex === index ? "is-selected" : ""}`}><div className="project-surface">
            <button type="button" className="plane-art" aria-label={`View ${project.title} project details`} onClick={event => openProject(project, event.currentTarget)} onMouseMove={tilt} onMouseLeave={event => { event.currentTarget.style.setProperty("--tilt-x", "0deg"); event.currentTarget.style.setProperty("--tilt-y", "0deg"); }}><Image src={project.cover.src} alt={project.cover.alt} width={1440} height={900} sizes="(max-width: 700px) 92vw, (max-width: 899px) 46vw, 50vw" loading="lazy" /><span className="plane-open"><ArrowUpRight size={19} strokeWidth={1.3} /></span></button>
            <div className="plane-caption"><div><h3 data-project-copy>{project.title}</h3><p data-project-copy>{project.category}</p></div><button type="button" className="text-link" data-project-copy onClick={event => openProject(project, event.currentTarget)}>view project <ArrowUpRight size={12} /></button></div><TextMotion className="mobile-project-summary" text={project.summary} motion={textMotion} />
          </div></article>)}</div>
          <nav className="project-index" aria-label="Select a featured project"><button className="icon-button project-previous" type="button" aria-label="Previous project" disabled={activeIndex === 0} onClick={() => selectProject(activeIndex - 1)}><ArrowLeft size={16} /></button>{projects.map((project, index) => <button type="button" key={project.id} aria-current={activeIndex === index ? "true" : undefined} onClick={() => selectProject(index)}><span className="project-index-number">{project.number}</span>{project.title}</button>)}<button className="icon-button project-next" type="button" aria-label="Next project" disabled={activeIndex === projects.length - 1} onClick={() => selectProject(activeIndex + 1)}><ArrowRight size={16} /></button></nav>
          <span className="work-scroll-note" aria-hidden="true"><ArrowDown size={20} strokeWidth={1} /></span>
        </div></section>

        <section id="perspectives" className="capability-section" aria-label="Areas of interest"><div className="capability-stage"><TextMotion as="span" className="micro" text={readingCopy.perspectives.kicker} motion={textMotion} mode="stage" trigger="#perspectives" /><TextMotion as="h2" text={readingCopy.perspectives.lines} motion={textMotion} mode="stage" trigger="#perspectives" detail="words" /><TextMotion text={readingCopy.perspectives.note} motion={textMotion} mode="stage" trigger="#perspectives" /></div></section>

        <section id="about" className="about-section section-shell" aria-labelledby="about-title">
          <div className="section-label"><TextMotion as="span" text={readingCopy.about.kicker} motion={textMotion} /><TextMotion as="span" text="Kuala Lumpur, Malaysia" motion={textMotion} /></div>
          <div className="about-layout"><div className="about-copy">
            <TextMotion as="h2" id="about-title" text={readingCopy.about.title} motion={textMotion} detail="words" />
            <TextMotion className="about-introduction" text={readingCopy.about.text} motion={textMotion} detail="words" />
            <div className="chapter-tabs" role="tablist" aria-label="Different sides of Wai Yee" data-text-block>{chapters.map((item, index) => <button type="button" role="tab" key={item.id} id={`tab-${item.id}`} aria-controls="personal-story" aria-selected={chapter === index} onClick={() => setChapter(index)} onKeyDown={event => { if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return; event.preventDefault(); const next = event.key === "Home" ? 0 : event.key === "End" ? 2 : (chapter + (event.key === "ArrowRight" ? 1 : 2)) % 3; setChapter(next); document.getElementById(`tab-${chapters[next].id}`)?.focus(); }}>{item.label}</button>)}</div>
            <div ref={story} key={chapters[chapter].id} className="personal-story" role="tabpanel" id="personal-story" aria-labelledby={`tab-${chapters[chapter].id}`}><TextMotion as="h3" text={chapters[chapter].subtitle} motion={textMotion} /><TextMotion text={chapters[chapter].text} motion={textMotion} detail="words" /></div>
            <noscript><p>I also enjoy tarot reading, travel, and photography—other ways to stay curious and see from a different perspective.</p></noscript>
            <a className="text-link about-resume" href="/Resume.pdf" target="_blank" rel="noreferrer" data-text-block>Read my résumé <ArrowUpRight size={14} /></a>
          </div><div className="about-visual" data-reveal>
            <figure className="about-portrait"><Image src="/profile pic.jpeg" alt="Wai Yee at graduation, holding a bouquet beside a lake" width={800} height={800} sizes="(max-width: 700px) 72vw, 31vw" /><figcaption><TextMotion as="span" text="A face behind the pixels." motion={textMotion} /></figcaption></figure>
            <figure className="about-memory"><Image src="/grp-photo/1-twinkle.jpg" alt="The Twinkle team together at a hackathon" width={1200} height={800} sizes="(max-width: 700px) 45vw, 20vw" /><figcaption><TextMotion as="span" text="Good ideas rarely happen alone." motion={textMotion} /></figcaption></figure>
          </div></div>
          <div className="experience-grid">
            <article><div className="experience-top"><TextMotion as="span" className="micro" text="01 / foundation" motion={textMotion} /><TextMotion as="span" className="micro" text="2026" motion={textMotion} /></div><TextMotion as="h3" text={profile.university} motion={textMotion} /><TextMotion className="experience-role" text={profile.degree} motion={textMotion} /><TextMotion className="experience-description" text={[`${profile.honours} · CGPA ${profile.cgpa}`, "Dean’s List every semester."]} motion={textMotion} /></article>
            <article><div className="experience-top"><TextMotion as="span" className="micro" text="02 / in practice" motion={textMotion} /><TextMotion as="span" className="micro" text="Apr — Oct 2026" motion={textMotion} /></div><TextMotion as="h3" text="TNG Digital" motion={textMotion} /><TextMotion className="experience-role" text="AI Engineering Intern · Applied AI" motion={textMotion} /><TextMotion className="experience-description" text="Computer vision and eKYC systems, including document detection, classification, landmark detection, and model training, evaluation, and optimisation." motion={textMotion} /></article>
          </div>
          <div className="interests-row"><TextMotion as="span" className="micro" text="questions I keep coming back to" motion={textMotion} /><TextMotion text={interests.join(" · ")} motion={textMotion} /></div>
        </section>

        <section id="connect" className="connect-section" aria-labelledby="connect-title"><div className="contact-stage"><TextMotion className="contact-kicker micro" text={readingCopy.connect.kicker} motion={textMotion} mode="stage" trigger="#connect" /><h2 id="connect-title" className="connect-labels"><TextMotion as="span" text="AI." motion={textMotion} mode="stage" trigger="#connect" /><TextMotion as="span" text="Software." motion={textMotion} mode="stage" trigger="#connect" /></h2><div className="contact-invitation"><TextMotion text={readingCopy.connect.invitation} motion={textMotion} mode="stage" trigger="#connect" /><TextMotion className="micro" text={["Open to full-time AI, software, backend & R&D roles.", `${profile.availability} · remote or hybrid`]} motion={textMotion} mode="stage" trigger="#connect" /><button type="button" className="copy-email-button" onClick={copyEmail}>{copied ? "email copied" : "copy email"}{copied ? <Check size={12} /> : <Copy size={12} />}</button><a className="contact-address" href={`mailto:${profile.email}`}>{profile.email}</a></div><div className="contact-socials" data-text-block><a href={profile.github} target="_blank" rel="noreferrer">github <ArrowUpRight size={12} /></a><a href={profile.linkedin} target="_blank" rel="noreferrer">linkedin <ArrowUpRight size={12} /></a><a href="/Resume.pdf" target="_blank" rel="noreferrer">résumé <ArrowUpRight size={12} /></a><a href={`mailto:${profile.email}`}>say hello <ArrowUpRight size={12} /></a></div><footer className="site-footer"><TextMotion as="span" text="© 2026 Lee Wai Yee" motion={textMotion} mode="stage" trigger="#connect" /><TextMotion as="span" text={profile.location} motion={textMotion} mode="stage" trigger="#connect" /></footer></div></section>
      </main>
      <div className="experience-controls"><button type="button" onClick={toggleMotion} aria-pressed={motion === true}>motion {motion === false ? "reduced" : "on"}</button><span aria-hidden="true">/</span><button type="button" onClick={() => void toggleSound()} aria-pressed={soundOn}>{soundOn ? <Volume2 size={12} /> : <VolumeX size={12} />}sound {soundOn ? "on" : "off"}</button></div>
      <div className="sr-only" role="status">{status}</div>
      <dialog ref={dialog} className="project-dialog" aria-labelledby="project-title" data-lenis-prevent onCancel={event => { event.preventDefault(); closeProject(); }} onClick={event => { if (event.target === event.currentTarget) closeProject(); }}>
        {activeProject && <div className="project-dialog-content"><header className="dialog-header"><span className="micro">selected work / {activeProject.number}</span><button className="dialog-close text-link" type="button" onClick={closeProject}>close <X size={17} strokeWidth={1.3} /></button></header><div className="dialog-project-title"><div><p className="micro arcana-label">{activeProject.arcana}</p><h2 id="project-title">{activeProject.title}</h2></div><span className="micro">{activeProject.year}</span></div><p className="dialog-summary">{activeProject.summary}</p><dl className="project-facts"><div><dt>My role</dt><dd>{activeProject.role}</dd></div><div><dt>Tools & technologies</dt><dd>{activeProject.stack.join(" · ")}</dd></div></dl><p className="dialog-contribution">{activeProject.contribution}</p><div className="project-real-links">{activeProject.links.map(link => <a key={link.href} href={link.href} target="_blank" rel="noreferrer" className="text-link">{link.label}<ArrowUpRight size={14} /></a>)}</div><figure className="detail-gallery"><Image src={activeProject.images[galleryIndex].src} alt={activeProject.images[galleryIndex].alt} width={1600} height={1000} sizes="(max-width: 700px) 95vw, 80vw" /><figcaption><span>{activeProject.images[galleryIndex].alt}</span><span className="gallery-controls"><button className="icon-button" type="button" aria-label="Previous screenshot" disabled={galleryIndex === 0} onClick={() => setGalleryIndex(galleryIndex - 1)}><ArrowLeft size={16} /></button><span className="micro">{galleryIndex + 1} / {activeProject.images.length}</span><button className="icon-button" type="button" aria-label="Next screenshot" disabled={galleryIndex === activeProject.images.length - 1} onClick={() => setGalleryIndex(galleryIndex + 1)}><ArrowRight size={16} /></button></span></figcaption></figure><div className="dialog-bottom"><span className="micro">A project from the collection.</span><button type="button" className="text-link" onClick={closeProject}>back to the collection <ArrowLeft size={13} /></button></div></div>}
      </dialog>
      </div>
    </div>
  );
}
