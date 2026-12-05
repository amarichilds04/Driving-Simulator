// RoadReady extra features: progress stats, mock exam, road sign quiz, badges,
// guide reading progress, confetti and keyboard shortcuts.
// Everything is saved in this browser only (localStorage).

const STATS_KEY = 'roadReadyStats';

function emptyStats() {
    return {
        answered: {},        // questionId -> { right, wrong, lastCorrect }
        practiceRight: 0,
        practiceTotal: 0,
        mockExams: [],       // { date, correct, total, seconds, passed }
        signQuizzes: [],     // { date, correct, total }
        activeDays: [],      // 'YYYY-MM-DD'
        chaptersRead: [],    // chapter numbers
        chapterSeconds: {},  // chapter -> seconds spent reading
        badges: {}           // badgeId -> date earned
    };
}

function loadStats() {
    try {
        const saved = JSON.parse(localStorage.getItem(STATS_KEY));
        return Object.assign(emptyStats(), saved || {});
    } catch (e) {
        return emptyStats();
    }
}

let stats = loadStats();

function saveStats() {
    try {
        localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch (e) { /* storage full or blocked: keep going */ }
}

function resetAllStats() {
    stats = emptyStats();
    saveStats();
    if (document.querySelector('.guide-toc')) markChaptersInToc();
}

function todayKey(date) {
    const d = date || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function markActiveToday() {
    const today = todayKey();
    if (stats.activeDays.indexOf(today) === -1) {
        stats.activeDays.push(today);
        stats.activeDays = stats.activeDays.slice(-400);
    }
}

// Called for every practice or exam answer
function recordAnswer(questionId, correct, source) {
    const entry = stats.answered[questionId] || { right: 0, wrong: 0, lastCorrect: false };
    if (correct) entry.right++; else entry.wrong++;
    entry.lastCorrect = correct;
    stats.answered[questionId] = entry;

    if (source === 'practice') {
        stats.practiceTotal++;
        if (correct) stats.practiceRight++;
    }

    markActiveToday();
    saveStats();
    checkBadges();
}


// ---------- Derived numbers ----------

function studyStreak() {
    const days = new Set(stats.activeDays);
    const day = new Date();
    // a streak still counts if you studied yesterday but not yet today
    if (!days.has(todayKey(day))) day.setDate(day.getDate() - 1);
    let streak = 0;
    while (days.has(todayKey(day))) {
        streak++;
        day.setDate(day.getDate() - 1);
    }
    return streak;
}

function masteredCount() {
    return questionBank.filter(function (q) {
        return stats.answered[q.id] && stats.answered[q.id].lastCorrect;
    }).length;
}

function examPercent(exam) {
    return Math.round((exam.correct / exam.total) * 100);
}

// 0-100: mixes recent mock exam scores with how many questions you have mastered
function readinessScore() {
    const bankSize = questionBank.length || 1;
    const mastery = masteredCount() / bankSize;
    const recent = stats.mockExams.slice(-3);

    if (!recent.length && !Object.keys(stats.answered).length) return 0;
    if (!recent.length) return Math.round(mastery * 70); // need an exam to get past 70

    const examAverage = recent.reduce(function (sum, exam) { return sum + examPercent(exam); }, 0) / recent.length;
    return Math.round(examAverage * 0.6 + mastery * 100 * 0.4);
}

function weakChapters() {
    const byChapter = {};
    Object.keys(stats.answered).forEach(function (id) {
        const chapter = QUESTION_CHAPTERS[id];
        if (!chapter) return;
        const entry = stats.answered[id];
        byChapter[chapter] = byChapter[chapter] || { right: 0, wrong: 0 };
        byChapter[chapter].right += entry.right;
        byChapter[chapter].wrong += entry.wrong;
    });
    return Object.keys(byChapter)
        .map(function (chapter) {
            const c = byChapter[chapter];
            return { chapter: Number(chapter), wrong: c.wrong, total: c.right + c.wrong, rate: c.wrong / (c.right + c.wrong) };
        })
        .filter(function (c) { return c.wrong > 0; })
        .sort(function (a, b) { return b.rate - a.rate || b.wrong - a.wrong; })
        .slice(0, 3);
}


// ---------- Dashboard (Results page + home card) ----------

function refreshProgressViews() {
    const readiness = readinessScore();

    // home page mini meter
    const homeFill = document.getElementById('home-readiness-fill');
    const homeText = document.getElementById('home-readiness-text');
    if (homeFill) homeFill.style.width = readiness + '%';
    if (homeText) {
        homeText.textContent = Object.keys(stats.answered).length
            ? t('home.readiness', { n: readiness })
            : t('home.cardText');
    }

    // readiness ring
    const ring = document.getElementById('readiness-ring');
    if (!ring) return;
    ring.style.setProperty('--value', readiness);
    ring.classList.toggle('ready', readiness >= 80);
    document.getElementById('readiness-value').textContent = readiness + '%';

    let level = 'none';
    if (readiness >= 80) level = 'ready';
    else if (readiness >= 50) level = 'close';
    else if (Object.keys(stats.answered).length) level = 'studying';
    document.getElementById('readiness-title').textContent = t('ready.' + level + '.title');
    document.getElementById('readiness-text').textContent = t('ready.' + level + '.text');

    // stat cards
    // signed in: accuracy comes from the database, so it follows you across devices
    const acc = (loggedIn && serverTotals && serverTotals.answered)
        ? { right: serverTotals.right, total: serverTotals.answered }
        : { right: stats.practiceRight, total: stats.practiceTotal };
    document.getElementById('result-score').textContent = acc.total
        ? Math.round((acc.right / acc.total) * 100) + '%' : '0%';
    const answeredTotal = Object.values(stats.answered).reduce(function (sum, e) { return sum + e.right + e.wrong; }, 0);
    document.getElementById('result-completed').textContent = answeredTotal;
    document.getElementById('result-missed').textContent = getMissedQuestions().length;
    document.getElementById('result-streak').textContent = studyStreak();
    document.getElementById('result-chapters').textContent = stats.chaptersRead.length + ' / ' + TOTAL_CHAPTERS;

    const best = stats.mockExams.reduce(function (top, exam) {
        return !top || exam.correct > top.correct ? exam : top;
    }, null);
    document.getElementById('result-best-exam').textContent = best ? best.correct + '/' + best.total : '–';
    document.getElementById('result-exams-taken').textContent = stats.mockExams.length
        ? t('results.examsTaken', { n: stats.mockExams.length, passed: stats.mockExams.filter(function (e) { return e.passed; }).length })
        : t('results.noExams');

    renderExamChart();
    renderWeakTopics();
    renderBadges();
}

function renderExamChart() {
    const box = document.getElementById('exam-chart');
    const exams = stats.mockExams.slice(-10);
    if (!exams.length) {
        box.innerHTML = '<p class="empty-note">' + escapeHTML(t('results.chartEmpty')) + '</p>';
        return;
    }

    const width = 640, height = 220, pad = 34;
    const barGap = 10;
    const barWidth = Math.min(48, (width - pad * 2 - barGap * (exams.length - 1)) / exams.length);
    const y = function (pct) { return height - pad - (pct / 100) * (height - pad * 2); };

    let svg = '<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="' +
        escapeHTML(t('results.chartTitle')) + '" class="exam-chart-svg">';
    [0, 50, 100].forEach(function (pct) {
        svg += '<line x1="' + pad + '" x2="' + (width - pad) + '" y1="' + y(pct) + '" y2="' + y(pct) + '" class="chart-grid"/>' +
            '<text x="' + (pad - 6) + '" y="' + (y(pct) + 4) + '" class="chart-axis" text-anchor="end">' + pct + '%</text>';
    });
    exams.forEach(function (exam, i) {
        const pct = examPercent(exam);
        const x = pad + 8 + i * (barWidth + barGap);
        svg += '<rect x="' + x + '" y="' + y(pct) + '" width="' + barWidth + '" height="' + (y(0) - y(pct)) +
            '" rx="5" class="' + (exam.passed ? 'chart-bar pass' : 'chart-bar fail') + '"><title>' +
            escapeHTML(exam.correct + '/' + exam.total + ' · ' + new Date(exam.date).toLocaleDateString(currentLocale())) +
            '</title></rect>' +
            '<text x="' + (x + barWidth / 2) + '" y="' + (y(pct) - 6) + '" class="chart-value" text-anchor="middle">' + pct + '%</text>';
    });
    svg += '<line x1="' + pad + '" x2="' + (width - pad) + '" y1="' + y(80) + '" y2="' + y(80) + '" class="chart-pass-line"/>';
    svg += '</svg>';
    box.innerHTML = svg;
}

function renderWeakTopics() {
    const box = document.getElementById('weak-topics');
    const weak = weakChapters();
    if (!weak.length) {
        box.innerHTML = '<p class="empty-note">' + escapeHTML(t('results.weakEmpty')) + '</p>';
        return;
    }
    box.innerHTML = '';
    weak.forEach(function (item) {
        const row = document.createElement('div');
        row.className = 'weak-row';
        const label = document.createElement('div');
        label.innerHTML = '<strong>' + escapeHTML(chapterLabel(item.chapter)) + '</strong><span>' +
            escapeHTML(t('results.weakMissed', { wrong: item.wrong, total: item.total })) + '</span>';
        const bar = document.createElement('div');
        bar.className = 'progress-track danger';
        bar.innerHTML = '<span style="width:' + Math.round(item.rate * 100) + '%"></span>';
        label.appendChild(bar);
        row.appendChild(label);
        row.appendChild(makeReadMoreButton(item.chapter));
        box.appendChild(row);
    });
}


// ---------- Badges ----------

const BADGES = [
    { id: 'first-steps', icon: '👣', test: function () { return Object.keys(stats.answered).length >= 1; } },
    { id: 'exam-ready', icon: '🎓', test: function () { return stats.mockExams.some(function (e) { return e.passed; }); } },
    { id: 'hat-trick', icon: '🎩', test: function () {
        const last = stats.mockExams.slice(-3);
        return last.length === 3 && last.every(function (e) { return e.passed; });
    } },
    { id: 'perfect', icon: '💯', test: function () { return stats.mockExams.some(function (e) { return e.correct === e.total; }); } },
    { id: 'sharp-eye', icon: '👀', test: function () { return stats.signQuizzes.some(function (s) { return s.correct === s.total; }); } },
    { id: 'bookworm', icon: '📚', test: function () { return stats.chaptersRead.length >= TOTAL_CHAPTERS; } },
    { id: 'on-a-roll', icon: '🔥', test: function () { return studyStreak() >= 3; } },
    { id: 'master', icon: '🏆', test: function () { return questionBank.length > 0 && masteredCount() === questionBank.length; } }
];

function checkBadges() {
    BADGES.forEach(function (badge) {
        if (!stats.badges[badge.id] && badge.test()) {
            stats.badges[badge.id] = new Date().toISOString();
            saveStats();
            showToast(badge.icon + ' ' + t('badge.earned', { name: t('badge.' + badge.id + '.name') }));
        }
    });
}

function renderBadges() {
    const grid = document.getElementById('badge-grid');
    const earned = BADGES.filter(function (b) { return stats.badges[b.id]; }).length;
    document.getElementById('badge-count').textContent = t('results.badgeCount', { n: earned, total: BADGES.length });

    grid.innerHTML = '';
    BADGES.forEach(function (badge) {
        const has = Boolean(stats.badges[badge.id]);
        const card = document.createElement('div');
        card.className = 'badge-card' + (has ? ' earned' : '');
        card.innerHTML = '<div class="badge-icon" aria-hidden="true">' + badge.icon + '</div>' +
            '<strong>' + escapeHTML(t('badge.' + badge.id + '.name')) + '</strong>' +
            '<span>' + escapeHTML(t('badge.' + badge.id + '.desc')) + '</span>' +
            '<small>' + escapeHTML(has ? t('badge.unlocked') : t('badge.locked')) + '</small>';
        grid.appendChild(card);
    });
}

function showToast(message) {
    const stack = document.getElementById('toast-stack');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    stack.appendChild(toast);
    setTimeout(function () { toast.classList.add('leaving'); }, 3800);
    setTimeout(function () { toast.remove(); }, 4300);
}


// ---------- Confetti ----------

function launchConfetti() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = document.getElementById('confetti-canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    canvas.classList.add('active');

    const colors = ['#FFC72C', '#00704A', '#1FA371', '#C8102E', '#ffffff', '#3b82f6'];
    const pieces = Array.from({ length: 160 }, function () {
        return {
            x: Math.random() * canvas.width,
            y: -20 - Math.random() * canvas.height * 0.5,
            w: 6 + Math.random() * 6,
            h: 8 + Math.random() * 8,
            vy: 2 + Math.random() * 4,
            vx: -2 + Math.random() * 4,
            spin: Math.random() * Math.PI,
            vs: -0.2 + Math.random() * 0.4,
            color: colors[Math.floor(Math.random() * colors.length)]
        };
    });

    const start = performance.now();
    function frame(now) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        pieces.forEach(function (p) {
            p.x += p.vx; p.y += p.vy; p.spin += p.vs;
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.spin);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            ctx.restore();
        });
        if (now - start < 3200) {
            requestAnimationFrame(frame);
        } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            canvas.classList.remove('active');
        }
    }
    requestAnimationFrame(frame);
}


