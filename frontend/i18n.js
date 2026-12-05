// Simple translation system for RoadReady.
//
// - Static page text: elements with data-i18n="key" (also data-i18n-placeholder and
//   data-i18n-aria-label). The English text written in index.html is the default.
// - Text built in JavaScript: t('key', { name: 'value' }) using EN_STRINGS below.
// - Other languages live in i18n/<lang>.json with four sections:
//   ui (page text), questions (quiz), flashcards, signs and chapters.
// The Driver Guide on the Resources page stays in English.

const SUPPORTED_LANGUAGES = {
    en: { name: 'English', locale: 'en-US', dir: 'ltr' },
    es: { name: 'Español', locale: 'es', dir: 'ltr' },
    zh: { name: '中文', locale: 'zh-CN', dir: 'ltr' },
    fr: { name: 'Français', locale: 'fr', dir: 'ltr' },
    ar: { name: 'العربية', locale: 'ar', dir: 'rtl' }
};

const EN_STRINGS = {
    'meta.title': 'RoadReady | Missouri Driving Practice',
    'chapter.label': 'Chapter {n}: {title}',
    'theme.dark': 'Switch to dark mode',
    'theme.light': 'Switch to light mode',
    'nav.signout': 'Sign Out',

    'account.welcomeName': 'Welcome, {name}!',
    'account.welcomeBack': 'Welcome back!',
    'account.homeHiName': 'Hi {name}! Good to see you again. Your progress is saved in this browser.',
    'account.homeHi': 'Hi! Good to see you again. Your progress is saved in this browser.',

    'login.titleSignin': 'Welcome back',
    'login.titleSignup': 'Create your account',
    'login.descSignin': 'Sign in to your RoadReady account.',
    'login.descSignup': 'Create an account so RoadReady can greet you by name.',
    'login.submitSignin': 'Sign In',
    'login.submitSignup': 'Create Account',
    'login.created': 'Account created!',
    'login.signedIn': 'Signed in!',
    'login.errInvalid': 'Invalid email or password.',
    'login.errExists': 'An account with this email already exists.',
    'login.errFields': 'Enter your name, email, and a password of 8–72 characters.',
    'login.errRequired': 'Email and password are required.',
    'login.errCreate': 'Could not create account. Please try again.',
    'login.errSignin': 'Could not sign in. Please try again.',

    'prac.cardCount': 'Card {n} of {total}',
    'prac.cardAriaFront': '{name} flashcard. Click to see the definition.',
    'prac.cardAriaBack': '{name} flashcard. Click to see the topic.',
    'prac.missedCount': '{n} questions',
    'prac.noMissed': 'You do not have any missed questions yet. Keep practicing!',
    'prac.yourAnswer': 'Your answer: {answer}',
    'prac.correctAnswer': 'Correct answer: {answer}',
    'prac.notAvailable': 'No answer',
    'prac.tryQuestion': 'Try This Question',

    'quiz.readMore': '📖 Read more: {chapter}',
    'quiz.allChapters': 'All chapters ({n} questions)',
    'quiz.chapterOption': '{chapter} ({n})',
    'quiz.loadError': 'Quiz questions could not be loaded right now. Please refresh the page and try again.',
    'quiz.score': 'Score: {correct} / {total}',
    'quiz.selectFirst': 'Please select an answer first.',
    'quiz.correct': 'Correct!',
    'quiz.incorrect': 'Incorrect. The correct answer is "{answer}".',
    'quiz.skipped': 'Question skipped. It did not count against your score.',

    'reset.confirm': 'Click again to confirm',
    'reset.warn': 'This clears your practice score and missed questions in this browser.',
    'reset.warnAll': 'This clears ALL your progress in this browser: scores, exams, badges, and chapters read.',
    'reset.done': 'Progress reset. Fresh start!',

    'res.loadError': 'The Driver Guide could not be loaded.',
    'res.progress': '{n} of {total} chapters read',
    'res.chapterDone': 'Finished {chapter}',

    'game.scoreSaved': 'Score saved to your account!',
    'game.scoreError': 'Could not save your score.',

    'home.readiness': 'You are {n}% ready for the Missouri written test.',

    'ready.none.title': "Let's get started",
    'ready.none.text': 'Answer some questions or take a mock exam to see how ready you are.',
    'ready.studying.title': 'Keep studying',
    'ready.studying.text': 'You are building a good base. Read the guide chapters you miss most, then take a mock exam.',
    'ready.close.title': 'Getting close',
    'ready.close.text': 'You are almost there. Pass a few mock exams in a row to be sure.',
    'ready.ready.title': 'Ready to test!',
    'ready.ready.text': 'Your recent scores look strong. Keep it fresh and good luck on the real test!',

    'results.examsTaken': '{n} taken, {passed} passed',
    'results.noExams': 'No exams taken yet.',
    'results.chartEmpty': 'Take a mock exam to see your scores here.',
    'results.weakEmpty': 'No weak spots yet. Questions you miss will show up here by chapter.',
    'results.weakMissed': 'Missed {wrong} of {total} answers',
    'results.badgeCount': '{n} of {total}',

    'badge.earned': 'Badge earned: {name}',
    'badge.unlocked': 'Unlocked',
    'badge.locked': 'Locked',
    'badge.first-steps.name': 'First Steps',
    'badge.first-steps.desc': 'Answer your first question',
    'badge.exam-ready.name': 'Exam Ready',
    'badge.exam-ready.desc': 'Pass a mock exam',
    'badge.hat-trick.name': 'Hat Trick',
    'badge.hat-trick.desc': 'Pass 3 mock exams in a row',
    'badge.perfect.name': 'Perfect Score',
    'badge.perfect.desc': 'Get 25 out of 25 on a mock exam',
    'badge.sharp-eye.name': 'Sharp Eye',
    'badge.sharp-eye.desc': 'Get every sign right in a sign quiz',
    'badge.bookworm.name': 'Bookworm',
    'badge.bookworm.desc': 'Read all 16 chapters of the guide',
    'badge.on-a-roll.name': 'On a Roll',
    'badge.on-a-roll.desc': 'Study 3 days in a row',
    'badge.master.name': 'Question Master',
    'badge.master.desc': 'Answer every question correctly at least once',

    'exam.bestSoFar': 'Your best so far: {correct}/{total}',
    'exam.progress': 'Question {n} of {total}',
    'exam.finish': 'Finish Exam',
    'exam.passed': 'You passed!',
    'exam.failed': 'Not quite yet',
    'exam.passedText': 'You needed {need} of {total}. Nice driving!',
    'exam.failedText': 'You need {need} of {total} to pass. Review the chapters below and try again.',
    'exam.statScore': 'Correct',
    'exam.statPercent': 'Score',
    'exam.statTime': 'Time',
    'exam.otherTopics': 'Other topics',
    'exam.noneMissed': 'You did not miss any questions. Amazing!',

    'signs.progress': 'Sign {n} of {total}',
    'signs.score': '{n} correct',
    'signs.imageAlt': 'A road sign or signal. What does it mean?',
    'signs.right': 'Correct!',
    'signs.wrong': 'Not quite. It means: {answer}',
    'signs.finish': 'See Results',
    'signs.result': 'You got {n} of {total} signs',
    'signs.perfect': 'Perfect! You know your signs.',
    'signs.keepGoing': 'Chapter 7 of the guide covers signs and signals. Give it another try!'
};

