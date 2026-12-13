window.examText = (o, lang) => !o ? "" : typeof o === "string" ? o : (o[lang] || o.en || o.ar || "");
window.buildWhatsAppText = function (r, lang) {
  const t = I18N[lang], ar = lang === "ar";
  const lines = [`🎓 ${examText(r.examTitle, lang)}`, "", `${t.participant}: ${r.name}`];
  if (r.org) lines.push(`${ar ? "المؤسسة" : "Organization"}: ${r.org}`);
  lines.push(`${t.score}: ${r.score}% (${r.earned}/${r.max})`, `${t.correct}: ${r.correct}/${r.total}`, `${t.incorrect}: ${r.incorrect}/${r.total}`,
    `${ar ? "الحالة" : "Status"}: ${r.passed ? t.passedLabel : t.notPassedLabel}`, "", r.passed ? t.excellent : t.encourage, "", t.shareEnding);
  return lines.join("\n");
};
window.shareResult = async function (result, lang) {
  const blob = await createResultImage(result, lang);
  const file = new File([blob], `result-${result.examId}.png`, { type: "image/png" });
  const text = buildWhatsAppText(result, lang);
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], text, title: examText(result.examTitle, lang) }); return "shared"; } catch (e) { if (e.name === "AbortError") return "cancelled"; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = `result-${result.examId}.png`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
  window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener,noreferrer");
  return "fallback";
};