// ---------- Mock exam ----------

const exam = {
    questions: [],
    answers: {},
    index: 0,
    startedAt: 0,
    timer: null,
    running: false
};

function shuffled(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m + ':' + String(s).padStart(2, '0');
}

function showExamPanel(which) {
    ['exam-intro', 'exam-running', 'exam-results'].forEach(function (id) {
        document.getElementById(id).hidden = id !== which;
    });
}

function showExamIntro() {
    if (exam.running) {
        showExamPanel('exam-running');
        startExamTimer();
        return;
    }
    if (document.getElementById('exam-results').hidden === false && exam.questions.length) return;
    showExamPanel('exam-intro');
    const best = stats.mockExams.reduce(function (top, e) { return !top || e.correct > top.correct ? e : top; }, null);
    document.getElementById('exam-best').textContent = best
        ? t('exam.bestSoFar', { correct: best.correct, total: best.total })
        : '';
}

function startExam() {
    if (!questionBank.length) return;
    exam.questions = shuffled(questionBank).slice(0, Math.min(EXAM_LENGTH, questionBank.length));
    exam.answers = {};
    exam.index = 0;
    exam.startedAt = Date.now();
    exam.running = true;
    showExamPanel('exam-running');
    renderExamQuestion();
    startExamTimer();
}