let currentLanguage = 'en';
let languagePack = null;
const languagePackCache = {};
const STATIC_EN = {};
const languageCallbacks = [];

function onLanguageChange(callback) {
    languageCallbacks.push(callback);
}

function currentLocale() {
    return (SUPPORTED_LANGUAGES[currentLanguage] || SUPPORTED_LANGUAGES.en).locale;
}

function t(key, vars) {
    let text = languagePack && languagePack.ui ? languagePack.ui[key] : undefined;
    if (text === undefined) text = EN_STRINGS[key];
    if (text === undefined) text = STATIC_EN[key];
    if (text === undefined) return key;
    if (vars) {
        Object.keys(vars).forEach(function (name) {
            text = text.split('{' + name + '}').join(String(vars[name]));
        });
    }
    return text;
}

// Translated quiz question (falls back to the English from the database)
function tq(question) {
    const tr = languagePack && languagePack.questions && languagePack.questions[question.id];
    if (!tr) {
        return { question: question.question, options: question.options, explanation: question.explanation };
    }
    return {
        question: tr.question || question.question,
        options: question.options.map(function (option) {
            return { value: option.value, text: (tr.options && tr.options[option.value]) || option.text };
        }),
        explanation: tr.explanation || question.explanation
    };
}

function tCard(index, card) {
    const tr = languagePack && languagePack.flashcards && languagePack.flashcards[index];
    return { name: (tr && tr.name) || card.name, meaning: (tr && tr.meaning) || card.meaning };
}

