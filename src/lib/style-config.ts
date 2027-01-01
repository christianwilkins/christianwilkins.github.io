export const presets = [
  { id: "prism", name: "Prism" },
  { id: "tide", name: "Tide" },
  { id: "silver", name: "Silver" },
] as const;

export const styleOptions = {
  shape: [
    { id: "ribbon", name: "Ribbon" },
    { id: "halo", name: "Halo" },
    { id: "knot", name: "Knot" },
  ],
  palette: presets,
  motion: [{ id: "full", name: "Auto" }, { id: "scroll", name: "Scroll" }, { id: "still", name: "Still" }],
} as const;

export type StyleSettingKey = keyof typeof styleOptions;
export type Shape = (typeof styleOptions.shape)[number]["id"];
export type Palette = (typeof presets)[number]["id"];
type Style = { [K in StyleSettingKey]: (typeof styleOptions)[K][number]["id"] };
const defaults: Style = { shape: "ribbon", palette: "prism", motion: "full" };
let current = defaults;
const listeners = new Set<() => void>();

export function subscribeStyle(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export const readStyle = () => current;

function update(next: Style, save = true) {
  current = next;
  Object.assign(document.documentElement.dataset, next);
  if (save) {
    try {
      localStorage.setItem("style.shape", next.shape);
      localStorage.setItem("style.palette", next.palette);
      localStorage.setItem("style.motion", next.motion);
    } catch {
      // Keep edits in memory when browser storage is unavailable.
    }
  }
  listeners.forEach(listener => listener());
}

export function restoreStyle() {
  const next = { ...defaults };
  try {
    const shape = localStorage.getItem("style.shape");
    next.shape = styleOptions.shape.find(p => p.id === shape)?.id ?? defaults.shape;
    const palette = localStorage.getItem("style.palette");
    next.palette = presets.find(p => p.id === palette)?.id ?? defaults.palette;
    const motion = localStorage.getItem("style.motion");
    next.motion = styleOptions.motion.find(p => p.id === motion)?.id ?? defaults.motion;
  } catch {
    // Storage may be disabled in a private browser.
  }
  update(next, false);
}

export function resetStyle() { update(defaults); }

export function selectPreset(preset: (typeof presets)[number]) {
  update({ ...current, palette: preset.id });
}

export function setStyleValue(key: StyleSettingKey, value: string) {
  if (styleOptions[key]?.some(option => option.id === value)) {
    update({ ...current, [key]: value });
  }
}