function startExamTimer() {
    stopExamTimer();
    const tick = function () {
        const seconds = Math.floor((Date.now() - exam.startedAt) / 1000);
        document.getElementById('exam-timer').textContent = '⏱ ' + formatTime(seconds);
    };
    tick();
    exam.timer = setInterval(tick, 1000);
}

function stopExamTimer() {
    if (exam.timer) clearInterval(exam.timer);
    exam.timer = null;
}

function renderExamQuestion() {
    const original = exam.questions[exam.index];
    const question = tq(original);
    const total = exam.questions.length;

    document.getElementById('exam-progress-label').textContent = t('exam.progress', { n: exam.index + 1, total: total });
    document.getElementById('exam-progress-fill').style.width = ((exam.index) / total * 100) + '%';
    document.getElementById('exam-message').textContent = '';
    document.getElementById('exam-next').textContent = t(exam.index === total - 1 ? 'exam.finish' : 'exam.next');

    let html = '<div class="quiz-question"><h3>' + escapeHTML(question.question) + '</h3>';
    question.options.forEach(function (option, i) {
        const checked = exam.answers[original.id] === option.value ? ' checked' : '';
        html += '<label class="answer-option" data-value="' + escapeHTML(option.value) + '">' +
            '<input type="radio" name="exam-answer" value="' + escapeHTML(option.value) + '"' + checked + '>' +
            '<span class="option-key">' + (i + 1) + '</span>' +
            '<span>' + escapeHTML(option.text) + '</span></label>';
    });
    html += '</div>';
    document.getElementById('exam-question-area').innerHTML = html;
}

