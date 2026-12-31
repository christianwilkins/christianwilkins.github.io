import "@fontsource-variable/geist";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "./app/film.css";

const video = document.querySelector("video")!;
const play = document.querySelector<HTMLButtonElement>(".play")!;
function showCover() {
  video.controls = false;
  play.hidden = false;
}
showCover();
play.onclick = async () => {
  play.hidden = true;
  video.controls = true;
  video.focus({ preventScroll: true });
  try {
    await video.play();
  } catch {
    // Keep native controls available for browsers with playback restrictions.
    video.controls = true;
  }
};
video.onended = () => {
  showCover();
  video.load();
};

const url = location.origin + "/film";
const player = `<iframe src="${url}?embed=1" title="Christian Wilkins — Portfolio film" loading="lazy" allow="fullscreen; picture-in-picture" allowfullscreen style="display:block;width:100%;aspect-ratio:16/9;border:0;border-radius:16px"></iframe>`;
const dialog = document.querySelector("dialog")!;
const input = dialog.querySelector("textarea")!;
const heading = dialog.querySelector("h2")!;
const copy = document.querySelector<HTMLButtonElement>("#copy")!;
const status = document.querySelector<HTMLElement>('[role="status"]')!;
const formats = dialog.querySelector<HTMLElement>("#formats")!;
const preview = dialog.querySelector<HTMLElement>("#preview")!;
const hint = dialog.querySelector<HTMLElement>("#hint")!;
const save = dialog.querySelector<HTMLAnchorElement>("#save")!;
const loop = location.origin + "/media/portfolio-loop";
const alt = "Watch Christian Wilkins’ 24-second portfolio film";
const style = "display:block;width:100%;height:auto;border:0;border-radius:16px";

function selectFormat(format: string) {
  for (const button of formats.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset.format === format));
  }
  preview.replaceChildren();
  save.hidden = format === "player";
  input.scrollTop = 0;
  if (format === "player") {
    input.value = player;
    hint.textContent = "Play the full film with sound and controls on your page.";
    return;
  }

  const gif = format === "gif";
  const src = loop + (gif ? ".gif" : ".mp4");
  const media = gif
    ? `<img src="${src}" alt="${alt}" width="512" height="288" style="${style}">`
    : `<video src="${src}" poster="${loop}.jpg" autoplay muted loop playsinline width="960" height="540" style="${style}"></video>`;
  input.value = `<a href="${url}" aria-label="${alt}" style="display:block;max-width:${gif ? 512 : 960}px">${media}</a>`;
  save.href = src;
  save.textContent = gif ? "Save GIF" : "Save MP4";
  hint.textContent = gif
    ? "For email and websites. The GIF links to the full film."
    : "A silent 60 fps loop. Click the preview on your site to open the full film.";

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (gif || still) {
    const image = new Image();
    image.src = still ? loop + ".jpg" : src;
    image.alt = "Preview of the portfolio film link";
    preview.append(image);
  } else {
    const clip = document.createElement("video");
    clip.muted = clip.autoplay = clip.loop = clip.playsInline = true;
    clip.poster = loop + ".jpg";
    clip.src = src;
    preview.append(clip);
  }
}

for (const button of formats.querySelectorAll("button")) {
  button.onclick = () => selectFormat(button.dataset.format!);
}
dialog.onclose = () => preview.replaceChildren();
let toast = 0;
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    dialog.close();
    status.textContent = text === url ? "Link copied" : "Embed code copied";
    clearTimeout(toast);
    toast = window.setTimeout(() => { status.textContent = ""; }, 2000);
  } catch {
    openCopyDialog(text);
    heading.textContent = "Select and copy";
  }
}
function openCopyDialog(text: string) {
  heading.textContent = text === url ? "Share film" : "Embed film";
  formats.hidden = text === url;
  if (formats.hidden) {
    hint.textContent = "";
    save.hidden = true;
  }
  input.value = text;
  copy.textContent = text === url ? "Copy link" : "Copy embed code";
  if (!dialog.open) dialog.showModal();
  input.select();
}
copy.onclick = () => copyText(input.value);
document.querySelector<HTMLButtonElement>("#share")!.onclick = () => copyText(url);
document.querySelector<HTMLButtonElement>("#embed")!.onclick = () => {
  selectFormat("player");
  openCopyDialog(player);
};
