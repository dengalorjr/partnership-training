(() => {
  const norm = s => String(s ?? "").normalize("NFKD").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/\s+/g, " ").trim().toLowerCase();
  // q: prepared question {kind, correct[], accepted[]}; a: single id | array | string | null
  window.isCorrect = function (q, a) {
    if (q.kind === "text") return a != null && q.accepted.map(norm).includes(norm(a));
    if (q.kind === "multi") { const s = a || []; return s.length === q.correct.length && q.correct.every(c => s.includes(c)); }
    return a !== null && a !== undefined && a === q.correct[0];
  };
  window.isAnswered = (q, a) => q.kind === "text" ? !!String(a ?? "").trim() : q.kind === "multi" ? !!(a && a.length) : a !== null && a !== undefined;

  window.calculateResult = function (exam, qs, answers, info) {
    let earned = 0, correct = 0;
    const review = qs.map((q, i) => {
      const ok = isCorrect(q, answers[i]); if (ok) { earned += q.points; correct++; }
      const txt = ids => q.opts.filter(o => ids.includes(o.id)).map(o => o.text);
      const yours = q.kind === "text" ? (answers[i] ? [String(answers[i])] : []) : txt([].concat(answers[i] ?? []));
      const right = q.kind === "text" ? [q.accepted[0]] : txt(q.correct);
      return { q: q.question, ok, yours, right };
    });
    const total = qs.length, max = exam.maxScore, score = max ? Math.round(earned / max * 100) : 0;
    return { examId: exam.id, examTitle: exam.title, category: exam.category, name: info.name, org: info.org, pid: info.pid,
      earned, max, correct, incorrect: total - correct, total, score, passingScore: exam.passingScore, passed: score >= exam.passingScore,
      showAnswers: !!exam.settings.showCorrectAnswers, review, date: new Date().toISOString() };
  };
})();