function examNext() {
    const picked = document.querySelector('input[name="exam-answer"]:checked');
    if (!picked) {
        document.getElementById('exam-message').textContent = t('quiz.selectFirst');
        return;
    }
    exam.answers[exam.questions[exam.index].id] = picked.value;

    if (exam.index < exam.questions.length - 1) {
        exam.index++;
        renderExamQuestion();
    } else {
        finishExam();
    }
}

function quitExam() {
    exam.running = false;
    stopExamTimer();
    showExamPanel('exam-intro');
    showExamIntro();
}

function finishExam() {
    exam.running = false;
    stopExamTimer();

    const seconds = Math.floor((Date.now() - exam.startedAt) / 1000);
    let correct = 0;
    exam.questions.forEach(function (q) {
        const right = exam.answers[q.id] === q.answer;
        if (right) {
            correct++;
            removeMissedQuestion(q.id);
        } else {
            saveMissedQuestion(q, exam.answers[q.id]);
        }
        recordAnswer(q.id, right, 'exam');
        syncAnswer(q.id, exam.answers[q.id], right);
    });

    const total = exam.questions.length;
    // pass mark scales if the question bank is ever smaller than 25
    const passMark = Math.ceil(total * (EXAM_PASS_MARK / EXAM_LENGTH));
    const passed = correct >= passMark;

    stats.mockExams.push({ date: new Date().toISOString(), correct: correct, total: total, seconds: seconds, passed: passed });
    stats.mockExams = stats.mockExams.slice(-50);
    saveStats();
    checkBadges();

    exam.result = { correct: correct, total: total, seconds: seconds, passed: passed, passMark: passMark };
    renderExamResults();
    showExamPanel('exam-results');
    renderMissedQuestions();
    window.scrollTo({ top: document.getElementById('quiz').offsetTop, behavior: 'smooth' });
    if (passed) launchConfetti();
}

