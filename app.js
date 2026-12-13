(() => {
  const $ = id => document.getElementById(id);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const state = { lang: "en", screen: "welcome", exams: [], loadError: false, exam: null, qs: [], index: 0, answers: [], info: {}, result: null, submitted: false, timer: null };
  const screens = { welcome: $("welcomeScreen"), info: $("infoScreen"), quiz: $("quizScreen"), completion: $("completionScreen"), results: $("resultsScreen") };
  const letters = "ABCDEFGH";
  const t = k => I18N[state.lang][k];
  const pick = (o, l) => examText(o, l || state.lang);
  const qlang = () => state.exam.languages.includes(state.lang) ? state.lang : state.exam.languages[0];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function show(name, focus = true) {
    Object.values(screens).forEach(s => s.classList.remove("active"));
    screens[name].classList.add("active"); state.screen = name;
    scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    if (focus) { const h = screens[name].querySelector("h1, h2"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  }
  const meta = e => `${e.totalQuestions} ${t("questionsWord")}${e.duration ? " • " + e.duration + " " + t("minutesWord") : ""} • ${t("passMark")} ${e.passingScore}%`;

  function applyLanguage() {
    const ar = state.lang === "ar";
    document.documentElement.lang = state.lang; document.documentElement.dir = ar ? "rtl" : "ltr";
    document.querySelectorAll("[data-i18n]").forEach(el => { const v = I18N[state.lang][el.dataset.i18n]; if (typeof v === "string") el.innerHTML = v; });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(el => { el.placeholder = I18N[state.lang][el.dataset.i18nPlaceholder]; });
    $("languageLabel").textContent = ar ? "English" : "العربية";
    $("languageToggle").setAttribute("aria-label", ar ? "Switch to English" : "التبديل إلى العربية");
    $("nameError").textContent = ""; $("participantName").classList.remove("invalid");
    renderCatalog();
    if (state.exam && state.screen === "info") fillInfo();
    if (state.screen === "quiz") { $("quizTypeLabel").textContent = pick(state.exam.title); renderQuestion(); }
    if (state.screen === "results" && state.result) renderResults();
  }

  function toast(m) { const el = $("toast"); el.textContent = m; el.classList.add("show"); clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove("show"), 3200); }

  function renderCatalog() {
    const box = $("examList"); box.innerHTML = "";
    if (state.loadError || !state.exams.length) { const p = document.createElement("p"); p.className = "field-hint"; p.textContent = state.loadError ? t("loadError") : t("noExams"); box.append(p); return; }
    state.exams.forEach((e, i) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "assessment-card " + (i % 2 ? "post-card" : "pre-card");
      const ic = document.createElement("span"); ic.className = "card-icon"; ic.setAttribute("aria-hidden", "true"); ic.textContent = e.icon || "📝";
      const c = document.createElement("span"); c.className = "card-content";
      const s = document.createElement("strong"); s.textContent = pick(e.title);
      const d = document.createElement("small"); d.textContent = pick(e.description);
      const m = document.createElement("small"); m.className = "exam-meta"; m.textContent = pick(e.category) + " • " + meta(e);
      const cta = document.createElement("span"); cta.className = "card-cta arrow-end"; const ct = document.createElement("span"); ct.textContent = t("startExam"); cta.append(ct);
      c.append(s, d, m, cta); b.append(ic, c);
      b.addEventListener("click", () => { state.exam = e; fillInfo(); show("info"); });
      box.append(b);
    });
  }

  function fillInfo() {
    const e = state.exam;
    $("infoCategory").textContent = pick(e.category); $("infoTitle").textContent = pick(e.title);
    $("infoDesc").textContent = pick(e.description); $("infoMeta").textContent = meta(e);
  }

  function prepare(exam) {
    const s = exam.settings;
    let qs = exam.questions.map(q => {
      let opts, correct, kind = "single";
      if (q.type === "true-false") { opts = [{ id: 1, text: { en: "True", ar: "صح" } }, { id: 0, text: { en: "False", ar: "خطأ" } }]; correct = [q.correctAnswer ? 1 : 0]; }
      else if (q.type === "short-answer") { kind = "text"; opts = []; correct = []; }
      else { opts = q.options.map((o, i) => ({ id: i, text: o })); correct = [].concat(q.correctAnswer); if (q.type === "multiple-select") kind = "multi"; if (s.shuffleAnswers) opts = shuffle(opts); }
      const accepted = q.acceptedAnswers ? Object.values(q.acceptedAnswers).flat() : [];
      return { id: q.id, kind, question: q.question, opts, correct, accepted, points: q.points, icon: q.icon, category: q.category };
    });
    return s.shuffleQuestions ? shuffle(qs) : qs;
  }

  function start() {
    const input = $("participantName"), name = input.value.trim();
    if (!name) { input.classList.add("invalid"); $("nameError").textContent = t("enterName"); input.focus(); toast(t("enterName")); return; }
    state.info = { name, org: $("participantOrg").value.trim(), pid: $("participantId").value.trim() };
    state.qs = prepare(state.exam); state.index = 0; state.answers = state.qs.map(q => q.kind === "multi" ? [] : q.kind === "text" ? "" : null);
    state.submitted = false; state.result = null;
    $("quizTypeLabel").textContent = pick(state.exam.title);
    $("progressTotal").textContent = "/ " + String(state.qs.length).padStart(2, "0");
    $("progressTrack").setAttribute("aria-valuemax", state.qs.length);
    startTimer(); renderQuestion(); show("quiz", false); $("questionText").focus({ preventScroll: true });
  }

  function startTimer() {
    stopTimer(); const e = state.exam, box = $("timerBox");
    box.classList.toggle("hidden", !(e.settings.timer && e.duration > 0));
    if (box.classList.contains("hidden")) return;
    const end = Date.now() + e.duration * 60000;
    const tick = () => {
      const left = Math.max(0, Math.round((end - Date.now()) / 1000));
      $("timerText").textContent = String(Math.floor(left / 60)).padStart(2, "0") + ":" + String(left % 60).padStart(2, "0");
      box.classList.toggle("low", left <= 60);
      if (left <= 0) { stopTimer(); toast(t("timeUp")); submit(true); }
    };
    tick(); state.timer = setInterval(tick, 500);
  }
  function stopTimer() { clearInterval(state.timer); state.timer = null; }

  function renderQuestion(moveFocus = false) {
    const q = state.qs[state.index], L = qlang(), n = state.index + 1, N = state.qs.length;
    $("progressNumber").textContent = String(n).padStart(2, "0");
    $("progressFill").style.width = (n / N * 100) + "%"; $("progressTrack").setAttribute("aria-valuenow", n);
    $("questionCount").textContent = `${t("question")} ${String(n).padStart(2, "0")} ${t("of")} ${String(N).padStart(2, "0")}`;
    $("questionCategory").textContent = pick(q.category || state.exam.category, L);
    $("questionIcon").textContent = q.icon || state.exam.icon || "📝";
    $("questionText").textContent = pick(q.question, L);
    const list = $("answersList"); list.innerHTML = "";
    $("selectHint").textContent = q.kind === "multi" ? t("selectAll") : "";
    if (q.kind === "text") {
      const inp = document.createElement("input"); inp.type = "text"; inp.className = "name-input"; inp.maxLength = 200; inp.value = state.answers[state.index] || ""; inp.placeholder = t("typeAnswer");
      inp.setAttribute("aria-label", t("typeAnswer"));
      inp.addEventListener("input", () => { state.answers[state.index] = inp.value; $("validationMessage").textContent = ""; });
      list.append(inp);
    } else q.opts.forEach((o, i) => {
      const cur = state.answers[state.index], sel = q.kind === "multi" ? cur.includes(o.id) : cur === o.id;
      const b = document.createElement("button"); b.type = "button"; b.className = "answer-option" + (sel ? " selected" : ""); b.setAttribute("aria-pressed", sel);
      const l = document.createElement("span"); l.className = "answer-letter"; l.textContent = q.kind === "multi" && sel ? "✓" : letters[i]; l.setAttribute("aria-hidden", "true");
      const tx = document.createElement("span"); tx.className = "answer-text"; tx.textContent = pick(o.text, L);
      b.append(l, tx);
      b.addEventListener("click", () => {
        const a = state.answers[state.index];
        state.answers[state.index] = q.kind === "multi" ? (a.includes(o.id) ? a.filter(x => x !== o.id) : [...a, o.id]) : o.id;
        $("validationMessage").textContent = ""; renderQuestion();
        list.children[i] && list.children[i].focus({ preventScroll: true });
      });
      list.append(b);
    });
    $("previousQuestion").classList.toggle("hidden", state.index === 0 || !state.exam.settings.allowBack);
    $("nextQuestion").classList.toggle("hidden", state.index === N - 1);
    $("submitQuiz").classList.toggle("hidden", state.index !== N - 1);
    $("validationMessage").textContent = "";
    if (moveFocus) $("questionText").focus({ preventScroll: true });
  }

  function next() {
    if (!isAnswered(state.qs[state.index], state.answers[state.index])) { $("validationMessage").textContent = t("answerRequired"); return; }
    state.index++; renderQuestion(true);
  }

  function submit(auto) {
    if (state.submitted) return;
    if (auto !== true) {
      if (state.qs.some((q, i) => !isAnswered(q, state.answers[i]))) { $("validationMessage").textContent = t("allRequired"); return; }
      if (!confirm(t("confirmSubmit"))) return;
    }
    state.submitted = true; stopTimer();
    state.result = calculateResult(state.exam, state.qs, state.answers, state.info);
    try { localStorage.setItem("connect-last-result", JSON.stringify(state.result)); } catch (e) {}
    show("completion");
  }

  function renderResults() {
    const r = state.result, ar = state.lang === "ar";
    $("resultType").textContent = pick(r.examTitle);
    $("scoreValue").textContent = r.score + "%";
    $("scoreRing").style.background = `conic-gradient(#F28C28 ${r.score * 3.6}deg, #EAF2FC ${r.score * 3.6}deg 360deg)`;
    $("scoreRing").setAttribute("aria-label", `${t("yourScore")}: ${r.score}%`);
    $("resultName").textContent = r.name;
    $("resultDate").textContent = new Date(r.date).toLocaleDateString(ar ? "ar-EG" : "en-GB", { year: "numeric", month: "long", day: "numeric" }) + (r.org ? " • " + r.org : "") + (r.pid ? " • #" + r.pid : "");
    $("correctCount").textContent = r.correct; $("incorrectCount").textContent = r.incorrect; $("totalCount").textContent = r.total;
    $("resultStatusText").textContent = (r.passed ? t("passedLabel") : t("notPassedLabel")) + " • " + t("passMarkLabel") + " " + r.passingScore + "%";
    $("resultStatus").classList.toggle("is-pass", r.passed);
    $("motivationText").textContent = r.passed ? t("excellent") : t("encourage");
    $("reportYear").textContent = new Date(r.date).getFullYear();
    const box = $("reviewBox"), list = $("reviewList"); list.innerHTML = "";
    box.classList.toggle("hidden", !r.showAnswers);
    if (r.showAnswers) r.review.forEach((x, i) => {
      const d = document.createElement("div"); d.className = "review-item " + (x.ok ? "ok" : "bad");
      const h = document.createElement("strong"); h.textContent = `${i + 1}. ${pick(x.q)}`;
      const join = a => a.length ? a.map(v => pick(v)).join(state.lang === "ar" ? "، " : ", ") : t("noAnswer");
      const a = document.createElement("p"); a.textContent = `${t("yourAnswer")}: ${join(x.yours)}`;
      d.append(h, a);
      if (!x.ok) { const c = document.createElement("p"); c.textContent = `${t("correctAnswerLabel")}: ${join(x.right)}`; d.append(c); }
      list.append(d);
    });
  }

  async function download() {
    if (!state.result) return;
    const url = URL.createObjectURL(await createResultImage(state.result, state.lang));
    const a = document.createElement("a"); a.href = url; a.download = `result-${state.result.examId}.png`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000); toast(t("imageSaved"));
  }

  function leaveQuiz() { if (state.screen === "quiz" && !confirm(t("leaveConfirm"))) return false; stopTimer(); return true; }

  $("startExam").addEventListener("click", start);
  $("infoBack").addEventListener("click", () => show("welcome"));
  $("participantName").addEventListener("input", () => { $("participantName").classList.remove("invalid"); $("nameError").textContent = ""; });
  $("languageToggle").addEventListener("click", () => { state.lang = state.lang === "en" ? "ar" : "en"; applyLanguage(); });
  $("previousQuestion").addEventListener("click", () => { if (state.index > 0) { state.index--; renderQuestion(true); } });
  $("nextQuestion").addEventListener("click", next);
  $("submitQuiz").addEventListener("click", () => submit());
  $("backHome").addEventListener("click", () => { if (leaveQuiz()) show("welcome"); });
  $("brandHome").addEventListener("click", e => { e.preventDefault(); if (leaveQuiz()) show("welcome"); });
  $("viewResults").addEventListener("click", () => { renderResults(); show("results"); });
  $("resultsHome").addEventListener("click", () => show("welcome"));
  $("downloadImage").addEventListener("click", download);
  $("shareWhatsApp").addEventListener("click", async () => {
    if (!state.result) return;
    const s = await shareResult(state.result, state.lang);
    if (s === "fallback") toast(t("whatsAppFallback")); else if (s !== "cancelled") toast(state.lang === "ar" ? "تم فتح خيارات المشاركة." : "Sharing options opened.");
  });
  $("newAssessment").addEventListener("click", () => {
    if (!confirm(t("newConfirm"))) return;
    state.result = null; state.exam = null; state.submitted = false; ["participantName", "participantOrg", "participantId"].forEach(i => $(i).value = ""); show("welcome");
  });
  addEventListener("beforeunload", e => { if (state.screen === "quiz" && !state.submitted) { e.preventDefault(); e.returnValue = ""; } });

  $("footerYear").textContent = new Date().getFullYear();
  applyLanguage();
  ExamManager.loadAll().then(({ exams, error }) => {
    if (location.search.includes("preview=1")) { // draft sent by exam-builder.html
      try { const e = JSON.parse(sessionStorage.getItem("exam-preview")); if (!ExamManager.validate(e).length) { e.status = "active"; exams = [ExamManager.normalize(e), ...exams]; error = false; } } catch (err) {}
    }
    state.exams = exams; state.loadError = error; renderCatalog();
  });

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost"))
    addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(() => {}));
})();
