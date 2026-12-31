import Link from "next/link";
import { PiArrowUpRight } from "react-icons/pi";

export function SelectedWork() {
  return (
    <div className="showcase">
      <Link href="/projects#paira">
        <div className="project-art paira">
          <img src="/assets/work/events-calendar.webp" alt="Paira events calendar" loading="lazy" />
          <img src="/assets/work/date-discovery.webp" alt="Paira date discovery" loading="lazy" />
        </div>
        <h3>Paira <PiArrowUpRight /></h3>
        <p>Double dating and group chat</p>
      </Link>
      <Link href="/projects#rekive">
        <div className="project-art rekive" aria-hidden="true">
          <div className="edition">
            <b>ReKive</b>
            <div className="press"><span>Politics</span><span>News archive</span></div>
            <div className="print">
              <svg viewBox="0 0 240 132">
                {Array.from({length: 44}, (_, i) => (
                  <ellipse key={i} cx="120" cy="66" rx={117 - i * 1.25} ry={58 - i * .8}
                    transform={`rotate(${i*3.35} 120 66)`} fill="none" stroke="currentColor" strokeWidth="1.2" />
                ))}
              </svg>
            </div>
          </div>
        </div>
        <h3>ReKive <PiArrowUpRight /></h3>
        <p>Political news from multiple perspectives</p>
      </Link>
    </div>
  );
}