function renderExamResults() {
    const r = exam.result;
    if (!r) return;

    document.getElementById('exam-verdict').className = 'exam-verdict ' + (r.passed ? 'pass' : 'fail');
    document.getElementById('exam-verdict').innerHTML =
        '<div class="verdict-icon" aria-hidden="true">' + (r.passed ? '🎉' : '📘') + '</div>' +
        '<div><h2>' + escapeHTML(t(r.passed ? 'exam.passed' : 'exam.failed')) + '</h2>' +
        '<p>' + escapeHTML(t(r.passed ? 'exam.passedText' : 'exam.failedText', { need: r.passMark, total: r.total })) + '</p></div>';

    document.getElementById('exam-stats').innerHTML =
        '<div><strong>' + r.correct + '/' + r.total + '</strong><span>' + escapeHTML(t('exam.statScore')) + '</span></div>' +
        '<div><strong>' + Math.round(r.correct / r.total * 100) + '%</strong><span>' + escapeHTML(t('exam.statPercent')) + '</span></div>' +
        '<div><strong>' + formatTime(r.seconds) + '</strong><span>' + escapeHTML(t('exam.statTime')) + '</span></div>';

    // by chapter
    const byChapter = {};
    exam.questions.forEach(function (q) {
        const chapter = QUESTION_CHAPTERS[q.id] || 0;
        byChapter[chapter] = byChapter[chapter] || { right: 0, total: 0 };
        byChapter[chapter].total++;
        if (exam.answers[q.id] === q.answer) byChapter[chapter].right++;
    });
    let breakdown = '<div class="breakdown-list">';
    Object.keys(byChapter).map(Number).sort(function (a, b) { return a - b; }).forEach(function (chapter) {
        const c = byChapter[chapter];
        const pct = Math.round(c.right / c.total * 100);
        breakdown += '<div class="breakdown-row"><span>' + escapeHTML(chapter ? chapterLabel(chapter) : t('exam.otherTopics')) + '</span>' +
            '<div class="progress-track ' + (pct >= 80 ? '' : 'danger') + '"><span style="width:' + pct + '%"></span></div>' +
            '<strong>' + c.right + '/' + c.total + '</strong></div>';
    });
    breakdown += '</div>';
    document.getElementById('exam-breakdown').innerHTML = breakdown;

    // missed questions review
    const missedBox = document.getElementById('exam-missed');
    const missed = exam.questions.filter(function (q) { return exam.answers[q.id] !== q.answer; });
    missedBox.innerHTML = '';
    if (!missed.length) {
        missedBox.innerHTML = '<p class="empty-note">' + escapeHTML(t('exam.noneMissed')) + '</p>';
        return;
    }
    missed.forEach(function (original) {
        const q = tq(original);
        const yours = q.options.find(function (o) { return o.value === exam.answers[original.id]; });
        const right = q.options.find(function (o) { return o.value === original.answer; });
        const card = document.createElement('article');
        card.className = 'missed-question';
        card.innerHTML = '<h3>' + escapeHTML(q.question) + '</h3>' +
            '<p class="wrong-answer">' + escapeHTML(t('prac.yourAnswer', { answer: yours ? yours.text : t('prac.notAvailable') })) + '</p>' +
            '<p class="right-answer">' + escapeHTML(t('prac.correctAnswer', { answer: right ? right.text : '' })) + '</p>' +
            '<p>' + escapeHTML(q.explanation) + '</p>';
        const chapter = QUESTION_CHAPTERS[original.id];
        if (chapter) card.appendChild(makeReadMoreButton(chapter));
        missedBox.appendChild(card);
    });
}


