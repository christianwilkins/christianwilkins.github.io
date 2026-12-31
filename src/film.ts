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
const snippet = `<iframe src="${url}?embed=1" title="Christian Wilkins — Portfolio film" loading="lazy" allow="fullscreen; picture-in-picture" allowfullscreen style="display:block;width:100%;aspect-ratio:16/9;border:0;border-radius:16px"></iframe>`;
const dialog = document.querySelector("dialog")!;
const input = dialog.querySelector("textarea")!;
const heading = dialog.querySelector("h2")!;
const copy = document.querySelector<HTMLButtonElement>("#copy")!;
const status = document.querySelector<HTMLElement>('[role="status"]')!;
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
  input.value = text;
  copy.textContent = text === url ? "Copy link" : "Copy embed code";
  if (!dialog.open) dialog.showModal();
  input.select();
}
copy.onclick = () => copyText(input.value);
document.querySelector<HTMLButtonElement>("#share")!.onclick = () => copyText(url);
document.querySelector<HTMLButtonElement>("#embed")!.onclick = () => openCopyDialog(snippet);
