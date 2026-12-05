// RoadReady main script: accounts, flashcards, practice quiz, page navigation.
// Mock exam, sign quiz, dashboard and badges live in features.js.
// All user-facing text goes through t() from i18n.js so it can be translated.

let loggedIn = false;
let currentAccount = null;
let accountMode = 'signin';
let scorePromptShown = false;
let currentCardIndex = 0;
let cardOrder = [];
let cardIsFlipped = false;
let currentQuestion = null;
let lastQuestionId = null;
let questionToPractice = null;
let totalAnswered = 0;
let totalCorrect = 0;
let quizFinished = false;
let questionBank = [];
let selectedChapter = 'all';

async function api(path, method = 'GET', body) {
    const token = localStorage.getItem('token'); // this is saved at login
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token; // verifies whose logged in

    const res = await fetch('/api' + path, {
        method: method,
        headers: headers,
        body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => ({})); // dont crash if data is empty

    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data; // {user, token}
}

async function initialize_questions() {
    try {
        questionBank = await api('/questions');
    } catch (err) {
        // keep the rest of the site working even if questions fail to load
        console.error('Could not load questions:', err);
        questionBank = [];
    }
}

function escapeHTML(text) {
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

const flashcards = [
    {
        name: "Railroad Crossing Without Gates",
        meaning: "Slow down, look and listen for trains, and yield to any train. Never enter the tracks if a train is approaching.",
        image: "images/railroad.svg",
        alt: "Railroad crossing warning sign."
    },
    {
        name: "Passing on the Shoulder",
        meaning: "Do not pass another vehicle by driving on the shoulder. The shoulder is not a normal travel lane.",
        image: "",
        alt: ""
    },
    {
        name: "Missed an Interstate Exit",
        meaning: "You should continue to the next exit, leave the interstate, and follow the road or signs to get back to your intended route. Never back up or stop on the interstate to reach a missed exit.",
        image: "",
        alt: ""
    },
    {
        name: "Instruction Permit Minimum Age",
        meaning: "The minimum age to apply for a Missouri instruction permit is 15 years old. Check current Missouri requirements before applying.",
        image: "",
        alt: ""
    },
    {
        name: "Instruction Permit Fee",
        meaning: "The instruction permit fee as $3.50. Fees can change, so verify the current amount with the Missouri Department of Revenue.",
        image: "",
        alt: ""
    },
    {
        name: "License Renewal Reminder",
        meaning: "A license renewal reminder is sent to the most current address on your driver record. Keep your address updated with the state.",
        image: "",
        alt: ""
    },
    {
        name: "Motorcycle Instruction Permit Age",
        meaning: "15½ years is the minimum age for a motorcycle instruction permit.",
        image: "",
        alt: ""
    },
    {
        name: "Intermediate License Restrictions",
        meaning: "There are 3: wear your seat belt, ensure passengers follow seat-belt requirements, and follow the restricted-hours rule of 1–5 a.m. Exceptions may apply.",
        image: "",
        alt: ""
    },
    {
        name: "Organ Donor Registration",
        meaning: "Organ donor registration options can include registering through driver licensing and other approved registration methods.",
        image: "",
        alt: ""
    },
    {
        name: "Where to Take the Missouri Driver Exam",
        meaning: "You may take the driver examination at a Missouri State Highway Patrol examination station. Check the official site for locations and testing details.",
        image: "",
        alt: ""
    },
    {
        name: "Vehicle Check Before Driving Test",
        meaning: "Before the driving test, make sure the vehicle has required equipment and is safe to operate. Check items such as lights, signals, tires, brakes, seat belts, and other required equipment.",
        image: "",
        alt: ""
    },
    {
        name: "Failing the Driving Test Three Times",
        meaning: "Follow the examiner's instructions about retesting and any additional requirements after repeated failures.",
        image: "",
        alt: ""
    },
    {
        name: "Two Solid Yellow Lines",
        meaning: "Two solid yellow center lines mean you must not cross them to pass another vehicle. Follow any applicable turning rules and road markings.",
        image: "images/double-yellow.svg",
        alt: "Two solid yellow center lines indicate that passing across the lines is prohibited."
    },
    {
        name: "Missouri Interstate Speed Limits",
        meaning: "A minimum of 40 mph and a maximum of 70 mph. Always follow posted signs and any speed restrictions that apply to your vehicle or road.",
        image: "",
        alt: ""
    },
    {
        name: "Flashing Red Traffic Signal",
        meaning: "A flashing red light means stop completely, just as you would at a stop sign. Check for pedestrians and other traffic, then proceed only when it is safe and lawful.",
        image: "images/flashing-red.svg",
        alt: "A flashing red traffic signal means come to a complete stop before proceeding when safe."
    },
    {
        name: "Yellow Traffic Signal",
        meaning: "A steady yellow light warns that the signal is about to turn red. Stop if you can do so safely; do not speed up to beat the red light.",
        image: "images/yellow-signal.svg",
        alt: "A yellow traffic signal warns that the light is changing to red."
    },
    {
        name: "Speed Restriction Sign",
        meaning: "This sign gives a recommended safe speed for a curve or turn. It warns drivers to slow down for the road conditions; it is not necessarily the same as the posted speed limit.",
        image: "images/speed-limit.svg",
        alt: "A curve or turn advisory speed sign shows a recommended speed for that section of road."
    },
    {
        name: "Approaching a Railroad Crossing",
        meaning: "Slow down as you approach the tracks, look and listen for a train, and be prepared to stop. Never drive onto the tracks unless there is enough space to cross completely.",
        image: "images/railroad.svg",
        alt: "Railroad crossing warning sign."
    },
    {
        name: "Work Zone Signs",
        meaning: "Work-zone signs warn of roadwork or changed driving conditions, such as lane closures, workers, uneven pavement, or slow-moving traffic. Reduce speed and follow posted directions.",
        image: "images/work-zone.svg",
        alt: "Work-zone signs warn drivers of roadwork and changed traffic conditions."
    },
    {
        name: "No Right on Red Sign",
        meaning: "Do not turn right while the traffic signal is red. Wait until the signal turns green and make the turn when it is safe.",
        image: "images/no-right-on-red.svg",
        alt: "A no-right-on-red sign prohibits right turns while the traffic signal is red."
    },
    {
        name: "Emergency Vehicles",
        meaning: "When an emergency vehicle approaches using its warning signals, safely yield and give it room to pass. Follow the rules for pulling over and stopping.",
        image: "",
        alt: ""
    },
    {
        name: "After Stopping for a School Bus",
        meaning: "After stopping for a school bus, watch carefully for children crossing or walking near the roadway. Do not move until it is safe and the applicable school-bus stopping rules allow you to proceed.",
        image: "",
        alt: ""
    },
    {
        name: "Turn Signal Distance",
        meaning: "You need to signal at least 100 feet before turning. Signal early enough to warn other road users before you begin the turn.",
        image: "",
        alt: ""
    },
    {
        name: "Handicapped Parking Space",
        meaning: "A vehicle may use a disability parking space only when the required disability parking authorization is displayed and the space is being used according to the rules. A pickup or drop-off does not automatically permit unauthorized parking.",
        image: "",
        alt: ""
    },
    {
        name: "Parking Downhill on a Two-Way Street",
        meaning: "When parking downhill, turn the front wheels toward the curb or right-hand edge of the road. This helps the vehicle roll toward the curb if the brakes fail.",
        image: "",
        alt: ""
    },
    {
        name: "Green Traffic Signal",
        meaning: "A green light allows you to proceed only when the intersection is clear. Yield to pedestrians and vehicles that already have the right-of-way, and do not enter if traffic is blocking the intersection.",
        image: "",
        alt: ""
    },
    {
        name: "Littering",
        meaning: "Do not throw trash or other objects from your vehicle; littering can create hazards and may result in penalties.",
        image: "",
        alt: ""
    },
    {
        name: "Stopping Distance for a Loaded Tractor-Trailer",
        meaning: "You need up to 400 feet to stop at 55 mph for a loaded tractor-trailer. Large vehicles need much more distance to stop than passenger cars, so do not cut in front of them.",
        image: "",
        alt: ""
    },
    {
        name: "Truck and Bus No-Zone",
        meaning: "A no-zone is a large blind spot around a truck or bus where the driver may not see your vehicle. Avoid lingering beside or directly behind large vehicles, and leave plenty of room when passing.",
        image: "",
        alt: ""
    },
    {
        name: "Seat Belts and Child Restraints",
        meaning: "Follow Missouri's seat-belt requirements, and use the appropriate child safety seat or restraint for children as required by law.",
        image: "",
        alt: ""
    },
    {
        name: "Being Tailgated",
        meaning: "If another driver follows too closely, stay calm, maintain a steady speed, leave extra space ahead, and let the driver pass when it is safe. Avoid sudden braking or confrontations.",
        image: "",
        alt: ""
    },
    {
        name: "Liability Insurance",
        meaning: "Liability insurance helps cover injury or property damage you are legally responsible for after a crash. Missouri vehicle owners generally must maintain the required financial responsibility unless an exception applies.",
        image: "",
        alt: ""
    },
    {
        name: "Proof of Liability Insurance",
        meaning: "Keep acceptable proof of insurance available whenever you operate the vehicle. You may need to show it to law enforcement or provide it after a crash.",
        image: "",
        alt: ""
    },
    {
        name: "Not Paying Crash Damages",
        meaning: "If you do not pay crash damages your driver license, license plates, or both may be suspended for one year when required crash-damage obligations are not met. The exact outcome depends on the applicable legal requirements.",
        image: "",
        alt: ""
    },
    {
        name: "Reporting a Vehicle Crash",
        meaning: "A crash must be reported when an uninsured motorist is involved and property damage exceeds $500, or when someone is injured or killed. Verify the current reporting rules and deadlines with Missouri authorities.",
        image: "",
        alt: ""
    },
    {
        name: "SATOP",
        meaning: "SATOP stands for Substance Abuse Traffic Offender Program. It is a Missouri program related to substance use and traffic offenses.",
        image: "",
        alt: ""
    },
    {
        name: "Ignition Interlock Costs",
        meaning: "The driver must pay the ignition interlock device's installation and monthly inspection costs. An ignition interlock prevents a vehicle from starting if alcohol is detected above the device's set limit.",
        image: "",
        alt: ""
    },
    {
        name: "Adult Driver BAC Limit",
        meaning: "The limit is 0.08% blood alcohol concentration (BAC) or more. Alcohol can impair driving before this level, and separate rules may apply to certain drivers.",
        image: "",
        alt: ""
    },
    {
        name: "Point Accumulation Advisory Letter",
        meaning: "An advisory letter may be sent after accumulating 4 points within 12 months. Driver-license points can lead to additional consequences if more violations occur.",
        image: "",
        alt: ""
    },
    {
        name: "Driver Record Points",
        meaning: "Missouri adds points to a driving record for certain traffic convictions. Accumulating too many points can lead to license suspension or revocation, so drive safely and avoid violations.",
        image: "",
        alt: ""
    },
    {
        name: "FACT",
        meaning: "FACT means Failure to Appear in Court for Traffic violations. Failing to respond to a traffic citation can have consequences for your driving privileges.",
        image: "",
        alt: ""
    },
    {
        name: "Front Door Window Tint",
        meaning: "No more than 65% light blockage. This means at least 35% of light passes through the window. Check current Missouri tint requirements before applying tint.",
        image: "",
        alt: ""
    },
    {
        name: "License Plate Frame",
        meaning: "A license plate frame must not cover required information on the plate, such as identifying letters, numbers, or other required markings. Keep the plate readable.",
        image: "",
        alt: ""
    },
    {
        name: "Vehicle Title Deadline",
        meaning: "You need to title the vehicle within 30 days of purchase.",
        image: "",
        alt: ""
    }
];


// ---------- Flashcards ----------

function resetCardOrder(shuffle) {
    cardOrder = flashcards.map(function (_, index) { return index; });
    if (shuffle) {
        for (let i = cardOrder.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [cardOrder[i], cardOrder[j]] = [cardOrder[j], cardOrder[i]];
        }
    }
    currentCardIndex = 0;
    cardIsFlipped = false;
}

function showFlashcard() {
    if (!cardOrder.length) resetCardOrder(false);
    const cardNumber = cardOrder[currentCardIndex];
    const card = flashcards[cardNumber];
    const cardElement = document.getElementById('flashcard');

    if (!card || !cardElement) {
        return;
    }

    const text = tCard(cardNumber, card);

    document.getElementById('flashcard-front-title').textContent = text.name;
    document.getElementById('flashcard-back-meaning').textContent = text.meaning;
    document.getElementById('flashcard-count').textContent =
        t('prac.cardCount', { n: currentCardIndex + 1, total: flashcards.length });

    const backImage = document.getElementById('flashcard-back-image');
    if (card.image) {
        backImage.src = card.image;
        backImage.alt = card.alt || '';
        backImage.hidden = false;
    } else {
        backImage.removeAttribute('src');
        backImage.alt = '';
        backImage.hidden = true;
    }

    cardElement.classList.toggle('flipped', cardIsFlipped);
    cardElement.setAttribute('aria-label',
        t(cardIsFlipped ? 'prac.cardAriaBack' : 'prac.cardAriaFront', { name: text.name }));
    cardElement.setAttribute('aria-pressed', String(cardIsFlipped));
}

function flipFlashcard() {
    cardIsFlipped = !cardIsFlipped;
    showFlashcard();
}


// ---------- Accounts ----------

function setAccountMode(mode) {
    accountMode = mode;
    const signingUp = mode === 'signup';
    document.getElementById('name-field').hidden = !signingUp;
    document.getElementById('account-name').required = signingUp;
    document.getElementById('account-title').textContent = t(signingUp ? 'login.titleSignup' : 'login.titleSignin');
    document.getElementById('account-description').textContent = t(signingUp ? 'login.descSignup' : 'login.descSignin');
    document.getElementById('account-submit').textContent = t(signingUp ? 'login.submitSignup' : 'login.submitSignin');
    document.getElementById('password').autocomplete = signingUp ? 'new-password' : 'current-password';
    document.getElementById('show-signin').classList.toggle('active', !signingUp);
    document.getElementById('show-signup').classList.toggle('active', signingUp);
    document.getElementById('login-message').textContent = '';
}

function openAccountPage(mode) {
    setAccountMode(mode || 'signin');
    showPage('login');
}

// Header link: "Sign In / Sign Up" when signed out, "Sign Out" when signed in
function handleAccountLink() {
    if (loggedIn) {
        signOut();
    } else {
        openAccountPage();
    }
}

let signedInUser = null;

// Shows "Welcome, name!" instead of putting the name in the nav
function setSignedInUser(user) {
    signedInUser = user;
    currentAccount = user.email;
    loggedIn = true;
    document.getElementById('save-score-prompt').hidden = true;
    renderAccountArea();
    loadProgress();
}

function renderAccountArea() {
    const welcomeText = document.getElementById('welcome-text');
    const homeWelcome = document.getElementById('home-welcome');
    const link = document.getElementById('account-nav-link');

    if (!loggedIn || !signedInUser) {
        welcomeText.hidden = true;
        homeWelcome.hidden = true;
        link.textContent = t('nav.signin');
        return;
    }

    const firstName = signedInUser.name ? signedInUser.name.trim().split(/\s+/)[0] : '';
    welcomeText.textContent = firstName ? t('account.welcomeName', { name: firstName }) : t('account.welcomeBack');
    welcomeText.hidden = false;
    homeWelcome.textContent = firstName ? t('account.homeHiName', { name: firstName }) : t('account.homeHi');
    homeWelcome.hidden = false;
    link.textContent = t('nav.signout');
}

function signOut() {
    localStorage.removeItem('token');
    loggedIn = false;
    currentAccount = null;
    signedInUser = null;
    scorePromptShown = false;
    missedList = [];
    serverTotals = null;
    renderAccountArea();
    renderMissedQuestions();
    if (typeof refreshProgressViews === 'function') refreshProgressViews();
    showPage('home');
}

// Keep people signed in after a page refresh (token is still in localStorage)
async function restoreSession() {
    if (!localStorage.getItem('token')) return;
    try {
        const user = await api('/me');
        setSignedInUser(user);
    } catch (err) {
        localStorage.removeItem('token'); // expired or invalid
    }
}

// Server messages are English; show a translated version when we know it
function translateServerError(message) {
    const known = {
        'Invalid email or password.': 'login.errInvalid',
        'An account with this email already exists.': 'login.errExists',
        'Enter your name, email, and a password of 8–72 characters.': 'login.errFields',
        'Email and password are required.': 'login.errRequired',
        'Could not create account.': 'login.errCreate',
        'Could not sign in.': 'login.errSignin'
    };
    return known[message] ? t(known[message]) : message;
}

function showSavePrompt() {
    if (scorePromptShown || loggedIn) return;
    scorePromptShown = true;
    document.getElementById('save-score-prompt').hidden = false;
}


// ---------- Missed questions (saved in this browser) ----------

// Signed in: missed questions come from the database (/api/progress).
// Guests: they are kept in this browser.
let missedList = [];
let serverTotals = null; // { answered, right } from the database when signed in

function getMissedQuestions() {
    if (loggedIn) return missedList.slice();
    try {
        return JSON.parse(localStorage.getItem('roadReadyMissed')) || [];
    } catch (error) {
        return [];
    }
}

function storeMissedQuestions(list) {
    if (loggedIn) {
        missedList = list;
    } else {
        localStorage.setItem('roadReadyMissed', JSON.stringify(list));
    }
}

// Loads the signed-in user's missed questions and totals from the database
async function loadProgress() {
    try {
        const data = await api('/progress');
        missedList = data.missed || [];
        serverTotals = data.totals || null;
    } catch (err) {
        console.error(err);
    }
    renderMissedQuestions();
    if (typeof refreshProgressViews === 'function') refreshProgressViews();
}

// Saves one answer to the database (signed-in users only)
function syncAnswer(questionId, selected, correct) {
    if (!loggedIn || !localStorage.getItem('token') || !selected) return;
    if (serverTotals) {
        serverTotals.answered++;
        if (correct) serverTotals.right++;
    }
    api('/answer', 'POST', { question_id: questionId, selected: selected }).catch(console.error);
}

function saveMissedQuestion(question, selectedAnswer) {
    const missedQuestions = getMissedQuestions().filter(function (item) {
        return item.id !== question.id;
    });
    missedQuestions.push({ id: question.id, selectedAnswer: selectedAnswer });
    storeMissedQuestions(missedQuestions);
}

function removeMissedQuestion(questionId) {
    const missedQuestions = getMissedQuestions().filter(function (item) {
        return item.id !== questionId;
    });
    storeMissedQuestions(missedQuestions);
}

function renderMissedQuestions() {
    const practiceArea = document.getElementById('missed-questions');
    const countLabel = document.getElementById('missed-count');

    if (!practiceArea) {
        return;
    }

    const missedQuestions = getMissedQuestions();
    countLabel.textContent = t('prac.missedCount', { n: missedQuestions.length });

    if (missedQuestions.length === 0) {
        practiceArea.innerHTML = '<p>' + escapeHTML(t('prac.noMissed')) + '</p>';
        return;
    }

    practiceArea.innerHTML = '';

    missedQuestions.forEach(function (missed) {
        const original = questionBank.find(function (item) {
            return item.id === missed.id;
        });

        if (!original) {
            return;
        }

        const question = tq(original);
        const chosenOption = question.options.find(function (option) {
            return option.value === missed.selectedAnswer;
        });
        const correctOption = question.options.find(function (option) {
            return option.value === original.answer;
        });

        const card = document.createElement('article');
        card.className = 'missed-question';

        const heading = document.createElement('h3');
        heading.textContent = question.question;

        const wrongAnswer = document.createElement('p');
        wrongAnswer.className = 'wrong-answer';
        wrongAnswer.textContent = t('prac.yourAnswer', { answer: chosenOption ? chosenOption.text : t('prac.notAvailable') });

        const rightAnswer = document.createElement('p');
        rightAnswer.className = 'right-answer';
        rightAnswer.textContent = t('prac.correctAnswer', { answer: correctOption ? correctOption.text : '' });

        const explanation = document.createElement('p');
        explanation.textContent = question.explanation;

        const actions = document.createElement('div');
        actions.className = 'missed-actions';

        const practiceButton = document.createElement('button');
        practiceButton.className = 'btn btn-secondary';
        practiceButton.textContent = t('prac.tryQuestion');
        practiceButton.addEventListener('click', function () {
            practiceQuestion(original.id);
        });
        actions.appendChild(practiceButton);

        const chapter = QUESTION_CHAPTERS[original.id];
        if (chapter) {
            actions.appendChild(makeReadMoreButton(chapter));
        }

        card.appendChild(heading);
        card.appendChild(wrongAnswer);
        card.appendChild(rightAnswer);
        card.appendChild(explanation);
        card.appendChild(actions);
        practiceArea.appendChild(card);
    });
}

// "📖 Read more: Chapter 7" button that opens the guide at that chapter
function makeReadMoreButton(chapter) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'text-button read-more';
    button.textContent = t('quiz.readMore', { chapter: chapterLabel(chapter) });
    button.addEventListener('click', function () {
        openGuideChapter(chapter);
    });
    return button;
}


// ---------- Practice quiz ----------

function questionsForSelectedChapter() {
    if (selectedChapter === 'all') return questionBank;
    return questionBank.filter(function (question) {
        return String(QUESTION_CHAPTERS[question.id]) === String(selectedChapter);
    });
}

function renderChapterFilter() {
    const select = document.getElementById('chapter-filter');
    if (!select) return;

    const counts = {};
    questionBank.forEach(function (question) {
        const chapter = QUESTION_CHAPTERS[question.id];
        if (chapter) counts[chapter] = (counts[chapter] || 0) + 1;
    });

    let options = '<option value="all">' + escapeHTML(t('quiz.allChapters', { n: questionBank.length })) + '</option>';
    Object.keys(counts).map(Number).sort(function (a, b) { return a - b; }).forEach(function (chapter) {
        options += '<option value="' + chapter + '">' +
            escapeHTML(t('quiz.chapterOption', { chapter: chapterLabel(chapter), n: counts[chapter] })) + '</option>';
    });

    select.innerHTML = options;
    select.value = String(selectedChapter);
}

function renderRandomQuestion() {
    const pool = questionsForSelectedChapter();
    let availableQuestions = pool;

    if (pool.length > 1 && lastQuestionId) {
        availableQuestions = pool.filter(function (question) {
            return question.id !== lastQuestionId;
        });
    }

    currentQuestion = availableQuestions[Math.floor(Math.random() * availableQuestions.length)];
    questionToPractice = null;
    showQuestion();
}

function practiceQuestion(questionId) {
    questionToPractice = questionId;
    openQuizMode('practice');
}

function showQuestion() {
    const questionArea = document.getElementById('quiz-question-area');
    const feedback = document.getElementById('quiz-feedback');
    const submitButton = document.getElementById('submit-quiz');
    const nextButton = document.getElementById('next-question');
    const skipButton = document.getElementById('skip-question');

    if (!questionArea) {
        return;
    }

    document.getElementById('quiz-read-more').innerHTML = '';

    if (!currentQuestion) {
        questionArea.innerHTML = '<p>' + escapeHTML(t('quiz.loadError')) + '</p>';
        submitButton.hidden = true;
        skipButton.hidden = true;
        return;
    }

    submitButton.hidden = false;
    skipButton.hidden = false;
    updateQuizScore();

    const question = tq(currentQuestion);
    const chapter = QUESTION_CHAPTERS[currentQuestion.id];

    let questionHTML = '<div class="quiz-question">';
    if (chapter) {
        questionHTML += '<p class="question-chapter">' + escapeHTML(chapterLabel(chapter)) + '</p>';
    }
    questionHTML += '<h3>' + escapeHTML(question.question) + '</h3>';

    question.options.forEach(function (option, index) {
        questionHTML += '<label class="answer-option" data-value="' + escapeHTML(option.value) + '">' +
            '<input type="radio" name="quiz-answer" value="' + escapeHTML(option.value) + '">' +
            '<span class="option-key">' + (index + 1) + '</span>' +
            '<span>' + escapeHTML(option.text) + '</span>' +
            '</label>';
    });

    questionHTML += '</div>';
    questionArea.innerHTML = questionHTML;

    feedback.textContent = '';
    feedback.className = '';
    submitButton.disabled = false;
    nextButton.hidden = true;
    quizFinished = false;
}

function updateQuizScore() {
    const label = document.getElementById('quiz-score');
    if (!label) return;
    const percent = totalAnswered === 0 ? '' : ' (' + Math.round((totalCorrect / totalAnswered) * 100) + '%)';
    label.textContent = t('quiz.score', { correct: totalCorrect, total: totalAnswered }) + percent;
}

function checkAnswer() {
    if (!currentQuestion || quizFinished) {
        return;
    }

    const selectedAnswer = document.querySelector('input[name="quiz-answer"]:checked');
    const feedback = document.getElementById('quiz-feedback');

    if (!selectedAnswer) {
        feedback.textContent = t('quiz.selectFirst');
        feedback.className = '';
        return;
    }

    quizFinished = true;
    totalAnswered++;

    const question = tq(currentQuestion);
    const isCorrect = selectedAnswer.value === currentQuestion.answer;

    if (isCorrect) {
        totalCorrect++;
        removeMissedQuestion(currentQuestion.id);
        feedback.textContent = t('quiz.correct') + ' ' + question.explanation;
        feedback.className = 'correct-message';
    } else {
        saveMissedQuestion(currentQuestion, selectedAnswer.value);
        const correctOption = question.options.find(function (option) {
            return option.value === currentQuestion.answer;
        });
        feedback.textContent = t('quiz.incorrect', { answer: correctOption ? correctOption.text : '' }) + ' ' + question.explanation;
        feedback.className = 'incorrect-message';
    }

    const chapter = QUESTION_CHAPTERS[currentQuestion.id];
    if (chapter) {
        document.getElementById('quiz-read-more').appendChild(makeReadMoreButton(chapter));
    }

    document.querySelectorAll('#quiz-question-area .answer-option').forEach(function (label) {
        const answerValue = label.dataset.value;
        if (answerValue === currentQuestion.answer) {
            label.classList.add('correct');
        } else if (answerValue === selectedAnswer.value) {
            label.classList.add('incorrect');
        }
    });

    document.querySelectorAll('input[name="quiz-answer"]').forEach(function (input) {
        input.disabled = true;
    });

    document.getElementById('submit-quiz').disabled = true;
    document.getElementById('next-question').hidden = false;
    document.getElementById('skip-question').hidden = true;
    document.getElementById('next-question').focus();

    lastQuestionId = currentQuestion.id;

    recordAnswer(currentQuestion.id, isCorrect, 'practice');
    syncAnswer(currentQuestion.id, selectedAnswer.value, isCorrect);
    renderMissedQuestions();
    updateQuizScore();
    showSavePrompt();
}

// Skip moves on without counting the question as right or wrong
function skipQuestion() {
    if (!currentQuestion || quizFinished) return;
    lastQuestionId = currentQuestion.id;
    questionToPractice = null;
    renderRandomQuestion();
    const feedback = document.getElementById('quiz-feedback');
    feedback.textContent = t('quiz.skipped');
    feedback.className = '';
}

function nextQuestion() {
    if (questionToPractice) {
        const question = questionBank.find(function (item) {
            return item.id === questionToPractice;
        });
        questionToPractice = null;
        if (question) {
            currentQuestion = question;
            showQuestion();
            return;
        }
    }
    renderRandomQuestion();
}

// Clears the practice score (and, for "reset all", every saved stat)
function resetPracticeScore() {
    totalAnswered = 0;
    totalCorrect = 0;
    scorePromptShown = false;
    localStorage.removeItem('roadReadyMissed');
    missedList = [];
    renderMissedQuestions();
    updateQuizScore();
    if (activeQuizMode === 'practice' && document.getElementById('quiz').classList.contains('active')) {
        renderRandomQuestion();
    }
}

// Reset buttons ask "are you sure?" on the first click, then reset on the second
function setUpResetButtons() {
    document.querySelectorAll('.reset-trigger').forEach(function (button) {
        let confirmTimer = null;

        button.addEventListener('click', function () {
            const status = document.getElementById(button.dataset.resetStatus);
            const resetAll = button.dataset.resetAll === 'true';

            if (!button.classList.contains('confirming')) {
                button.classList.add('confirming');
                button.textContent = t('reset.confirm');
                if (status) status.textContent = t(resetAll ? 'reset.warnAll' : 'reset.warn');
                confirmTimer = setTimeout(function () {
                    button.classList.remove('confirming');
                    button.textContent = t(button.dataset.i18n);
                    if (status) status.textContent = '';
                }, 4000);
                return;
            }

            clearTimeout(confirmTimer);
            button.classList.remove('confirming');
            button.textContent = t(button.dataset.i18n);
            resetPracticeScore();
            if (resetAll) resetAllStats();
            refreshProgressViews();
            if (status) status.textContent = t('reset.done');
        });
    });
}


// ---------- Page navigation ----------

let activeQuizMode = 'practice';

function openQuizMode(mode) {
    activeQuizMode = mode;
    showPage('quiz');
}

function setQuizMode(mode) {
    activeQuizMode = mode;
    document.querySelectorAll('.mode-tab').forEach(function (tab) {
        const isActive = tab.dataset.mode === mode;
        tab.classList.toggle('active', isActive);
        tab.setAttribute('aria-selected', String(isActive));
    });
    document.querySelectorAll('.quiz-mode').forEach(function (panel) {
        panel.hidden = panel.id !== 'mode-' + mode;
    });

    if (mode === 'practice') {
        if (questionToPractice) {
            const question = questionBank.find(function (item) {
                return item.id === questionToPractice;
            });
            questionToPractice = null;
            if (question) {
                currentQuestion = question;
                showQuestion();
                return;
            }
        }
        if (!currentQuestion || quizFinished) renderRandomQuestion();
    }
    if (mode === 'exam') showExamIntro();
    if (mode === 'signs') showSignIntro();
}

function showPage(pageName) {
    const selectedPage = document.getElementById(pageName);

    if (!selectedPage || !selectedPage.classList.contains('page')) {
        return;
    }

    if (pageName !== 'quiz') stopExamTimer();

    document.querySelectorAll('.page').forEach(function (page) {
        page.classList.remove('active');
    });
    selectedPage.classList.add('active');

    document.querySelectorAll('.main-nav a[data-page]').forEach(function (link) {
        const isCurrent = link.dataset.page === pageName;
        link.classList.toggle('active', isCurrent);
        if (isCurrent) {
            link.setAttribute('aria-current', 'page');
        } else {
            link.removeAttribute('aria-current');
        }
    });

    if (pageName === 'resources') loadDriverGuide();
    if (pageName === 'quiz') setQuizMode(activeQuizMode);
    if (pageName === 'game') renderMissedQuestions();

    if (pageName === 'gameplay') {
        // only load the (large) game when someone opens this page
        const frame = document.getElementById('game-frame');
        if (frame && !frame.getAttribute('src')) frame.src = '/game/index.html';
    }

    if (pageName === 'results' || pageName === 'home') refreshProgressViews();

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function continueTo(pageName) {
    if (pageName === 'quiz') activeQuizMode = 'practice';
    showPage(pageName);
}


// ---------- Resources page: Missouri Driver Guide ----------
// The guide is large, so it is only downloaded the first time someone opens Resources.
let guideLoaded = false;
let guideLoading = null;

function loadDriverGuide() {
    if (guideLoaded) return Promise.resolve();
    if (guideLoading) return guideLoading;

    const container = document.getElementById('guide-content');
    guideLoading = fetch('resources/driver-guide.html')
        .then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.text();
        })
        .then(function (html) {
            container.innerHTML = html;
            guideLoaded = true;
            container.querySelectorAll('[data-guide-link]').forEach(function (link) {
                link.addEventListener('click', function (event) {
                    event.preventDefault();
                    const target = document.getElementById(link.dataset.guideLink);
                    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                });
            });
            onGuideLoaded();
        })
        .catch(function () {
            container.innerHTML = '<p>' + escapeHTML(t('res.loadError')) +
                ' <a href="resources/Missouri-Driver-Guide.pdf" target="_blank" rel="noopener">' +
                escapeHTML(t('res.openPdf')) + '</a></p>';
        })
        .finally(function () {
            guideLoading = null;
        });

    return guideLoading;
}

