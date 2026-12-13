(() => {
  const C = {
    navy: "#172B4D", blue: "#2457A6", orange: "#F28C28", sky: "#EAF2FC", white: "#FFFFFF",
    text: "#263238", muted: "#55657A", green: "#249B62", red: "#D94A4A", line: "#7FA3DB", onNavy: "#C9D8F0"
  };
  const FONT = 'Alexandria, "Segoe UI", Tahoma, Arial, sans-serif';

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function fillRR(ctx, x, y, w, h, r, color) { ctx.fillStyle = color; rr(ctx, x, y, w, h, r); ctx.fill(); }
  function circle(ctx, x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }

  function font(weight, size) { return `${weight} ${size}px ${FONT}`; }

  // Draw text and shrink it until it fits maxW
  function fitText(ctx, text, x, y, weight, size, maxW, color) {
    let s = size;
    ctx.font = font(weight, s);
    while (ctx.measureText(text).width > maxW && s > 18) { s -= 2; ctx.font = font(weight, s); }
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  function wrapLines(ctx, text, maxW) {
    const words = text.split(" "); const lines = []; let line = "";
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawMark(ctx, cx, cy, size) {
    fillRR(ctx, cx - size / 2, cy - size / 2, size, size, size * 0.27, C.blue);
    const u = size / 48, nodes = [[-13, -13], [13, -13], [-13, 13], [13, 13]];
    ctx.strokeStyle = C.line; ctx.lineWidth = 2.5 * u; ctx.lineCap = "round";
    nodes.forEach(([dx, dy]) => { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + dx * u, cy + dy * u); ctx.stroke(); });
    nodes.forEach(([dx, dy]) => circle(ctx, cx + dx * u, cy + dy * u, 4.5 * u, C.white));
    circle(ctx, cx, cy, 8.5 * u, C.white);
    circle(ctx, cx, cy, 7 * u, C.orange);
  }

  window.createResultImage = async function (result, lang) {
    const canvas = document.getElementById("resultCanvas");
    const ctx = canvas.getContext("2d");
    const ar = lang === "ar";
    const W = 1080, H = 1350;

    try {
      await Promise.all([400, 600, 700, 800].map(w => document.fonts.load(`${w} 24px Alexandria`, "Aaع")));
    } catch (e) { /* fall back to system fonts */ }

    ctx.save();
    ctx.clearRect(0, 0, W, H);
    ctx.direction = ar ? "rtl" : "ltr";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";

    // Background
    ctx.fillStyle = C.navy; ctx.fillRect(0, 0, W, H);
    circle(ctx, 980, 70, 240, "rgba(36,87,166,.40)");
    circle(ctx, 30, 1310, 290, "rgba(36,87,166,.28)");
    ctx.fillStyle = C.orange; ctx.fillRect(0, 0, W, 12);

    // Header
    drawMark(ctx, 540, 118, 96);
    fitText(ctx, examText(result.examTitle, lang), 540, 250, 700, 46, 900, C.white);
    ctx.font = font(400, 27); ctx.fillStyle = C.onNavy;
    ctx.fillText(ar ? "تقرير التقييم" : "Assessment report", 540, 298);

    // Card
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.28)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
    fillRR(ctx, 70, 350, 940, 860, 40, C.white);
    ctx.restore();

    // Assessment type chip
    const typeLabel = ar ? (result.passed ? "ناجح" : "لم يجتز بعد") : (result.passed ? "Passed" : "Not passed yet");
    ctx.font = font(600, 26);
    const chipW = ctx.measureText(typeLabel).width + 72;
    fillRR(ctx, 540 - chipW / 2, 389, chipW, 54, 27, C.sky);
    ctx.fillStyle = result.passed ? C.green : C.blue; ctx.fillText(typeLabel, 540, 426);

    // Participant
    ctx.font = font(500, 23); ctx.fillStyle = C.muted;
    ctx.fillText(ar ? "اسم المتدرب" : "Participant", 540, 497);
    fitText(ctx, result.name, 540, 562, 700, 46, 820, C.navy);
    ctx.fillStyle = "#D6E1F0"; ctx.fillRect(110, 600, 860, 2);

    // Score ring
    const cx = 540, cy = 745, R = 106;
    ctx.lineWidth = 24; ctx.lineCap = "round";
    ctx.strokeStyle = C.sky; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    if (result.score > 0) {
      ctx.strokeStyle = C.orange; ctx.beginPath();
      ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * result.score / 100); ctx.stroke();
    }
    ctx.direction = "ltr";
    ctx.font = font(800, 62); ctx.fillStyle = C.navy; ctx.fillText(result.score + "%", cx, cy + 20);
    ctx.direction = ar ? "rtl" : "ltr";
    ctx.font = font(500, 21); ctx.fillStyle = C.muted; ctx.fillText(ar ? "النتيجة النهائية" : "Final score", cx, cy + 56);

    // Stats
    const stats = [
      { n: result.correct, l: ar ? "إجابات صحيحة" : "Correct answers", c: C.green, bg: "#E8F6EF" },
      { n: result.incorrect, l: ar ? "إجابات خاطئة" : "Incorrect answers", c: C.red, bg: "#FCEBEB" },
      { n: result.total, l: ar ? "إجمالي الأسئلة" : "Total questions", c: C.blue, bg: C.sky }
    ];
    const tileW = 270, gap = 25, startX = (W - (tileW * 3 + gap * 2)) / 2;
    (ar ? stats.slice().reverse() : stats).forEach((s, i) => {
      const x = startX + i * (tileW + gap);
      fillRR(ctx, x, 905, tileW, 118, 22, s.bg);
      ctx.direction = "ltr";
      ctx.font = font(800, 46); ctx.fillStyle = s.c; ctx.fillText(String(s.n), x + tileW / 2, 963);
      ctx.direction = ar ? "rtl" : "ltr";
      ctx.font = font(500, 21); ctx.fillStyle = C.muted; ctx.fillText(s.l, x + tileW / 2, 1000);
    });

    // Motivation message
    const pass = result.passed;
    const msg = pass
      ? (ar ? "أداء رائع! استمر في بناء العلاقات والتعاون وصناعة التغيير الإيجابي." : "Excellent progress! Keep connecting, collaborating, and creating positive change.")
      : (ar ? "كل خطوة فرصة للتعلم. واصل تطوير معرفتك، فخطوتك القادمة تبدأ هنا!" : "Every step is an opportunity to learn. Keep building your knowledge!");
    const bx = 110, by = 1050, bw = 860, bh = 136;
    ctx.save();
    rr(ctx, bx, by, bw, bh, 22); ctx.clip();
    ctx.fillStyle = C.sky; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = C.orange; ctx.fillRect(ar ? bx + bw - 10 : bx, by, 10, bh);
    ctx.restore();
    ctx.font = font(500, 25); ctx.fillStyle = C.navy;
    const lines = wrapLines(ctx, msg, 740), lh = 38;
    const firstY = by + bh / 2 - ((lines.length - 1) * lh) / 2 + 9;
    lines.forEach((l, i) => ctx.fillText(l, bx + bw / 2, firstY + i * lh));

    // Footer
    ctx.font = font(500, 23); ctx.fillStyle = C.onNavy;
    ctx.fillText(new Date(result.date).toLocaleDateString(ar ? "ar-EG" : "en-GB", { year: "numeric", month: "long", day: "numeric" }), 540, 1264);
    ctx.font = font(600, 26); ctx.fillStyle = C.orange;
    ctx.fillText(ar ? "تواصل · تعاون · اصنع التغيير" : "Connect · Collaborate · Create change", 540, 1308);

    ctx.restore();
    return new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  };
})();