function tSign(sign) {
    return (languagePack && languagePack.signs && languagePack.signs[sign.id]) || sign.meaning;
}

function tChapter(chapter) {
    return (languagePack && languagePack.chapters && languagePack.chapters[chapter]) || CHAPTER_TITLES[chapter] || '';
}

function chapterLabel(chapter) {
    return t('chapter.label', { n: chapter, title: tChapter(chapter) });
}

function cleanText(html) {
    return html.replace(/\s+/g, ' ').trim();
}

function captureStaticEnglish() {
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
        if (!(el.dataset.i18n in STATIC_EN)) STATIC_EN[el.dataset.i18n] = cleanText(el.innerHTML);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
        STATIC_EN[el.dataset.i18nPlaceholder] = el.getAttribute('placeholder');
    });
    document.querySelectorAll('[data-i18n-aria-label]').forEach(function (el) {
        STATIC_EN[el.dataset.i18nAriaLabel] = el.getAttribute('aria-label');
    });
}

function staticText(key) {
    const translated = languagePack && languagePack.ui ? languagePack.ui[key] : undefined;
    return translated !== undefined ? translated : STATIC_EN[key];
}

function applyStaticTranslations() {
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
        if (el.classList.contains('confirming')) return;
        const text = staticText(el.dataset.i18n);
        if (text !== undefined) el.innerHTML = text;
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
        const text = staticText(el.dataset.i18nPlaceholder);
        if (text !== undefined) el.setAttribute('placeholder', text);
    });
    document.querySelectorAll('[data-i18n-aria-label]').forEach(function (el) {
        const text = staticText(el.dataset.i18nAriaLabel);
        if (text !== undefined) el.setAttribute('aria-label', text);
    });
}

async function loadLanguagePack(lang) {
    if (lang === 'en') return null;
    if (languagePackCache[lang]) return languagePackCache[lang];
    const res = await fetch('i18n/' + lang + '.json');
    if (!res.ok) throw new Error('Could not load language ' + lang);
    languagePackCache[lang] = await res.json();
    return languagePackCache[lang];
}

async function setLanguage(lang, notify) {
    if (!SUPPORTED_LANGUAGES[lang]) lang = 'en';
    try {
        languagePack = await loadLanguagePack(lang);
    } catch (err) {
        console.error(err);
        lang = 'en';
        languagePack = null;
    }
    currentLanguage = lang;

    const info = SUPPORTED_LANGUAGES[lang];
    document.documentElement.lang = info.locale;
    document.documentElement.dir = info.dir;
    document.title = t('meta.title');
    applyStaticTranslations();

    const note = document.getElementById('guide-language-note');
    if (note) note.hidden = lang === 'en';

    const select = document.getElementById('language-select');
    if (select) select.value = lang;

    try { localStorage.setItem('roadReadyLanguage', lang); } catch (e) { /* ignore */ }

    if (notify !== false) {
        languageCallbacks.forEach(function (callback) {
            try { callback(lang); } catch (err) { console.error(err); }
        });
    }
}

function preferredLanguage() {
    try {
        const saved = localStorage.getItem('roadReadyLanguage');
        if (saved && SUPPORTED_LANGUAGES[saved]) return saved;
    } catch (e) { /* ignore */ }
    const browser = (navigator.language || 'en').slice(0, 2).toLowerCase();
    return SUPPORTED_LANGUAGES[browser] ? browser : 'en';
}

async function initLanguage() {
    captureStaticEnglish();
    const select = document.getElementById('language-select');
    select.addEventListener('change', function () {
        setLanguage(select.value);
    });
    await setLanguage(preferredLanguage(), false);
}
