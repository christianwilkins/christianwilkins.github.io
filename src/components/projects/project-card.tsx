import { useLayoutEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { PiPlus, PiArrowUpRight } from "react-icons/pi";
import type { Project } from "@/data/projectsData";

export function ProjectCard({ project }: { project: Project }) {
  const { hash, key } = useLocation();
  const entry = useRef<HTMLDetailsElement>(null);
  const links = [
    ["Website", project.liveLink],
    ["App Store", project.appStoreLink],
    ["GitHub", project.githubLink],
  ];

  useLayoutEffect(() => {
    if (entry.current && hash === "#" + project.id) {
      entry.current.open = true;
      entry.current.scrollIntoView({ behavior: "instant", block: "start" });
      entry.current.querySelector("summary")?.focus({ preventScroll: true });
    }
  }, [hash, key, project.id]);

  return (
    <details ref={entry} id={project.id} className="project-entry">
      <summary>
        <img className="entry-art" src={project.image} width="240" height="180" alt="" loading="lazy" decoding="async" />
        <span>
          <strong>{project.title}</strong>
          <span>{project.summary}</span>
        </span>
        <small>{project.role}</small>
        <PiPlus size={26} />
      </summary>
      <div className="entry-body">
        <p>{project.description}</p>
        <p className="entry-meta">{project.timeline} · {project.technologies.join(" / ")}</p>
        <div className="entry-lists">
          <section>
            <h2>Highlights</h2>
            <ul>{project.highlights.map(text => <li key={text}>{text}</li>)}</ul>
          </section>
          <section>
            <h2>Impact</h2>
            <ul>{project.impact.map(text => <li key={text}>{text}</li>)}</ul>
          </section>
        </div>
        <div className="flex flex-wrap gap-5">
          {project.demoLink && <Link className="ui-link" to={project.demoLink} state={{ fromShowcase: true }}>
            Watch demo <PiArrowUpRight className="inline" />
          </Link>}
          {links.map(([label, url]) => url && (
            <a key={label} href={url} className="ui-link" target="_blank" rel="noopener noreferrer">
              {label} <PiArrowUpRight className="inline" />
            </a>
          ))}
        </div>
      </div>
    </details>
  );
}
