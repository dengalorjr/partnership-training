# Multi-Exam Platform / منصة الامتحانات المتعددة

Static PWA (HTML + CSS + vanilla JS) for GitHub Pages. One engine, unlimited exams defined as JSON.

## Add a new exam (English)
1. Copy `data/exams/sample-exam.json` to `data/exams/my-exam.json` and edit it (unique `id`).
2. Add `{ "id": "my-exam", "file": "my-exam.json" }` to `data/exams-index.json`.
3. Commit and push. The exam appears on the home page after GitHub Pages deploys.
   Bump `CACHE_NAME` in `service-worker.js` only if you changed app code (exam files refresh automatically when online).

### Exam fields
`id`, `title{en,ar}`, `description{en,ar}`, `category`, `icon`, `duration` (minutes), `passingScore` (%), `status` (`active`/`inactive`), `languages`, `settings` (`timer`, `shuffleQuestions`, `shuffleAnswers`, `allowBack`, `showCorrectAnswers`), `questions[]`.

### Question types
- `multiple-choice`: `options[]`, `correctAnswer`: index
- `multiple-select`: `options[]`, `correctAnswer`: [indexes] (full credit only for the exact set)
- `true-false`: `correctAnswer`: true/false
- `short-answer`: `acceptedAnswers`: `{ "en": [...], "ar": [...] }` (case and Arabic diacritics ignored)

Every question has `question{en,ar}` and `points`. Invalid files or duplicate IDs are skipped and logged in the browser console.

## إضافة امتحان جديد (العربية)
1. انسخ الملف `data/exams/sample-exam.json` باسم جديد داخل `data/exams/` وعدّل محتواه (مع `id` فريد).
2. أضف السطر `{ "id": "my-exam", "file": "my-exam.json" }` إلى الملف `data/exams-index.json`.
3. ارفع التغييرات (commit + push) فيظهر الامتحان تلقائياً في الصفحة الرئيسية.

لإيقاف امتحان اجعل `"status": "inactive"`. لا تضع أي مفاتيح أو رموز GitHub داخل الكود.

## Admin / الإدارة
GitHub Pages has no backend, so no fake admin panel is included. Exams are edited as JSON files and published with git (workflow above). Preview locally with `python3 -m http.server` and open `http://localhost:8000`.

## Structure
`index.html`, `manifest.json`, `service-worker.js`, `css/`, `js/` (`app`, `exam-manager`, `scoring`, `image-generator`, `whatsapp`, `translations`), `data/exams-index.json`, `data/exams/*.json`, `assets/`.

## Upload-only workflow / الإضافة بالرفع فقط
One-time setup / إعداد لمرة واحدة: GitHub → Settings → Pages → Source = **GitHub Actions**.

**Add an exam:** repo → `data/exams/` → *Add file → Upload files* → drop your `.json` → *Commit changes*. The index is rebuilt automatically (`scripts/build-index.js`); no need to edit `exams-index.json`. Optional `"order": 1` in the exam sets its position.
**Add/edit questions:** open the exam file on GitHub → pencil icon → edit → *Commit changes*, or upload the file again with the same name.
**Remove an exam:** delete its file, or set `"status": "inactive"`.
Progress/errors: repo → *Actions* tab (about 1 minute).

**إضافة امتحان:** افتح المجلد `data/exams/` على GitHub ← *Add file → Upload files* ← اسحب ملف `.json` ← *Commit changes*. يتم تحديث الفهرس تلقائياً ولا حاجة لتعديل `exams-index.json`.
**تعديل الأسئلة:** افتح ملف الامتحان ← أيقونة القلم ← عدّل ← *Commit changes*، أو ارفع الملف بنفس الاسم.
**الحذف:** احذف الملف أو اجعل `"status": "inactive"`. تابع النشر من تبويب *Actions*.

## Exam builder / منشئ الاختبارات
Open `exam-builder.html` (same site, e.g. `https://<user>.github.io/<repo>/exam-builder.html`, or locally). Fill the form, press **Preview** to try the exam in the real engine, then **Download** the `.json` and upload it to `data/exams/`. **Open exam file** loads an existing file for editing. Drafts autosave in your browser. The page cannot publish by itself (no tokens in frontend code).

افتح `exam-builder.html` واملأ النموذج، اضغط **معاينة** لتجربة الاختبار، ثم **تحميل** ملف `.json` وارفعه إلى `data/exams/`. زر **فتح ملف اختبار** يعدّل ملفاً موجوداً. المسودة تُحفظ تلقائياً في المتصفح.
