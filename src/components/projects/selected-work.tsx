import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { PiArrowLeft, PiArrowRight, PiArrowUpRight, PiCornersOut, PiCornersIn, PiPauseFill, PiPlayFill } from "react-icons/pi";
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
];
type Film = (typeof films)[number];
const media = (film: Film) => "/media/work/" + film.id;
const clock = (seconds: number) => "0:" + String(Math.floor(seconds)).padStart(2, "0");
const still = () => document.documentElement.dataset.motion === "still" || matchMedia("(prefers-reduced-motion: reduce)").matches;

function Player({ film }: { film: Film }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [time, setTime] = useState(0);

  useEffect(() => {
    const clip = video.current!;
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
    sync();
    reduced.addEventListener("change", preference);
    document.addEventListener("visibilitychange", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", preference);
      clip.pause();
    };
  }, []);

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
      <div className="work-frame">
        <video muted loop playsInline preload="metadata" ref={video} aria-label={film.alt}
          poster={media(film) + ".webp"} src={media(film) + ".mp4"}
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
          onTimeUpdate={e => setTime(e.currentTarget.currentTime)}
          onError={() => setFailed(true)} onClick={toggle} />
      </div>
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
  if (from.bottom < 0 || from.top > innerHeight) return;
  const to = frame.getBoundingClientRect();
  const scale = from.width / to.width;
  const crop = Math.max(0, to.height - from.height / scale);
  const top = crop * .24;
  const transform = `translate3d(${from.left-to.left}px,${from.top-to.top-top*scale}px,0) scale(${scale})`;
  const duration = closing ? 420 : 670;
  const options: KeyframeAnimationOptions = {
    duration, easing: "cubic-bezier(.2,.78,.2,1)", fill: "both",
  };
  const frames = [
    { transform, clipPath: `inset(${top}px 0 ${crop-top}px round ${18/scale}px)` },
    { transform: "none", clipPath: "inset(0px 0 0px round 24px)" },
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
    dialog.querySelector("video")?.pause();
    const animation = fly(dialog, cards.current, true);
    if (animation) animation.onfinish = () => { if (dialog.open) close(); };
    else close();
  }
  const other = films.find(item => item !== film)!;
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
          }}>Next <strong>{other.title}</strong> <PiArrowRight /></button>
        </nav>
        <div className="work-spread" key={film.id}>
          <div className="work-story">
            <div className="work-credit">{film.category} <i/> {film.role}</div>
            <h2 id="work-title" aria-live="polite">{film.title}</h2>
            <p>{film.story}</p>
            <div className="work-links">
              <Link to={"/projects#" + film.id}>Project details <PiArrowUpRight /></Link>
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
  const params = new URLSearchParams(search);
  const film = films.find(item => item.id === params.get("project"));
  function path(id?: string) {
    const query = new URLSearchParams(search);
    if (id) query.set("project", id);
    else query.delete("project");
    return { pathname, search: query.toString(), hash: pathname === "/" ? "#work" : "" };
  }
  return (
    <div className="showcase" ref={cards}>
      {films.map(item => (
        <Link key={item.id} to={path(item.id)} state={{ fromShowcase: true }} aria-haspopup="dialog"
          aria-label={`View ${item.title} project`}>
          <div className="project-art" data-project={item.id}>
            <img loading="lazy" src={media(item)+".webp"} width="960" height="816" alt="" />
            <span className="work-play"><PiPlayFill /> {clock(item.duration)}</span>
          </div>
          <h3>{item.title} <PiArrowUpRight /></h3>
          <p>{item.label}</p>
        </Link>
      ))}
      {film && typeof document !== "undefined" && <ProjectView film={film}
        cards={cards}
        close={() => state?.fromShowcase ? navigate(-1) : navigate(path(), { replace: true })}
        next={other => navigate(path(other.id), { replace: true, state })} />}
    </div>
  );
}
