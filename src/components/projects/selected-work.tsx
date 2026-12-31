import { type RefObject, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { PiArrowLeft, PiArrowRight, PiArrowUpRight, PiCornersOut, PiCornersIn, PiPauseFill, PiPlayFill } from "react-icons/pi";
import { subscribeStyle } from "@/lib/style-config";
import "./selected-work.css";

const films = [
  {
    id: "paira", title: "Paira", duration: 15,
    label: "Double dating and group chat",
    category: "Mobile app", role: "Backend engineering",
    story: "Two friends match with another pair. I built the real-time messaging that brings all four people into one chat to plan their date.",
    alt: "A Paira match brings four people together to browse restaurants and plan a date.",
    store: "https://apps.apple.com/us/app/paira-double-dating/id6757456545",
  },
  {
    id: "rekive", title: "ReKive", duration: 12,
    label: "Political news from multiple perspectives",
    category: "News archive", role: "Full-stack development",
    story: "I built ReKive to compare coverage of the same story. Here, three sample headlines about a night bus proposal become one summary.",
    alt: "Three headlines about a proposed night bus service become one summary of the benefits and costs.",
  },
  {
    id: "resume-tailor", title: "Resume Tailor AI", duration: 8,
    label: "Résumés tailored to a job posting",
    category: "Web app", role: "Full-stack development",
    story: "I built an editor that pulls requirements from a job posting and suggests rewrites for individual résumé bullets. You can review each change without losing the structure of your résumé.",
    alt: "A highlight travels between lines on a stack of résumés as the pages fan out.",
  },
  {
    id: "recycleme", title: "RecycleMe", duration: 8,
    label: "Scan items for recycling",
    category: "Mobile app", role: "Mobile development",
    story: "Point your camera at an item to identify its material. I integrated a vision model into the Flutter app so it could classify objects on the phone and show recycling guidance.",
    alt: "A scanner follows a rotating aluminum can inside a camera frame.",
  },
  {
    id: "ros2", title: "Autonomous car", duration: 8,
    label: "Obstacle avoidance with ROS 2",
    category: "Robotics", role: "Capstone team",
    story: "Our capstone car had to find its way around obstacles. I connected sensor data to the navigation logic in ROS 2, then tuned the behavior in simulation and on the car.",
    alt: "An illustrated sensor-equipped car steers between traffic cones as range rings expand around it.",
  },
  {
    id: "configura", title: "Configura", duration: 8,
    label: "Interactive office space planning",
    category: "Space planning", role: "Engineering intern",
    story: "I worked on a client’s space planning tools, connecting React controls to C# services. I also worked with QA to check that the new interactions behaved consistently before release.",
    alt: "An isometric office rotates as a shared desk rises and the chairs slide back.",
  },
  {
    id: "jpmorgan", title: "JPMorgan Chase", duration: 8,
    label: "Developer tools and automation",
    category: "Developer tools", role: "Engineering intern",
    story: "During my internship, I automated repetitive setup and delivery steps for engineers. I also cleaned up the internal tools and documented how to maintain them.",
    alt: "Three blue layers of a developer toolkit separate and line up again beneath a code symbol.",
  },
  {
    id: "portfolio", title: "Personal portfolio", duration: 8,
    label: "A scroll-driven WebGL experience",
    category: "WebGL", role: "Design and development",
    story: "I built a camera path that follows your scroll through a fluted glass sculpture. The same renderer draws the ribbon, halo and knot you can switch between in Appearance.",
    alt: "The camera travels through the iridescent folds of the portfolio’s WebGL ribbon.",
  },
];
type Film = (typeof films)[number];
const pairs = Array.from({ length: films.length / 2 }, (_, i) => films.slice(i * 2, i * 2 + 2));
const media = (film: Film) => "/media/work/" + film.id;
const clock = (seconds: number) => "0:" + String(Math.floor(seconds)).padStart(2, "0");
const still = () => document.documentElement.dataset.motion === "still" || matchMedia("(prefers-reduced-motion: reduce)").matches;

function loadClip(clip: HTMLVideoElement, film: Film) {
  if (clip.hasAttribute("src")) return;
  // React sets the muted property. Also set the attribute for inline playback.
  clip.defaultMuted = true;
  clip.muted = true;
  clip.poster = media(film) + ".webp";
  clip.src = media(film) + ".mp4";
}

function FilmCard({ film, covered, children }: { film: Film; covered?: Film; children: ReactNode }) {
  const art = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const paused = useRef(false);
  const start = useRef(0);

  useEffect(() => {
    const clip = video.current!;
    const host = art.current!;
    if (covered) {
      if (clip.parentElement === host) clip.pause();
      return;
    }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const touch = matchMedia("(pointer:coarse)").matches;
    let visible = false;

    // Avoid starting decoders mid-fling or for a card we just scroll past.
    function settle() {
      clearTimeout(start.current);
      if (!visible || paused.current || still() || clip.parentElement !== host) return;
      if (touch) {
        clip.pause();
        start.current = window.setTimeout(sync, 115);
      } else sync();
    }
    function sync() {
      if (clip.parentElement !== host) return; // The viewer owns playback until it returns the clip.
      if (!visible || document.hidden || paused.current || still()) {
        clip.pause();
      } else {
        loadClip(clip, film);
        // If autoplay is blocked the card keeps its poster and Play control.
        void clip.play().catch(() => {});
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .25;
      if (touch && visible) window.addEventListener("scroll", settle, { passive: true });
      else window.removeEventListener("scroll", settle);
      if (!visible || paused.current || still()) sync();
      else if (clip.paused) settle();
    }, { threshold: .25 });
    observer.observe(host);
    const unsubscribe = subscribeStyle(sync);
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    return () => {
      clearTimeout(start.current);
      window.removeEventListener("scroll", settle);
      observer.disconnect();
      unsubscribe();
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
    };
  }, [covered, film]);

  return (
    <article className="work-card">
      <div className="project-art" ref={art} data-project={film.id}>
        <img loading="lazy" src={media(film)+".webp"} width="960" height="816" alt="" />
        <video ref={video} muted loop playsInline preload="none" aria-label={film.alt}
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
        <button type="button" className="work-play" aria-label={`${playing ? "Pause" : "Play"} ${film.title} preview`}
          onClick={() => {
            clearTimeout(start.current);
            const clip = video.current!;
            paused.current = !clip.paused;
            if (paused.current) clip.pause();
            else {
              loadClip(clip, film);
              void clip.play().catch(() => {});
            }
          }}>
          {playing ? <PiPauseFill /> : <PiPlayFill />} {clock(film.duration)}
        </button>
      </div>
      {children}
    </article>
  );
}

// Keep one decoder and timeline through both directions of the transition.
function transfer(clip: HTMLVideoElement, host: HTMLElement) {
  if ("moveBefore" in host && typeof host.moveBefore === "function" && clip.isConnected && host.isConnected) {
    host.moveBefore(clip, null);
  } else {
    host.appendChild(clip);
  }
}

function Player({ film }: { film: Film }) {
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [time, setTime] = useState(0);

  useLayoutEffect(() => {
    const host = document.querySelector<HTMLElement>(`.project-art[data-project="${film.id}"]`)!;
    const clip = host.querySelector("video")!;
    video.current = clip;
    loadClip(clip, film);
    transfer(clip, frame.current!);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let resume = !still();
    function sync() {
      if (document.hidden) {
        resume = !clip.paused;
        clip.pause();
      } else if (resume) void clip.play().catch(() => {});
    }
    function preference() {
      resume = !still();
      if (!resume) clip.pause();
      else sync();
    }
    const update = () => {
      setPlaying(!clip.paused);
      setTime(clip.currentTime);
      setFailed(!!clip.error);
    };
    const events = ["play", "pause", "timeupdate", "error"];
    events.forEach(name => clip.addEventListener(name, update));
    clip.addEventListener("click", toggle);
    preference();
    update();
    reduced.addEventListener("change", preference);
    document.addEventListener("visibilitychange", sync);
    return () => {
      events.forEach(name => clip.removeEventListener(name, update));
      clip.removeEventListener("click", toggle);
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", preference);
      transfer(clip, host);
      if (still()) clip.pause();
    };
  }, [film]);

  function toggle() {
    const clip = video.current!;
    if (clip.paused) void clip.play().catch(() => {});
    else clip.pause();
  }
  async function expand() {
    const clip = video.current! as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
    const dialog = clip.closest("dialog")!;
    if (dialog.hasAttribute("data-expanded")) {
      dialog.removeAttribute("data-expanded");
      return;
    }
    if (document.fullscreenElement) return document.exitFullscreen();
    try {
      if (clip.webkitEnterFullscreen) return clip.webkitEnterFullscreen();
      await clip.closest<HTMLElement>(".work-player")!.requestFullscreen();
    } catch {
      // Embedded browsers can deny fullscreen even with a user gesture.
      if (clip.isConnected) dialog.setAttribute("data-expanded", "");
    }
  }
  return (
    <div className="work-player">
      <div className="work-frame" ref={frame} />
      <div className="work-controls">
        {failed ? <a href={media(film) + ".mp4"}>Open video <PiArrowUpRight /></a> : <>
          <button aria-label={`${playing ? "Pause" : "Play"} ${film.title} video`} onClick={toggle}>
            {playing ? <PiPauseFill /> : <PiPlayFill />}
          </button>
          <input type="range" min={0} max={film.duration} step={0.05} value={time}
            aria-label="Video position" aria-valuetext={clock(time)}
            style={{ backgroundSize: (100 * time / film.duration) + "% 3px, 100% 3px" }}
            onChange={e => { video.current!.currentTime = e.currentTarget.valueAsNumber; setTime(e.currentTarget.valueAsNumber); }} />
          <span>{clock(time)} / {clock(film.duration)}</span>
          <button aria-label="Toggle fullscreen video" onClick={expand}><PiCornersOut /><PiCornersIn /></button>
        </>}
      </div>
    </div>
  );
}

// Expand the cropped artwork into its full frame without stretching the video.
function fly(dialog: HTMLDialogElement, cards: HTMLDivElement | null, closing: boolean) {
  const source = cards?.querySelector<HTMLElement>(`[data-project="${dialog.dataset.film}"]`);
  if (still() || !source) return;
  const frame = dialog.querySelector<HTMLElement>(".work-frame")!;
  if (closing) dialog.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
  const from = source.getBoundingClientRect();
  if (from.bottom < 0 || from.top > innerHeight || from.right <= 0 || from.left >= innerWidth) return;
  const to = frame.getBoundingClientRect();
  const scale = from.width / to.width;
  const crop = Math.max(0, to.height - from.height / scale);
  const sourceStyle = getComputedStyle(source);
  const top = crop * Number(sourceStyle.getPropertyValue("--crop-focus"));
  const transform = `translate3d(${from.left-to.left}px,${from.top-to.top-top*scale}px,0) scale(${scale})`;
  const duration = closing ? 420 : 670;
  const options: KeyframeAnimationOptions = {
    duration, easing: "cubic-bezier(.2,.78,.2,1)", fill: "both",
  };
  const radius = parseFloat(sourceStyle.borderRadius);
  const targetRadius = getComputedStyle(frame).borderRadius;
  const frames = [
    { transform, clipPath: `inset(${top}px 0 ${crop-top}px round ${radius/scale}px)` },
    { transform: "none", clipPath: `inset(0px 0 0px round ${targetRadius})` },
  ];
  const animation = frame.animate(closing ? frames.reverse() : frames, options);
  // Keep the traveling artwork opaque. Only the light behind it fades.
  const surface = dialog.querySelector<HTMLElement>(".work-light")!;
  surface.animate({ opacity: closing ? [1, 1, 0] : [0, 1] }, { ...options, duration: closing ? 420 : 240 });
  const hideSource = source.animate({ opacity: [0, 0] }, duration);
  const restore = () => hideSource.cancel();
  animation.addEventListener("cancel", restore, { once: true });
  animation.addEventListener("finish", restore, { once: true });
  for (const part of dialog.querySelectorAll(".work-nav,.work-story,.work-controls")) {
    const rest = { opacity: 1, transform: "translateY(0)" };
    const away = { opacity: 0, transform: "translateY(24px)" };
    part.animate(closing ? [rest, away] : [away, rest], { ...options, delay: closing ? 0 : 140, duration: closing ? 145 : 480 });
  }
  return animation;
}

function ProjectView({ film, cards, close, next }: {
  film: Film; cards: RefObject<HTMLDivElement | null>; close: () => void; next: (film: Film) => void;
}) {
  const panel = useRef<HTMLDialogElement>(null);
  const leaving = useRef(false);
  useLayoutEffect(() => {
    const dialog = panel.current!;
    dialog.showModal();
    fly(dialog, cards.current, false);
    return () => dialog.close();
  }, [cards]);

  function dismiss() {
    if (leaving.current) return;
    leaving.current = true;
    const dialog = panel.current!;
    const animation = fly(dialog, cards.current, true);
    if (animation) animation.onfinish = () => { if (dialog.open) close(); };
    else close();
  }
  const other = films[(films.indexOf(film) + 1) % films.length];
  return createPortal(
    <dialog className="work-stage" data-film={film.id} ref={panel} aria-labelledby="work-title"
      onCancel={e => {
        e.preventDefault();
        if (e.currentTarget.hasAttribute("data-expanded")) e.currentTarget.removeAttribute("data-expanded");
        else dismiss();
      }}>
      <div className="work-light" aria-hidden="true" />
      <div className="work-layout">
        <nav className="work-nav" aria-label="Project navigation">
          <button onClick={dismiss}><PiArrowLeft /> Selected work</button>
          <button onClick={() => {
            if (leaving.current) return;
            panel.current!.scrollTop = 0;
            panel.current!.setAttribute("data-switch", "");
            next(other);
          }} aria-label={`Next ${other.title}`}>Next <strong>{other.title}</strong> <PiArrowRight /></button>
        </nav>
        <div className="work-spread" key={film.id}>
          <div className="work-story">
            <div className="work-credit">{film.category} <i/> {film.role}</div>
            <h2 id="work-title" aria-live="polite">{film.title}</h2>
            <p>{film.story}</p>
            <div className="work-links">
              <Link to={"/projects#" + film.id}>Project details <PiArrowUpRight /></Link>
              {film.id === "portfolio" && <Link to="/film">Full film <PiArrowUpRight /></Link>}
              {film.store && <a href={film.store} target="_blank" rel="noreferrer">App Store <PiArrowUpRight /></a>}
            </div>
          </div>
          <Player film={film} />
        </div>
      </div>
    </dialog>, document.body,
  );
}

export function SelectedWork() {
  const { pathname, search, state } = useLocation();
  const navigate = useNavigate();
  const cards = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const home = pathname === "/";
  const params = new URLSearchParams(search);
  const film = films.find(item => item.id === params.get("project"));

  // Line up the destination behind the open dialog too, so Next and direct
  // links can always collapse into the correct pair, even across pages.
  useLayoutEffect(() => {
    if (!film) return;
    const index = Math.floor(films.indexOf(film) / 2);
    if (home && track.current) {
      track.current.scrollTo({ left: index * track.current.clientWidth, behavior: "instant" });
      setPage(index);
    }
    const art = cards.current?.querySelector<HTMLElement>(`[data-project="${film.id}"]`);
    if (!art) return;
    const box = art.getBoundingClientRect();
    if (box.bottom < box.height / 2 || box.top > innerHeight - box.height / 2) {
      art.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    }
  }, [film, home]);

  function turn(direction: number) {
    const rail = track.current!;
    const next = (page + direction + pairs.length) % pairs.length;
    rail.scrollTo({ left: rail.clientWidth * next, behavior: still() ? "instant" : "smooth" });
  }

  function path(id?: string) {
    const query = new URLSearchParams(search);
    if (id) query.set("project", id);
    else query.delete("project");
    return { pathname, search: query.toString(), hash: home ? "#work" : "" };
  }
  return (
    <div className="showcase" ref={cards}>
      <div className="work-track" ref={track} onScroll={home ? e => {
        const rail = e.currentTarget;
        setPage(Math.round(rail.scrollLeft / rail.clientWidth));
      } : undefined}>
        {pairs.map((pair, index) => (
          <div className="work-pair" key={pair[0].id} inert={home && page !== index}>
            {pair.map(item => (
              <FilmCard key={item.id} film={item} covered={film}>
                <Link to={path(item.id)} state={{ fromShowcase: true }} aria-haspopup="dialog"
                  aria-label={`View ${item.title} project`}>
                  <h3>{item.title} <PiArrowUpRight /></h3>
                  <p>{item.label}</p>
                </Link>
              </FilmCard>
            ))}
          </div>
        ))}
      </div>
      {home && <div className="work-pages">
        <button aria-label="Previous projects" onClick={() => turn(-1)}><PiArrowLeft /></button>
        <span aria-live="polite" aria-atomic="true">
          <span className="sr-only">Project group {page+1} of {pairs.length}</span>
          {pairs.map((pair, index) => <i key={pair[0].id} data-current={page === index} />)}
        </span>
        <button aria-label="More projects" onClick={() => turn(1)}><PiArrowRight /></button>
      </div>}
      {film && typeof document !== "undefined" && <ProjectView film={film}
        cards={cards}
        close={() => state?.fromShowcase ? navigate(-1) : navigate(path(), { replace: true })}
        next={other => navigate(path(other.id), { replace: true, state })} />}
    </div>
  );
}
