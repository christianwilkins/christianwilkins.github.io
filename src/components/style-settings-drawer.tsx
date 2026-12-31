import { type RefObject, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { PiCheckBold, PiMoon, PiSlidersHorizontal, PiSun, PiX } from "react-icons/pi";
import {
  presets, readStyle, resetStyle, selectPreset, setStyleValue, styleOptions, subscribeStyle,
} from "@/lib/style-config";

export function StyleSettingsDrawer({ dialog }: { dialog: RefObject<HTMLDialogElement | null> }) {
  const style = useSyncExternalStore(subscribeStyle, readStyle, readStyle);
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <>
      <button className="settings-button" aria-label="Open style settings" title="Appearance"
        aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        <PiSlidersHorizontal size={21} />
      </button>
      <dialog className="settings-panel" ref={dialog} aria-label="Style settings"
        onClick={event => { if (event.target === dialog.current) dialog.current?.close(); }}>
        <div>
          <header>
            <h2>Appearance</h2>
            <button onClick={() => { resetStyle(); setTheme("dark"); }}>Reset</button>
            <button aria-label="Close style settings" onClick={() => dialog.current?.close()}><PiX size={19} /></button>
          </header>
          <div className="finishes" role="group" aria-label="3D object">
            {styleOptions.shape.map(({ id, name }) => (
              <button key={id} aria-pressed={style.shape === id}
                onClick={() => setStyleValue("shape", id)}>
                <img src={`/assets/shape-${id}.webp`} alt="" width="192" height="128" loading="lazy" />
                {name}
                {style.shape === id && <PiCheckBold aria-hidden="true" />}
              </button>
            ))}
          </div>
          <div className="glass-finishes" role="group" aria-label="Glass finish">
            {presets.map(preset => (
              <button key={preset.id} aria-pressed={style.palette === preset.id}
                onClick={() => selectPreset(preset)}>
                <img src={`/assets/finish-${preset.id}.webp`} alt="" width="18" height="18" loading="lazy" />
                {preset.name}
              </button>
            ))}
          </div>
          <div className="preference" role="group" aria-label="Mode">
            <span>Mode</span>
            <div>
              <button aria-pressed={resolvedTheme === "dark"} onClick={() => setTheme("dark")}><PiMoon />Dark</button>
              <button aria-pressed={resolvedTheme === "light"} onClick={() => setTheme("light")}><PiSun />Light</button>
            </div>
          </div>
          <div className="preference" role="group" aria-label="Motion">
            <span>Motion</span>
            <div>
              {styleOptions.motion.map(({ id, name }) => (
                <button key={id} aria-pressed={style.motion === id}
                  onClick={() => setStyleValue("motion", id)}>{name}</button>
              ))}
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