// ---------- Road sign quiz ----------

const signQuiz = { rounds: [], index: 0, correct: 0, answered: false };

function showSignPanel(which) {
    ['sign-intro', 'sign-running', 'sign-results'].forEach(function (id) {
        document.getElementById(id).hidden = id !== which;
    });
}

function showSignIntro() {
    if (!document.getElementById('sign-running').hidden && signQuiz.rounds.length) return;
    if (!document.getElementById('sign-results').hidden) return;
    showSignPanel('sign-intro');
}

function startSignQuiz() {
    signQuiz.rounds = shuffled(ROAD_SIGNS).slice(0, SIGN_QUIZ_LENGTH).map(function (sign) {
        const wrong = shuffled(ROAD_SIGNS.filter(function (s) { return s.id !== sign.id; })).slice(0, 3);
        return { sign: sign, choices: shuffled([sign].concat(wrong)) };
    });
    signQuiz.index = 0;
    signQuiz.correct = 0;
    showSignPanel('sign-running');
    renderSignRound();
}

function renderSignRound() {
    const round = signQuiz.rounds[signQuiz.index];
    const total = signQuiz.rounds.length;
    signQuiz.answered = false;

    document.getElementById('sign-progress-label').textContent = t('signs.progress', { n: signQuiz.index + 1, total: total });
    document.getElementById('sign-score').textContent = t('signs.score', { n: signQuiz.correct });
    document.getElementById('sign-progress-fill').style.width = (signQuiz.index / total * 100) + '%';
    const image = document.getElementById('sign-image');
    image.src = round.sign.image;
    image.alt = t('signs.imageAlt');
    document.getElementById('sign-feedback').textContent = '';
    document.getElementById('sign-feedback').className = '';
    document.getElementById('sign-next').hidden = true;

    const box = document.getElementById('sign-options');
    box.innerHTML = '';
    round.choices.forEach(function (choice, i) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'sign-option';
        button.dataset.signId = choice.id;
        button.innerHTML = '<span class="option-key">' + (i + 1) + '</span><span>' + escapeHTML(tSign(choice)) + '</span>';
        button.addEventListener('click', function () { answerSign(choice.id); });
        box.appendChild(button);
    });
}

