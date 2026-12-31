import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { PiPauseFill, PiPlayFill } from "react-icons/pi";
import { readStyle, subscribeStyle } from "@/lib/style-config";
import { createWheelFlight } from "./wheel-flight";
import type { createSoftwareGlass } from "./software-glass";

const clamp = (v: number) => Math.max(0, Math.min(1, v));

function smooth(value: number) {
  const t = clamp(value);
  return t*t*(3-2*t);
}

export function FlowScene() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const pause = useRef(false);
  const [reduced, setReduced] = useState(false);
  const [workerFailed, setWorkerFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [index, setIndex] = useState(0);
  const { resolvedTheme } = useTheme();
  const settings = useSyncExternalStore(subscribeStyle, readStyle, readStyle);
  const still = reduced || settings.motion === "still";
  const wake = useRef<() => void>(() => {});
  // React replaces the prerendered anchor on mount. Resolve the destination
  // against the live chapter before measuring the first camera frame.
  useLayoutEffect(() => {
    const hash = location.hash;
    const target = document.getElementById(hash.slice(1));
    if (!target?.classList.contains("chapter")) return;
    const align = () => target.scrollIntoView({ behavior: "instant", block: "start" });
    align();
    // Font swaps can change earlier chapter heights on narrow screens.
    const initialY = window.scrollY;
    let cancelled = false;
    document.fonts.ready.then(() => {
      if (!cancelled && location.hash === hash && Math.abs(window.scrollY - initialY) < 2) align();
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setReduced(media.matches);
    change();
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);

  useEffect(() => {
    const el = canvas.current!;
    const backdrop = stage.current!;
    const root = backdrop.closest("main")!;
    const wrap = root.closest<HTMLElement>(".portfolio")!;
    const meter = root.querySelector<HTMLElement>(".scene-controls i")!;
    const panels = Array.from(root.querySelectorAll<HTMLElement>(".chapter"), panel => ({
      panel, copy: panel.querySelector<HTMLElement>(".chapter-body, .opening-copy")!,
      cue: panel.querySelector<HTMLElement>(".scroll-cue, .outro"),
      top: 0, previous: NaN,
    }));
    const artwork = root.querySelectorAll<HTMLElement>("#work .project-art :is(img,video)");
    const motion = !still && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const desktop = matchMedia("(hover: hover) and (pointer: fine)");
    const flight = createWheelFlight(panels, request);
    const brightness = [1, .22, .86, .24, .89];
    let opacity = 1, lastScroll = NaN;
    let model: ReturnType<typeof createSoftwareGlass> | undefined;
    let frame = 0, last = 0, time = 0, travel = 0, viewport = 0;
    let mx = 0, my = 0, x = 0, y = 0, active = -1;
    let disposed = false, dirty = true, force = true;

    // Each transition lasts one screen. Tall chapters scroll naturally while
    // the camera holds its position, leaving every project fully readable.
    function position() {
      const scroll = window.scrollY;
      lastScroll = scroll;
      let route = 0;
      for (let i = 1; i < panels.length; i++) {
        const span = Math.max(1, Math.min(viewport, panels[i].top - panels[i-1].top));
        route += clamp(1 - (panels[i].top - scroll) / span);
      }
      const scrolled = String(scroll > 36);
      if (wrap.dataset.scrolled !== scrolled) wrap.dataset.scrolled = scrolled;
      const nearest = Math.round(route);
      if (nearest !== active) {
        active = nearest;
        wrap.dataset.section = panels[active].panel.id;
        setIndex(active);
        if (!desktop.matches) meter.style.setProperty("--progress", String((1 + active) / panels.length));
      }
      if (desktop.matches) meter.style.setProperty("--progress", String((1 + route) / panels.length));
      const rest = smooth(1 - Math.abs(route-active) / .47);
      opacity = 1 - (1-brightness[active])*rest;
      // On phones the renderer fades the mesh directly, so the fixed scene
      // doesn't need another compositing pass or a style write per frame.
      if (!model || (desktop.matches && model.renderer === "webgl2")) {
        backdrop.style.opacity = String(opacity);
        opacity = 1;
      } else if (backdrop.style.opacity) backdrop.style.opacity = "";

      travel = route;
      dirty = false;
      // Touch scroll runs on the compositor. Counter-translating these layers
      // from a scroll event would put them a frame behind the finger.
      if (!desktop.matches) return;
      panels.forEach((item,i) => {
        const distance = model ? Math.max(-1, Math.min(1, i - route)) : 0;
        if (item.previous === distance) return;
        item.previous = distance;
        const entering = distance > 0;
        const amount = smooth((Math.abs(distance) - .08) / (entering ? .44 : .36));
        const scale = 1 + amount * (entering ? -.49 : .26);
        const offset = -distance * viewport * .83;
        item.panel.style.setProperty("--presence", String(1-amount));
        item.panel.toggleAttribute("data-away", amount > .88);
        if (item.cue) {
          item.panel.toggleAttribute("data-hide-cue", Math.abs(distance) >= .16);
          item.cue.style.opacity = String(smooth(1-Math.abs(distance)/.16));
        }
        item.copy.style.opacity = String(1-amount);
        item.copy.style.transform = distance !== 0 && amount < 1
          ? `translate3d(0,${offset}px,0) scale(${scale})` : "none";
        if (item.panel.id === "work") {
          const enter = String(entering ? 1-amount : 1);
          artwork.forEach(element => element.style.setProperty("--enter", enter));
        }
      });
    }

    function draw() {
      const { palette, shape } = readStyle();
      model?.draw(time, travel, x, y, palette, shape, opacity, document.documentElement.classList.contains("dark"));
    }

    // The viewer is a direct child of body. Observe its removal as well as
    // its insertion, since Back can unmount it before a close event fires.
    let covered = !!document.querySelector(".work-stage");
    const viewer = new MutationObserver(() => {
      const open = !!document.querySelector(".work-stage");
      if (open === covered) return;
      covered = open;
      if (covered) flight.cancel();
      else refresh();
    });
    viewer.observe(document.body, { childList: true });

    function render(now: number) {
      frame = 0;
      if (document.hidden || covered) return;
      if (flight.advance(now)) dirty = true;
      const scrolling = dirty;
      if (dirty) position();
      if (!model) return;
      // Keep the desktop scene moving at 60 Hz between gestures. On touch
      // devices conserve power at rest. Input always runs at display cadence.
      const interacting = Math.abs(mx-x) + Math.abs(my-y) > .01;
      if (!scrolling && !force && !interacting && now-last < (desktop.matches ? 15 : 32)) {
        if (!pause.current) request();
        return;
      }
      const delta = Math.min((now-last)/1000, .065);
      last = now;
      if (!pause.current) {
        const ease = 1 - Math.exp(-delta*9);
        time += delta*.64;
        x += (mx-x)*ease;
        y += (my-y)*ease;
      }
      force = false;
      draw();
      // Two live video textures are moving here already. Hold the glass
      // behind them at rest and wake it on the next scroll or style change.
      if (!pause.current && (desktop.matches || travel !== 1)) request();
    }
    function request() {
      if (!disposed && !frame && !document.hidden && !covered) frame = requestAnimationFrame(render);
    }
    function scroll() {
      if (window.scrollY === lastScroll) return;
      dirty = true;
      request();
    }
    function refresh() { force = true; request(); }
    wake.current = refresh;
    function resize() {
      viewport = Math.max(1, document.documentElement.clientHeight);
      const limit = Math.max(0, root.offsetHeight - viewport);
      for (const item of panels) {
        item.top = Math.min(limit, item.panel.offsetTop);
        item.previous = NaN;
      }
      flight.resize(viewport, limit);
      model?.resize(el.clientWidth, el.clientHeight);
      dirty = true;
      request();
    }
    // Slow, short drags can snap back to the start, especially when leaving
    // an oversized chapter. Assist only those gestures, never a fast fling.
    let touchStart = NaN, startedAt = 0;
    function touch(event: TouchEvent) {
      touchStart = event.touches.length === 1 ? window.scrollY : NaN;
      startedAt = event.timeStamp;
    }
    function release(event: TouchEvent) {
      const y = window.scrollY, delta = y - touchStart;
      if (covered || !delta || event.touches.length || Math.abs(delta) < viewport*.2 ||
          Math.abs(delta) > (event.timeStamp-startedAt)*1.55 || document.querySelector("dialog[open]")) return;
      for (let i = 1; i < panels.length; i++) {
        const end = panels[i].top;
        const start = Math.max(panels[i-1].top, end - viewport);
        if (y <= start || y >= end) continue;
        const distance = delta > 0 ? y-start : end-y;
        if (distance >= viewport*.2 && distance < (end-start)*.5) {
          window.scrollTo({ top: delta > 0 ? end : start, behavior: "smooth" });
        }
        break;
      }
    }
    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      mx = event.clientX / innerWidth * 2 - 1;
      my = event.clientY / innerHeight * 2 - 1;
    }
    function revealFocus(event: FocusEvent) {
      if (!(event.target instanceof HTMLElement) || !event.target.matches(":focus-visible")) return;
      const panel = event.target.closest<HTMLElement>(".chapter");
      if (desktop.matches && panel && Number(panel.style.getPropertyValue("--presence")) < .8) {
        panel.scrollIntoView({ block: "start", behavior: "instant" });
      }
    }
    function lost(event: Event) {
      event.preventDefault();
      backdrop.setAttribute("data-static", "");
      model = undefined;
      dirty = true;
      request();
      setReady(false);
    }
    async function start() {
      if (!motion) return;
      let threaded = false;
      try {
        const gl = el.getContext("webgl2", { alpha: true, antialias: false, powerPreference: "low-power" });
        threaded = !gl && !workerFailed && typeof Worker !== "undefined" &&
          typeof OffscreenCanvas !== "undefined" && typeof OffscreenCanvas.prototype.transferToImageBitmap === "function";
        if (gl) {
          const { createRibbon } = await import("./ribbon");
          if (disposed || gl.isContextLost()) return;
          model = createRibbon(gl);
        } else if (threaded) {
          const { createGlassWorker } = await import("./glass-worker");
          if (disposed) return;
          model = createGlassWorker(el, () => {
            if (!disposed) setReady(true);
          }, () => {
            if (!disposed) setWorkerFailed(true);
          });
        } else {
          const { createSoftwareGlass } = await import("./software-glass");
          if (disposed) return;
          model = createSoftwareGlass(el);
        }
        el.dataset.renderer = model.renderer;
        wrap.toggleAttribute("data-software", model.renderer === "canvas");
        resize();
        position();
        draw();
        if (!threaded) setReady(true);
      } catch (error) {
        if (import.meta.env.DEV) console.warn("3D scene initialization failed", String(error));
        wrap.removeAttribute("data-software");
        model?.dispose();
        if (threaded) setWorkerFailed(true);
        else backdrop.setAttribute("data-static", "");
        model = undefined;
        dirty = true;
        request();
        // Keep the still artwork if neither renderer can start.
      }
    }
    const observer = new ResizeObserver(resize);
    panels.forEach(item => observer.observe(item.panel));
    observer.observe(el);
    resize();
    position();
    setReady(false);
    void start();
    if (motion) {
      if (desktop.matches) wrap.addEventListener("wheel", flight.wheel, { passive:false });
      window.addEventListener("touchstart", touch, { passive:true });
      window.addEventListener("touchend", release, { passive:true });
      window.addEventListener("keydown", flight.cancel);
      window.addEventListener("pointerdown", flight.cancel);
    }
    window.addEventListener("scroll",scroll,{passive:true});
    window.addEventListener("pointermove",move,{passive:true});
    root.addEventListener("focusin",revealFocus);
    document.addEventListener("visibilitychange",refresh);
    el.addEventListener("webglcontextlost",lost);
    el.addEventListener("webglcontextrestored",start);
    return () => {
      disposed = true;
      wrap.removeAttribute("data-software");
      backdrop.removeAttribute("data-static");
      flight.cancel();
      wrap.removeEventListener("wheel",flight.wheel);
      window.removeEventListener("touchstart",touch);
      window.removeEventListener("touchend",release);
      window.removeEventListener("keydown",flight.cancel);
      window.removeEventListener("pointerdown",flight.cancel);
      window.removeEventListener("scroll",scroll);
      window.removeEventListener("pointermove",move);
      root.removeEventListener("focusin",revealFocus);
      viewer.disconnect();
      document.removeEventListener("visibilitychange",refresh);
      el.removeEventListener("webglcontextlost",lost);
      el.removeEventListener("webglcontextrestored",start);
      observer.disconnect();
      cancelAnimationFrame(frame);
      model?.dispose();
    };
  }, [still, workerFailed]);

  useEffect(() => { wake.current(); }, [settings.palette, settings.shape, resolvedTheme]);

  return (
    <>
      <div className="glass-scene" ref={stage} aria-hidden="true">
        <canvas key={still ? "still" : workerFailed ? "local" : "live"} ref={canvas} data-ready={ready} />
      </div>
      <div className="scene-controls">
        <span aria-hidden="true">0{index+1} <i /> 05</span>
        {ready && <button onClick={() => {
          pause.current = !paused;
          setPaused(!paused);
          wake.current();
        }} aria-label={paused ? "Play background animation" : "Pause background animation"}>
          {paused ? <PiPlayFill /> : <PiPauseFill />}
        </button>}
      </div>
    </>
  );
}
