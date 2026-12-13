// Loads data/exams-index.json, fetches every exam file, validates it and fills in defaults.
window.ExamManager = (() => {
  const TYPES = ["multiple-choice", "multiple-select", "true-false", "short-answer"];
  const hasText = o => o && (typeof o === "string" || o.en || o.ar);

  function validate(e) {
    const p = [];
    if (!e || typeof e !== "object") return ["not an object"];
    if (!e.id || typeof e.id !== "string") p.push("missing id");
    if (!hasText(e.title)) p.push("missing title");
    if (!Array.isArray(e.questions) || !e.questions.length) p.push("no questions");
    (e.questions || []).forEach((q, i) => {
      const n = `question ${i + 1}`;
      if (!TYPES.includes(q.type)) return p.push(`${n}: unknown type "${q.type}"`);
      if (!hasText(q.question)) p.push(`${n}: missing text`);
      if (q.type === "multiple-choice" || q.type === "multiple-select") {
        if (!Array.isArray(q.options) || q.options.length < 2) return p.push(`${n}: needs 2+ options`);
        const ok = v => Number.isInteger(v) && v >= 0 && v < q.options.length;
        if (q.type === "multiple-choice" && !ok(q.correctAnswer)) p.push(`${n}: bad correctAnswer`);
        if (q.type === "multiple-select" && !(Array.isArray(q.correctAnswer) && q.correctAnswer.length && q.correctAnswer.every(ok))) p.push(`${n}: bad correctAnswer`);
      } else if (q.type === "true-false") {
        if (typeof q.correctAnswer !== "boolean") p.push(`${n}: correctAnswer must be true/false`);
      } else if (!q.acceptedAnswers || !Object.values(q.acceptedAnswers).some(a => Array.isArray(a) && a.length)) p.push(`${n}: needs acceptedAnswers`);
    });
    return p;
  }

  function normalize(e) {
    e.languages = Array.isArray(e.languages) && e.languages.length ? e.languages : ["en", "ar"];
    e.status = e.status || "active";
    e.passingScore = Number.isFinite(e.passingScore) ? e.passingScore : 60;
    e.duration = Number(e.duration) || 0;
    e.settings = Object.assign({ timer: false, shuffleQuestions: false, shuffleAnswers: false, allowBack: true, showCorrectAnswers: false }, e.settings);
    e.questions.forEach((q, i) => { q.id = q.id ?? i + 1; q.points = Number(q.points) > 0 ? Number(q.points) : 1; });
    e.maxScore = e.questions.reduce((s, q) => s + q.points, 0);
    e.totalQuestions = e.questions.length;
    return e;
  }

  async function loadAll() {
    let index;
    try {
      const r = await fetch("./data/exams-index.json", { cache: "no-cache" });
      if (!r.ok) throw new Error(r.status);
      index = await r.json();
    } catch (err) { return { exams: [], error: true }; }
    const loaded = await Promise.all((index.exams || []).map(async item => {
      try {
        const r = await fetch("./data/exams/" + item.file, { cache: "no-cache" });
        if (!r.ok) throw new Error("HTTP " + r.status);
        const e = await r.json();
        const problems = validate(e);
        if (problems.length) throw new Error(problems.join("; "));
        if (item.id && item.id !== e.id) throw new Error(`index id "${item.id}" differs from file id "${e.id}"`);
        return normalize(e);
      } catch (err) { console.warn(`[ExamManager] Skipped ${item.file}: ${err.message}`); return null; }
    }));
    const seen = new Set();
    const exams = loaded.filter(e => {
      if (!e) return false;
      if (seen.has(e.id)) { console.warn(`[ExamManager] Duplicate exam id "${e.id}" ignored`); return false; }
      seen.add(e.id); return true;
    }).filter(e => e.status === "active");
    return { exams, error: false };
  }
  return { loadAll, validate, normalize };
})();