function guideChapterElement(chapter) {
    return document.querySelector('.guide-body h2.guide-chapter[id^="chapter-' + chapter + '-"]');
}

// Opens the Resources page scrolled to a chapter (used by "Read more" links)
function openGuideChapter(chapter) {
    showPage('resources');
    loadDriverGuide().then(function () {
        const target = guideChapterElement(chapter);
        if (target) {
            setTimeout(function () {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 50);
        }
    });
}

function setUpGuideBackToTop() {
    const button = document.getElementById('guide-back-to-top');
    if (!button) return;

    window.addEventListener('scroll', function () {
        const onResources = document.getElementById('resources').classList.contains('active');
        button.hidden = !(onResources && window.scrollY > 900);
    }, { passive: true });

    button.addEventListener('click', function () {
        const toc = document.querySelector('.guide-toc');
        if (toc) toc.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
}


// ---------- Start-up ----------

function setUpTheme() {
    const themeToggle = document.getElementById('theme-toggle');
    let dark = false;
    try { dark = localStorage.getItem('roadReadyTheme') === 'dark'; } catch (e) { /* ignore */ }

    function apply() {
        document.body.classList.toggle('dark', dark);
        themeToggle.textContent = dark ? '☀️' : '🌙';
        themeToggle.setAttribute('aria-label', t(dark ? 'theme.light' : 'theme.dark'));
    }

    themeToggle.addEventListener('click', function () {
        dark = !dark;
        try { localStorage.setItem('roadReadyTheme', dark ? 'dark' : 'light'); } catch (e) { /* ignore */ }
        apply();
    });
    onLanguageChange(apply);
    apply();
}

document.addEventListener('DOMContentLoaded', async function () {
    await Promise.all([initialize_questions(), initLanguage()]);

    setUpTheme();
    resetCardOrder(false);

    document.getElementById('submit-quiz').addEventListener('click', checkAnswer);
    document.getElementById('next-question').addEventListener('click', nextQuestion);
    document.getElementById('skip-question').addEventListener('click', skipQuestion);
    document.getElementById('chapter-filter').addEventListener('change', function (event) {
        selectedChapter = event.target.value;
        lastQuestionId = null;
        renderRandomQuestion();
    });
    document.querySelectorAll('.mode-tab').forEach(function (tab) {
        tab.addEventListener('click', function () {
            setQuizMode(tab.dataset.mode);
        });
    });

    setUpResetButtons();
    setUpGuideBackToTop();
    setUpFeatures();

    document.getElementById('show-signin').addEventListener('click', function () {
        setAccountMode('signin');
    });
    document.getElementById('show-signup').addEventListener('click', function () {
        setAccountMode('signup');
    });
    document.getElementById('flashcard').addEventListener('click', flipFlashcard);
    document.getElementById('previous-card').addEventListener('click', function () {
        currentCardIndex = (currentCardIndex - 1 + flashcards.length) % flashcards.length;
        cardIsFlipped = false;
        showFlashcard();
    });
    document.getElementById('next-card').addEventListener('click', function () {
        currentCardIndex = (currentCardIndex + 1) % flashcards.length;
        cardIsFlipped = false;
        showFlashcard();
    });
    document.getElementById('shuffle-cards').addEventListener('click', function () {
        resetCardOrder(true);
        showFlashcard();
    });
    document.getElementById('skip-save-prompt').addEventListener('click', function () {
        document.getElementById('save-score-prompt').hidden = true;
    });

    const loginForm = document.getElementById('login-form');
    const loginMessage = document.getElementById('login-message');

    loginForm.addEventListener('submit', async function (event) {
        event.preventDefault();
        if (!loginForm.reportValidity()) return;

        const email = document.getElementById('email').value.trim().toLowerCase();
        const password = document.getElementById('password').value;
        const name = document.getElementById('account-name').value.trim();

        let accountAccess;
        try {
            if (accountMode === 'signup') {
                accountAccess = await api('/signup', 'POST', { name, email, password });
            } else {
                accountAccess = await api('/login', 'POST', { email, password });
            }
            localStorage.setItem('token', accountAccess.token);
            loginForm.reset();
        } catch (err) {
            loginMessage.textContent = translateServerError(err.message);
            return;
        }

        setSignedInUser(accountAccess.user);
        loginMessage.textContent = t(accountMode === 'signup' ? 'login.created' : 'login.signedIn');
        showPage('home');
    });

    // Re-draw text that is built in JavaScript when the language changes
    onLanguageChange(function () {
        showFlashcard();
        renderMissedQuestions();
        renderChapterFilter();
        updateQuizScore();
        renderAccountArea();
        setAccountMode(accountMode);
        if (currentQuestion && !quizFinished) showQuestion();
    });

    setAccountMode('signin');
    renderChapterFilter();
    renderMissedQuestions();
    updateQuizScore();
    showFlashcard();
    showPage('home');
    restoreSession();
});


// Receives a finished-drive score from the Unity game (inside the iframe), if the game sends one.
window.addEventListener('message', async function (e) {
    if (e.origin !== window.location.origin) return;           // only our own game
    if (!e.data || e.data.type !== 'roadready:score') return;

    const status = document.getElementById('score-status');
    if (!localStorage.getItem('token')) return;
    try {
        await api('/scores', 'POST', e.data.payload);
        status.textContent = t('game.scoreSaved');
    } catch (err) {
        status.textContent = t('game.scoreError');
    }
});