function answerSign(choiceId) {
    if (signQuiz.answered) return;
    signQuiz.answered = true;
    const round = signQuiz.rounds[signQuiz.index];
    const right = choiceId === round.sign.id;
    if (right) signQuiz.correct++;

    document.querySelectorAll('.sign-option').forEach(function (button) {
        button.disabled = true;
        if (button.dataset.signId === round.sign.id) button.classList.add('correct');
        else if (button.dataset.signId === choiceId) button.classList.add('incorrect');
    });

    const feedback = document.getElementById('sign-feedback');
    feedback.textContent = right ? t('signs.right') : t('signs.wrong', { answer: tSign(round.sign) });
    feedback.className = right ? 'correct-message' : 'incorrect-message';
    document.getElementById('sign-score').textContent = t('signs.score', { n: signQuiz.correct });

    const next = document.getElementById('sign-next');
    next.textContent = t(signQuiz.index === signQuiz.rounds.length - 1 ? 'signs.finish' : 'signs.next');
    next.hidden = false;
    next.focus();
    markActiveToday();
    saveStats();
}

function nextSign() {
    if (signQuiz.index < signQuiz.rounds.length - 1) {
        signQuiz.index++;
        renderSignRound();
        return;
    }
    const total = signQuiz.rounds.length;
    stats.signQuizzes.push({ date: new Date().toISOString(), correct: signQuiz.correct, total: total });
    stats.signQuizzes = stats.signQuizzes.slice(-50);
    saveStats();
    checkBadges();
    renderSignResults();
    showSignPanel('sign-results');
    if (signQuiz.correct === total) launchConfetti();
}

function renderSignResults() {
    const total = signQuiz.rounds.length;
    if (!total) return;
    const perfect = signQuiz.correct === total;
    const verdict = document.getElementById('sign-verdict');
    verdict.className = 'exam-verdict ' + (signQuiz.correct >= total * 0.8 ? 'pass' : 'fail');
    verdict.innerHTML = '<div class="verdict-icon" aria-hidden="true">' + (perfect ? '🏅' : '🛑') + '</div>' +
        '<div><h2>' + escapeHTML(t('signs.result', { n: signQuiz.correct, total: total })) + '</h2>' +
        '<p>' + escapeHTML(t(perfect ? 'signs.perfect' : 'signs.keepGoing')) + '</p></div>';
}


// ---------- Guide reading progress ----------
// A chapter counts as read once you have spent a little time in it and scrolled to its end.

const MIN_READ_SECONDS = 15;
let readingTimer = null;

function guideChapters() {
    return Array.from(document.querySelectorAll('.guide-body h2.guide-chapter'));
}

function chapterNumberOf(heading) {
    const match = heading.id.match(/^chapter-(\d+)-/);
    return match ? Number(match[1]) : null;
}

function markChaptersInToc() {
    document.querySelectorAll('.guide-toc a[data-guide-link]').forEach(function (link) {
        const match = link.dataset.guideLink.match(/^chapter-(\d+)-/);
        const read = match && stats.chaptersRead.indexOf(Number(match[1])) !== -1;
        link.parentElement.classList.toggle('read', Boolean(read));
    });
    updateReadingProgress();
}

function updateReadingProgress() {
    const count = stats.chaptersRead.length;
    const label = document.getElementById('reading-progress-label');
    if (label) label.textContent = t('res.progress', { n: count, total: TOTAL_CHAPTERS });
    const fill = document.getElementById('reading-progress-fill');
    if (fill) fill.style.width = (count / TOTAL_CHAPTERS * 100) + '%';
}

function currentGuideChapter() {
    const headings = guideChapters();
    let current = null;
    headings.forEach(function (heading) {
        if (heading.getBoundingClientRect().top < 160) current = heading;
    });
    return current;
}

// true when the end of the chapter (next chapter heading or end of guide) is on screen
function chapterEndVisible(heading) {
    const headings = guideChapters();
    const next = headings[headings.indexOf(heading) + 1];
    const end = next ? next.getBoundingClientRect().top : document.querySelector('.guide-body').getBoundingClientRect().bottom;
    return end <= window.innerHeight;
}

