// Offline motion study for Selected work. Run with node scripts/render-rekive.mjs.
// All three headlines describe the same fictional local transit proposal.
import { chromium } from "playwright";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";

const artwork = `<!doctype html><style>
*{box-sizing:border-box}
body{margin:0;overflow:hidden;background:radial-gradient(ellipse at 80% 22%,#ffbe93,#f07948 57%,#a9381a);color:#1b1b24;perspective:1780px;height:1020px}
article{position:absolute;left:205px;top:80px;width:790px;height:880px;background:linear-gradient(102deg,#fffef5,#eee8dd);padding:38px;
box-shadow:0 2px 0 #ab9886,1px 5px #faf4eb,2px 8px #baa99e,2px 11px #fff8ed,2px 14px #b6a190,0 27px 44px #62160052,0 75px 100px #54180063}
h1{font:bold 205px/.98 Georgia;letter-spacing:-16px;text-align:center;margin:0 16px 20px 0}
header{border-block:3px solid;display:flex;justify-content:space-between;align-items:center;padding:12px 0;font:23px/1 monospace;text-transform:uppercase;letter-spacing:2px}
svg{display:block;background:#191d2b;width:100%;height:475px;margin-top:22px}
b{font:bold 51px/1 Georgia;letter-spacing:-3px;text-transform:none}
#read,#brief{width:900px;height:772px;left:150px;top:124px;padding:48px}
#read header,#brief header{border-top:none;padding-top:0;padding-bottom:22px}
small{display:block;text-transform:uppercase;letter-spacing:3px;font:23px/1.2 monospace;color:#aa3816;margin-bottom:12px}
section{border-bottom:1px solid #bdb7ab;padding:32px 0;font:54px/1.04 Georgia;letter-spacing:-2.3px;text-wrap:balance}
mark{color:inherit;background:linear-gradient(90deg,#ffb283,#ffb283) no-repeat left 88%/var(--x,0) 36%}
#brief small{margin-top:40px}
h2{font:75px/.99 Georgia;letter-spacing:-4px;margin:10px 0 28px}
p{font:37px/1.23 Georgia;letter-spacing:-.7px;margin:0}
#brief svg{height:167px;margin-top:32px}
</style>
<article id="read"><header><b>ReKive</b>Sample coverage</header>
<section><small>01 &nbsp; / &nbsp; Local news</small>City proposes <mark>late buses</mark><br>on weekends</section>
<section><small>02 &nbsp; / &nbsp; Community</small>A ride home for <mark>shift workers</mark></section>
<section><small>03 &nbsp; / &nbsp; City budget</small>Who will <mark>pay for</mark> the extra<br>hours of service?</section></article>
<article id="brief"><header><b>ReKive</b>Summary &nbsp; / &nbsp; 03 sources</header>
<small>Public transit</small><h2>Weekend buses<br>could run until 2 a.m.</h2>
<p>The proposal would give late-shift workers a ride home. The city has yet to decide how to fund the extra service.</p>
<svg viewBox="0 0 800 167" preserveAspectRatio="none"></svg></article>
<article id="cover"><h1>ReKive</h1><header>Politics<span>News archive</span></header><svg viewBox="0 0 710 475"></svg></article>`;

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1020 } });
  await page.setContent(artwork);
  await page.evaluate(() => {
    const [headlines, brief, cover] = document.querySelectorAll("article");
    const marks = document.querySelectorAll("mark");
    const lines = (parent, count, tag) => Array.from({length: count}, () => {
      const line = document.createElementNS("http://www.w3.org/2000/svg",tag);
      line.setAttribute("fill","none");
      line.setAttribute("stroke","#ff8149");
      line.setAttribute("stroke-width", "3");
      parent.querySelector("svg").append(line);
      return line;
    });
    const rings = lines(cover, 54, "ellipse");
    const waves = lines(brief, 28, "path");
    const ease = t => (1 - Math.cos(Math.PI * Math.min(1,Math.max(0,t)))) / 2;
    window.draw = t => {
      const angle = 2*Math.PI*t/12;
      const uncover = ease((t-2.3)/1.1) - ease((t-10.9)/1.1);
      const reveal = ease((t-6.3)/1.05);
      const drop = ease((t-10.95)/1.05);
      cover.style.transform = `translate3d(${-1560*uncover}px,${38*Math.cos(angle)-240*uncover}px,${200*uncover}px) rotateY(${-9*Math.cos(angle)-42*uncover}deg) rotateX(10deg) rotateZ(${9-7*Math.sin(angle)-25*uncover}deg)`;
      headlines.style.transform = `translate3d(0,0,${-190+190*uncover-125*reveal}px) rotateZ(${-8+8*uncover+11*reveal}deg)`;
      headlines.style.opacity = String(ease((t-1.7)/.6) * (1-ease((t-6.8)/.6)));
      brief.style.transform = `translate3d(${1470*(1-reveal)}px,${50*Math.sin(angle*2)+120*drop}px,${150*(1-reveal)-220*drop}px) rotateY(${33*(1-reveal)}deg) rotateZ(${21-23*reveal+7*drop}deg)`;
      brief.style.opacity = String(1-ease((t-11.5)/.48));
      marks.forEach((el,i)=>el.style.setProperty("--x",100*ease((t-3.4-i*.76)/.62)+"%"));
      rings.forEach((el,i) => {
        el.setAttribute("cx","355"); el.setAttribute("cy","237.5");
        el.setAttribute("rx",String(336-i*3.2));
        el.setAttribute("ry",String(164-i*1.8));
        el.setAttribute("transform",`rotate(${-16+angle*19+i*(2.85+.65*Math.sin(angle))} 355 237.5)`);
      });
      waves.forEach((el,i) => {
        const height=4+i*5.8, shift=95*Math.sin(angle*4+i*.05);
        el.setAttribute("d",`M-2 ${height} C280 ${height-245+shift} 520 ${height+245-shift} 802 ${height}`);
      });
    };
  });
  const dest = "public/media/work/rekive";
  const encoder = spawn("ffmpeg", ["-v","error","-y","-framerate","30","-f","image2pipe","-i","-",
    "-an","-vf","scale=960:816:flags=lanczos","-c:v","libx264","-crf","22","-g","60","-pix_fmt","yuv420p","-movflags","+faststart",dest+".mp4"],
    { stdio: ["pipe","ignore","inherit"] });
  const done = once(encoder, "exit");
  try {
    for(let i=0;i<360;i++) {
      await page.evaluate(t => window.draw(t), i/30);
      if (!i) execFileSync("cwebp", ["-quiet","-q","86","-resize","960","816","-o",dest+".webp","--","-"], { input: await page.screenshot() });
      const frame = await page.screenshot({type:"jpeg",quality:97});
      if(!encoder.stdin.write(frame)) await once(encoder.stdin,"drain");
    }
  } finally { encoder.stdin.end(); }
  if ((await done)[0]) throw new Error("ReKive render failed");
} finally { await browser.close(); }
