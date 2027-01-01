// Offline motion studies. Keep each interaction inside the mobile card's center crop.
export function productDemo(id, width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const phase = (t, start, end) => {
    const x = Math.max(0, Math.min(1, (t - start) / (end - start)));
    return x * x * (3 - 2 * x);
  };
  function box(x, y, w, h, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
  }
  function label(value, x, y, size, color, weight = 500) {
    ctx.fillStyle = color;
    ctx.font = weight + " " + size + "px Geist";
    ctx.letterSpacing = "-" + size * 0.032 + "px";
    ctx.fillText(value, x, y);
  }
  function line(points, color, weight) {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = weight;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  function panel(x, y, w, h, r, fill, shade) {
    ctx.save();
    ctx.shadowColor = shade;
    ctx.shadowBlur = 55;
    ctx.shadowOffsetY = 24;
    box(x, y, w, h, r, fill);
    ctx.restore();
  }
  function layer(alpha, dy, draw) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(0, dy);
    draw();
    ctx.restore();
  }
  function resume(t) {
    const violet = "#6242db", ink = "#201a38";
    const a = Math.sin(t * Math.PI * 2);
    const wash = ctx.createRadialGradient(720 + 90 * a, 80, 20, 600, 100, 930);
    wash.addColorStop(0, "#f4dcfc");
    wash.addColorStop(.53, "#c6b8ff");
    wash.addColorStop(1, "#8668ee");
    box(0, 0, width, height, 0, wash);
    const reveal = phase(t, .14, .27) - phase(t, .9, .99);
    const apply = phase(t, .62, .69) - phase(t, .9, .99);
    const press = phase(t, .57, .60) - phase(t, .60, .64);
    ctx.save();
    ctx.translate(480, 408 + 8 * a);
    ctx.rotate(-.035 + a * .022);
    ctx.scale(.9 + reveal * .018, .9 + reveal * .018);
    ctx.translate(-480, -408);
    ctx.save();
    ctx.translate(480, 408);
    ctx.rotate(.105 + a * .02);
    panel(-363, -247, 726, 514, 32, "#f3eaffb0", "#42248650");
    ctx.restore();
    panel(111, 154, 738, 508, 32, "#fefeff", "#37236b45");
    box(151, 197, 46, 46, 13, violet);
    line([[163,220],[173,230],[186,211]], "white", 4);
    label("Experience", 212, 232, 34, ink, 630);
    label("Frontend engineer", 556, 230, 27, "#766e89");
    box(152, 270, 655, 2, 1, "#eae7f1");
    const original = "Built React dashboards for sales teams.";
    const changed = ["Cut report load time by 40% on", "React dashboards for sales teams."];
    layer(1 - phase(apply,0,.47), -10 * apply, () => {
      label(original, 154, 326, 34, ink);
      label("Reduced report load time by 40%.", 154, 370, 34, ink);
    });
    layer(phase(apply,.48,1), (1 - apply) * 20, () => {
      changed.forEach((s, i) => label(s, 154, 326 + i * 44, 35, ink, 570));
    });
    layer(1 - phase(apply,0,.47), 0, () => {
      box(140, 404, 680, 163, 19, "#f1edff");
      label("Suggested edit", 163, 445, 27, violet, 630);
      layer(1 - phase(reveal,0,.34), -10 * reveal, () => {
        label("Lead with the result", 163, 515, 42, ink, 560);
      });
      const visible = Math.max(0, Math.round((phase(t,.2,.46) - phase(t,.9,.95)) * changed.join("").length));
      if (visible > 0) {
        const count = Math.min(visible, changed[0].length);
        label(changed[0].slice(0, count), 163, 492, 34, ink);
        label(changed[1].slice(0, visible - count), 163, 535, 34, ink);
      }
    });
    layer(phase(apply,.48,1), (1 - apply) * 24, () => {
      box(140, 404, 680, 163, 19, "#edfaf5");
      line([[176,482],[191,497],[216,464]], "#098262", 6);
      label("Edit applied", 243, 496, 42, "#08694e", 600);
    });
    label("Undo", 165, 623, 27, apply > .5 ? violet : "#9e96ad", 560);
    box(596 + press*4, 582 + press*2, 220 - press*8, 60 - press*4, 30, apply > .5 ? "#eeebf6" : violet);
    label(apply > .5 ? "Saved" : "Apply edit", apply > .5 ? 668 : 643, 622, 27, apply > .5 ? ink : "white", 610);
    const move = phase(t,.41,.57);
    layer(phase(t,.39,.46) - phase(t,.67,.74), 0, () => {
      ctx.translate(848 - 102 * move, 515 + 108 * move);
      ctx.scale(1 - .16 * press, 1 - .16 * press);
      line([[0,0],[9,47],[20,34],[30,53],[39,48],[28,29],[45,27],[0,0]], "white", 5);
      ctx.fillStyle = ink;
      ctx.fill();
    });
    ctx.restore();
    return canvas;
  }
  function scan(t, scene) {
    ctx.drawImage(scene, 0, 0);
    const result = phase(t,.34,.43) - phase(t,.85,.96);
    const green = "#11593e", ink = "#123428";
    const y = 410 - 163 * Math.cos(t * Math.PI * 4);
    for (const dx of [-1,1]) for (const dy of [-1,1]) {
      const x = 665 + dx * 205, top = 410 + dy * 229;
      line([[x - dx * 43,top],[x,top],[x,top - dy * 43]], "#faffed", 7);
    }
    layer(1-result, 0, () => {
      const glow = ctx.createLinearGradient(0, y-61, 0, y);
      glow.addColorStop(0, "#ecffb900");
      glow.addColorStop(1, "#ecffb985");
      box(462, y-61, 407, 61, 0, glow);
      box(455,y,420,4,2,"#faffd3");
    });
    ctx.save();
    ctx.translate(0, 5 * Math.sin(t * Math.PI * 2));
    const h = 208 + result * 130;
    const top = 408 - h/2;
    panel(62,top,372,h,32,"#fbfff6f7","#04382842");
    box(92,top+30,48,48,24,green);
    line([[104,top+54],[114,top+64],[129,top+44]], "#c8ff90", 4);
    label("RecycleMe",154,top+66,32,green,630);
    layer(1-phase(result,0,.32), -result * 20, () => {
      label("Scanning",92,top+151,51,ink,590);
      for(let i=0;i<3;i++) box(314+i*19,top+138+5*Math.sin(12*Math.PI*t-i),10,10,5,green);
    });
    layer(phase(result,.77,1), (1-result)*20, () => {
      label("Aluminum can",92,top+143,45,ink,620);
      box(92,top+167,209,53,26,"#d5f7b0");
      label("Recyclable",119,top+203,30,green,600);
      label("Empty and rinse",92,top+264,33,ink);
      label("before recycling.",92,top+303,33,ink);
    });
    ctx.restore();
    return canvas;
  }
  return id === "resume-tailor" ? resume : scan;
}