function trackReading() {
    const onResources = document.getElementById('resources').classList.contains('active');
    if (!onResources || document.hidden) return;
    const heading = currentGuideChapter();
    if (!heading) return;
    const chapter = chapterNumberOf(heading);
    if (!chapter || stats.chaptersRead.indexOf(chapter) !== -1) return;

    stats.chapterSeconds[chapter] = (stats.chapterSeconds[chapter] || 0) + 1;
    if (stats.chapterSeconds[chapter] >= MIN_READ_SECONDS && chapterEndVisible(heading)) {
        stats.chaptersRead.push(chapter);
        markActiveToday();
        saveStats();
        markChaptersInToc();
        showToast('✅ ' + t('res.chapterDone', { chapter: chapterLabel(chapter) }));
        checkBadges();
    } else if (stats.chapterSeconds[chapter] % 5 === 0) {
        saveStats();
    }
}

function onGuideLoaded() {
    markChaptersInToc();
    if (!readingTimer) readingTimer = setInterval(trackReading, 1000);
}


// ---------- Keyboard shortcuts ----------
// 1-4 pick an answer, Enter submits / goes next, S skips (practice only)

function handleShortcut(event) {
    if (!document.getElementById('quiz').classList.contains('active')) return;
    const tag = (event.target.tagName || '').toLowerCase();
    if (tag === 'input' && event.target.type !== 'radio') return;
    if (tag === 'select' || tag === 'textarea' || event.ctrlKey || event.metaKey || event.altKey) return;

    const key = event.key;
    const number = Number(key);

    if (activeQuizMode === 'practice') {
        if (number >= 1 && number <= 4 && !quizFinished) {
            const input = document.querySelectorAll('input[name="quiz-answer"]')[number - 1];
            if (input) { input.checked = true; input.focus(); event.preventDefault(); }
        } else if (key === 'Enter') {
            if (event.target.tagName === 'BUTTON') return; // let the focused button do its job
            event.preventDefault();
            if (quizFinished) nextQuestion(); else checkAnswer();
        } else if ((key === 's' || key === 'S') && !quizFinished) {
            event.preventDefault();
            skipQuestion();
        }
    }

    if (activeQuizMode === 'exam' && exam.running) {
        if (number >= 1 && number <= 4) {
            const input = document.querySelectorAll('input[name="exam-answer"]')[number - 1];
            if (input) { input.checked = true; input.focus(); event.preventDefault(); }
        } else if (key === 'Enter' && event.target.tagName !== 'BUTTON') {
            event.preventDefault();
            examNext();
        }
    }

    if (activeQuizMode === 'signs' && !document.getElementById('sign-running').hidden) {
        if (number >= 1 && number <= 4 && !signQuiz.answered) {
            const button = document.querySelectorAll('.sign-option')[number - 1];
            if (button) { button.click(); event.preventDefault(); }
        } else if (key === 'Enter' && signQuiz.answered && event.target.tagName !== 'BUTTON') {
            event.preventDefault();
            nextSign();
        }
    }
}


// ---------- Set-up ----------

function setUpFeatures() {
    document.getElementById('start-exam').addEventListener('click', startExam);
    document.getElementById('exam-next').addEventListener('click', examNext);
    document.getElementById('exam-quit').addEventListener('click', quitExam);
    document.getElementById('exam-retake').addEventListener('click', startExam);
    document.getElementById('start-signs').addEventListener('click', startSignQuiz);
    document.getElementById('sign-next').addEventListener('click', nextSign);
    document.getElementById('sign-retake').addEventListener('click', startSignQuiz);
    document.addEventListener('keydown', handleShortcut);

    onLanguageChange(function () {
        refreshProgressViews();
        updateReadingProgress();
        if (exam.running) renderExamQuestion();
        if (exam.result && !document.getElementById('exam-results').hidden) renderExamResults();
        if (signQuiz.rounds.length && !document.getElementById('sign-running').hidden) {
            const answered = signQuiz.answered;
            if (!answered) renderSignRound();
        }
        if (!document.getElementById('sign-results').hidden) renderSignResults();
        showExamIntro();
    });

    checkBadges();
    refreshProgressViews();
}
