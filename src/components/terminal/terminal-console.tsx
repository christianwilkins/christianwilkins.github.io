"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { PiArrowUp, PiArrowUpRight, PiArrowUUpLeft, PiTerminal, PiTrash } from "react-icons/pi";
import { terminalCommandGuide, terminalSocialLinks } from "@/data/terminalData";
import { useTerminalEngine } from "./use-terminal-engine";
import "./terminal.css";

const shortcuts = [
  { command: "projects", description: "Browse my work" },
  { command: "open thoughts", description: "Read my writing" },
  { command: "contact", description: "Get in touch" },
  { command: "help", description: "All commands" },
];

function Output({ text }: { text: string }) {
  const link = terminalSocialLinks.find(item => text.endsWith(item.value));
  if (!link) return text;
  const url = new URL(link.value);
  return (
    <a href={link.value} target={url.protocol === "mailto:" ? undefined : "_blank"} rel="noopener noreferrer">
      {link.label} · {url.hostname || url.pathname} <PiArrowUpRight />
    </a>
  );
}

export function TerminalConsole() {
  const { input, setInput, handleSubmit, handleKeyDown, history, runCommand } = useTerminalEngine();
  const field = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const query = input.trim().toLowerCase();
  const suggestions = query
    ? terminalCommandGuide.filter(item => item.command.startsWith(query)).slice(0, 4)
    : shortcuts;
  const showSuggestions = !history.length || (!!query && suggestions.length > 0);

  useEffect(() => {
    if (matchMedia("(pointer: fine)").matches) field.current?.focus({ preventScroll: true });
  }, []);

  useLayoutEffect(() => {
    const container = log.current;
    if (!container) return;
    // Keep the start of long replies in view, especially contact details on phones.
    const inputs = container.querySelectorAll<HTMLElement>('[data-type="input"]');
    const last = inputs[inputs.length - 1];
    container.scrollTop = showSuggestions || !last ? 0 : last.offsetTop;
  }, [history, showSuggestions]);

  function execute(command: string) {
    if (command.includes("<")) {
      setInput(command.split("<")[0]);
      field.current?.focus();
    } else {
      runCommand(command);
      if (matchMedia("(pointer: fine)").matches) field.current?.focus({ preventScroll: true });
    }
  }

  return (
    <section id="console" className="console" aria-label="Terminal">
      <header>
        <PiTerminal size={21} />
        <strong>Terminal</strong>
        {history.length > 0 && (
          <button type="button" aria-label="Clear terminal" onClick={() => execute("clear")}><PiTrash /></button>
        )}
      </header>
      <div className="console-log" ref={log} role="log" aria-label="Terminal output">
        {showSuggestions ? (
          <div className="console-actions">
            {suggestions.map(({ command, description }) => (
              <button key={command} type="button" onClick={() => execute(command)}>
                <span>{description}</span><code>{command}</code><PiArrowUUpLeft />
              </button>
            ))}
            {!suggestions.length && <p>Press Enter to run this command or try <code>help</code>.</p>}
          </div>
        ) : history.map(entry => (
          <div className="console-entry" key={entry.id} data-tone={entry.tone} data-type={entry.type}>
            {entry.type === "input" ? <>› {entry.content}</> : <Output text={entry.content} />}
          </div>
        ))}
      </div>
      <form onSubmit={handleSubmit}>
        <span aria-hidden="true">›</span>
        <input type="text" ref={field} aria-label="Terminal command" placeholder="Type a command…"
          spellCheck={false} autoComplete="off" autoCorrect="off" autoCapitalize="off"
          value={input} onChange={event => setInput(event.target.value)} onKeyDown={handleKeyDown} />
        <button type="submit" aria-label="Run command" disabled={!query}><PiArrowUp /></button>
      </form>
    </section>
  );
}
