(() => {
  const $ = id => document.getElementById(id);
  const sample = "Photosynthesis is the process by which green plants prepare their own food. Plants use sunlight, carbon dioxide and water to make glucose and oxygen. Chlorophyll is the green pigment present in leaves that absorbs sunlight. Photosynthesis mainly takes place in the leaves. This process is important because it provides food and releases oxygen into the atmosphere.";
  let mode = "summary", questions = [], answers = {}, current = 0, score = 0;

  const splitSentences = text => (text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || []).map(s => s.trim()).filter(Boolean);
  const escapeHTML = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

  $("notes").addEventListener("input", () => $("charCount").textContent = `${$("notes").value.length} characters`);
  $("sampleBtn").addEventListener("click", () => { $("notes").value = sample; $("notes").dispatchEvent(new Event("input")); });
  $("clearBtn").addEventListener("click", () => { $("notes").value = ""; $("notes").dispatchEvent(new Event("input")); showEmpty(); });
  $("themeToggle").addEventListener("click", () => {
    const dark = document.documentElement.classList.toggle("dark");
    $("themeToggle").textContent = dark ? "☀️" : "🌙";
  });
  $("summarizeBtn").addEventListener("click", () => { mode = "summary"; setTabs(); summarize(); });
  $("quizBtn").addEventListener("click", () => { mode = "quiz"; setTabs(); createQuiz(); });
  $("summaryTab").addEventListener("click", () => { mode = "summary"; setTabs(); summarize(); });
  $("quizTab").addEventListener("click", () => { mode = "quiz"; setTabs(); createQuiz(); });

  function setTabs() {
    $("summaryTab").classList.toggle("active", mode === "summary");
    $("quizTab").classList.toggle("active", mode === "quiz");
  }
  function showEmpty() {
    $("output").innerHTML = '<div class="empty"><div class="empty-icon">🎯</div><h2>Ready to study?</h2><p class="muted">Paste your notes and choose Summary or Quiz me.</p></div>';
  }
  function getNotes() {
    const text = $("notes").value.trim();
    if (text.length < 30) {
      $("output").innerHTML = '<p role="alert" style="color:var(--red)">Please enter at least 30 characters of notes first.</p>';
      return null;
    }
    return text;
  }
  function summarize() {
    const text = getNotes(); if (!text) return;
    const sentences = splitSentences(text);
    const words = (text.toLowerCase().match(/[a-z]{4,}/g) || []);
    const frequency = {};
    words.forEach(word => frequency[word] = (frequency[word] || 0) + 1);
    const ranked = sentences.map((sentence, index) => {
      const terms = sentence.toLowerCase().match(/[a-z]{4,}/g) || [];
      const points = terms.reduce((sum, word) => sum + (frequency[word] || 0), 0) + (index === 0 ? 2 : 0);
      return {sentence, index, points};
    }).sort((a,b) => b.points - a.points);
    const count = Math.min(6, Math.max(2, Math.ceil(sentences.length * .45)));
    const chosen = ranked.slice(0, count).sort((a,b) => a.index - b.index);
    $("output").innerHTML = `<div class="result-head"><h2>📖 Your Summary</h2><span class="pill">Key points</span></div>
      <ol class="summary-list">${chosen.map(item => `<li>${escapeHTML(item.sentence)}</li>`).join("")}</ol>
      <div class="tip">Study tip: Read the summary, then try explaining each point in your own words. This is an extractive summary, not an AI-generated interpretation.</div>
      <button class="button secondary copy-button" id="copySummary" type="button">Copy summary</button>`;
    $("copySummary").addEventListener("click", async () => {
      const content = chosen.map(x => x.sentence).join("\n");
      try { await navigator.clipboard.writeText(content); $("copySummary").textContent = "Copied!"; }
      catch { $("copySummary").textContent = "Copy unavailable — select the text"; }
    });
  }
  function createQuiz() {
    const text = getNotes(); if (!text) return;
    const sentences = splitSentences(text);
    const allWords = [...new Set((text.match(/\b[A-Za-z][A-Za-z-]{4,}\b/g) || []))];
    const stop = new Set(["which","there","their","these","those","because","green","mainly","process","important","about","after","before","where","while","through","between","during","would","could","should"]);
    const pool = [];
    sentences.forEach(sentence => {
      const matches = [...sentence.matchAll(/\b[A-Za-z][A-Za-z-]{4,}\b/g)].filter(m => !stop.has(m[0].toLowerCase()));
      if (!matches.length) return;
      const chosen = matches[Math.floor(Math.random() * matches.length)];
      const answer = chosen[0];
      const distractors = allWords.filter(w => w.toLowerCase() !== answer.toLowerCase()).sort(() => Math.random() - .5).slice(0,3);
      const options = [answer, ...distractors].sort(() => Math.random() - .5);
      pool.push({
        question: sentence.slice(0, chosen.index) + "_____" + sentence.slice(chosen.index + answer.length),
        options, correct: options.indexOf(answer), explanation: `The missing word is "${answer}". It appears in your notes: ${sentence}`
      });
    });
    if (!pool.length) {
      $("output").innerHTML = '<p>Not enough suitable words were found. Add a few more complete sentences and try again.</p>';
      return;
    }
    questions = pool.slice(0, 10); answers = {}; current = 0; score = 0; renderQuestion();
  }
  function renderQuestion() {
    const q = questions[current], done = Object.hasOwn(answers, current);
    $("output").innerHTML = `<div class="result-head"><h2>🧠 Quiz Time!</h2><span class="pill">Question ${current+1} / ${questions.length}</span></div>
      <div class="progress"><span style="width:${((current+1)/questions.length)*100}%"></span></div>
      <div class="question">${escapeHTML(q.question)}</div><div id="options"></div>
      <div id="feedback" class="feedback"></div>
      <div class="main-actions"><button id="next" class="button primary" type="button" ${done ? "" : "disabled"}>${current === questions.length-1 ? "See results" : "Next question"}</button><button id="restart" class="button secondary" type="button">Restart</button></div>`;
    q.options.forEach((option, index) => {
      const button = document.createElement("button");
      button.type = "button"; button.className = "option";
      button.textContent = `${String.fromCharCode(65+index)}. ${option}`;
      if (done) {
        button.disabled = true;
        if (index === q.correct) button.classList.add("correct");
        else if (index === answers[current]) button.classList.add("wrong");
      }
      button.addEventListener("click", () => {
        if (Object.hasOwn(answers,current)) return;
        answers[current] = index; if (index === q.correct) score++;
        renderQuestion();
      });
      $("options").appendChild(button);
    });
    if (done) $("feedback").innerHTML = `${answers[current] === q.correct ? '<strong style="color:var(--green)">✓ Correct!</strong>' : '<strong style="color:var(--red)">✗ Not quite.</strong>'}<span class="explanation">${escapeHTML(q.explanation)}</span>`;
    $("next").addEventListener("click", () => {
      if (!done) return;
      if (current === questions.length-1) showResults();
      else { current++; renderQuestion(); }
    });
    $("restart").addEventListener("click", () => { answers = {}; current = 0; score = 0; renderQuestion(); });
  }
  function showResults() {
    const percent = Math.round(score / questions.length * 100);
    $("output").innerHTML = `<div class="score"><div class="empty-icon">${percent === 100 ? "🏆" : percent >= 60 ? "🌟" : "💪"}</div><h2>Quiz completed!</h2>
      <div class="big">${score} / ${questions.length}</div><p>${percent}% correct answers</p>
      <div class="progress"><span style="width:${percent}%"></span></div>
      <p>${percent === 100 ? "Perfect score! Excellent work!" : percent >= 60 ? "Good work! Review the questions you missed." : "Keep practising. Review your notes and try again."}</p>
      <button id="tryAgain" class="button primary" type="button">Try again</button></div>`;
    $("tryAgain").addEventListener("click", () => { answers = {}; current = 0; score = 0; renderQuestion(); });
  }
})();