let loggedIn = false;
let currentAccount = null;
let accountMode = 'signin';
let scorePromptShown = false;
let currentCardIndex = 0;
let cardIsFlipped = false;
let lastQuizScore = null;
let pageAfterLogin = 'home';
let currentQuestion = null;
let lastQuestionId = null;
let questionToPractice = null;
let totalAnswered = 0;
let totalCorrect = 0;
let quizFinished = false;
let questionBank = [];
let missedList = [];

async function api(path, method='GET', body){
        const token = localStorage.getItem('token'); // this is saved at login
        const headers = { 'Content-Type': 'application/json' };
        if(token) headers.Authorization = 'Bearer ' + token; // verifies whose logged in
        
        const res = await fetch('/api' + path, {
            method: method,
            headers: headers,
            body: body ? JSON.stringify(body) : undefined
        });
        const data = await res.json().catch(() => ({})); // dont crash if data is empty
            
        if(!res.ok) throw new Error(data.error || 'Request failed');
        return data; // {user, token}
        }

async function retrievelogin(){

}

//call question route to retrieve questions from json file
async function initialize_questions(){
    questionBank = await api('/questions');
}

//this function calls the progress route and establishes connection to script js
// assigns values to variables Destiny created 
async function loadProgress() {
    const data = await api('/progress');
    missedList = data.missed;
    totalAnswered = data.totals.answered;
    totalCorrect = data.totals.right;
    renderMissedQuestions();
    updateResults();
}

// establishes when a user is logged in, and makes sure their information doesn't restart for their session
function startSession(user) {
    currentAccount = user.email;
    loggedIn = true;
    document.getElementById('account-nav-link').textContent = user.name ? user.name : 'My Account';
    document.getElementById('logout-btn').hidden = false;
}

async function restoreLogin() {
    if (!localStorage.getItem('token')) return; // this allows for guest users to have usage if they dont have token
    try {
        const user = await api('/me'); // this allows server to verify token by calling route and prevous function
        startSession(user);
        await loadProgress();
    } catch (err) {
        localStorage.removeItem('token'); // removes token if its exipired or not valid 
    }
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

function logout() {
    localStorage.removeItem('token');
    loggedIn = false;
    currentAccount = null;
    missedQuestionList = [];
    totalAnswered = 0;
    totalCorrect = 0;
    document.getElementById('account-nav-link').textContent = 'Sign In / Sign Up';
    document.getElementById('logout-btn').hidden = true;
    renderMissedQuestions();
    updateResults();
    showPage('home');
}


function showFlashcard() {
    const card = flashcards[currentCardIndex];
    const cardElement = document.getElementById('flashcard');

    if (!card || !cardElement) {
        return;
    }

    const frontTitle = document.getElementById('flashcard-front-title');
    const backMeaning = document.getElementById('flashcard-back-meaning');
    const backImage = document.getElementById('flashcard-back-image');
    const cardCount = document.getElementById('flashcard-count');

    if (frontTitle) {
        frontTitle.textContent = card.name;
    }

    if (backMeaning) {
        backMeaning.textContent = card.meaning;
    }

    if (cardCount) {
        cardCount.textContent =
            'Card ' + (currentCardIndex + 1) + ' of ' + flashcards.length;
    }

    if (backImage) {
        if (card.image) {
            backImage.src = card.image;
            backImage.alt = card.alt || '';
            backImage.hidden = false;
        } else {
            backImage.removeAttribute('src');
            backImage.alt = '';
            backImage.hidden = true;
        }
    }

    cardElement.classList.toggle('flipped', cardIsFlipped);

    cardElement.setAttribute(
        'aria-label',
        card.name + ' flashcard. Click to ' +
        (cardIsFlipped ? 'see the topic' : 'see the definition')
    );

    cardElement.setAttribute('aria-pressed', String(cardIsFlipped));
}

function flipFlashcard() {
    cardIsFlipped = !cardIsFlipped;
    showFlashcard();
}


function setAccountMode(mode) {
    accountMode = mode;
    const signingUp = mode === 'signup';
    document.getElementById('name-field').hidden = !signingUp;
    document.getElementById('account-name').required = signingUp;
    document.getElementById('account-title').textContent = signingUp ? 'Create your account' : 'Welcome back';
    document.getElementById('account-description').textContent = signingUp
        ? 'Create an account to save scores and review missed questions.'
        : 'Sign in to save your quiz scores and missed questions.';
    document.getElementById('account-submit').textContent = signingUp ? 'Create Account' : 'Sign In';
    document.getElementById('password').autocomplete = signingUp ? 'new-password' : 'current-password';
    document.getElementById('show-signin').classList.toggle('active', !signingUp);
    document.getElementById('show-signup').classList.toggle('active', signingUp);
    document.getElementById('login-message').textContent = '';
}

function openAccountPage(mode) {
    if (loggedIn) {showPage('results'); return;}
    pageAfterLogin = 'results';
    setAccountMode(mode || 'signin');
    showPage('login');
}

function getAccounts() {
    try {
        return JSON.parse(localStorage.getItem('roadReadyAccounts')) || {};
    } catch (error) {
        return {};
    }
}

function saveAccountProgress() {
    if (!currentAccount) return;
    const accounts = getAccounts();
    if (!accounts[currentAccount]) return;
    accounts[currentAccount].scores = accounts[currentAccount].scores || [];
    if (lastQuizScore !== null) {
        accounts[currentAccount].scores.push({ score: lastQuizScore, completed: totalAnswered, date: new Date().toLocaleDateString() });
    }
    accounts[currentAccount].missed = getMissedQuestions();
    localStorage.setItem('roadReadyAccounts', JSON.stringify(accounts));
}

function showSavePrompt() {
    if (scorePromptShown) return;
    scorePromptShown = true;
    if (!loggedIn) {
        document.getElementById('save-score-prompt').hidden = false;
    } else {
        saveAccountProgress();
    }
}

function getMissedQuestions() {
        return missedList;
    
}


function saveMissedQuestion(question, selectedAnswer) {
    let missedQuestions = getMissedQuestions();

    const alreadySaved = missedQuestions.some(function(item) {
        return item.id === question.id;
    });

    if (!alreadySaved) {
        missedQuestions.push({
            id: question.id,
            selectedAnswer: selectedAnswer
        });
    } else {
        missedQuestions = missedQuestions.map(function(item) {
            if (item.id === question.id) {
                item.selectedAnswer = selectedAnswer;
            }

            return item;
        });
  }

    missedList = missedQuestions;
}


function removeMissedQuestion(questionId) {
    const missedQuestions = getMissedQuestions().filter(function(item) {
        return item.id !== questionId;
    });

    missedList = missedQuestions;
}


function renderRandomQuestion() {
    let availableQuestions = questionBank;

    if (questionBank.length > 1 && lastQuestionId) {
        availableQuestions = questionBank.filter(function(question) {
            return question.id !== lastQuestionId;
        });
    }

    const randomIndex = Math.floor(Math.random() * availableQuestions.length);
    currentQuestion = availableQuestions[randomIndex];

    questionToPractice = null;
    showQuestion();
}


function practiceQuestion(questionId) {
    questionToPractice = questionId;
    showPage('quiz');
}


function showQuestion() {
    const questionArea = document.getElementById('quiz-question-area');
    const feedback = document.getElementById('quiz-feedback');
    const submitButton = document.getElementById('submit-quiz');
    const nextButton = document.getElementById('next-question');
    const questionCount = document.getElementById('question-count');

    if (!questionArea || !currentQuestion) {
        return;
    }

    questionCount.textContent = 'Practice Question';

    let questionHTML = '<div class="quiz-question">';
    questionHTML += '<h3>' + currentQuestion.question + '</h3>';

    currentQuestion.options.forEach(function(option) {
        questionHTML += `
            <label class="answer-option" data-value="${option.value}">
                <input type="radio" name="quiz-answer" value="${option.value}">
                <span>${option.text}</span>
            </label>
        `;
    });

    questionHTML += '</div>';
    questionArea.innerHTML = questionHTML;

    feedback.textContent = '';
    feedback.className = '';
    submitButton.hidden = false;
    submitButton.disabled = false;
    nextButton.hidden = true;
    quizFinished = false;

    
}


function renderMissedQuestions() {
    const practiceArea = document.getElementById('missed-questions');
    const countLabel = document.getElementById('missed-count');

    if (!practiceArea) {
        return;
    }

    const missedQuestions = getMissedQuestions();

    countLabel.textContent = missedQuestions.length + ' questions';

    if (missedQuestions.length === 0) {
        practiceArea.innerHTML =
            '<p>You do not have any missed questions yet. Keep practicing!</p>';
        return;
    }

    practiceArea.innerHTML = '';

    missedQuestions.forEach(function(missed) {
        const question = questionBank.find(function(item) {
            return item.id === missed.id;
        });

        if (!question) {
            return;
        }

        const chosenOption = question.options.find(function(option) {
            return option.value === missed.selectedAnswer;
        });

        const correctOption = question.options.find(function(option) {
            return option.value === question.answer;
        });

        const card = document.createElement('article');
        card.className = 'missed-question';

        const heading = document.createElement('h3');
        heading.textContent = question.question;

        const wrongAnswer = document.createElement('p');
        wrongAnswer.className = 'wrong-answer';
        wrongAnswer.textContent = 'Your previous answer: ' +
            (chosenOption ? chosenOption.text : 'Not available');

        const rightAnswer = document.createElement('p');
        rightAnswer.className = 'right-answer';
        rightAnswer.textContent = 'Correct answer: ' + correctOption.text;

        const explanation = document.createElement('p');
        explanation.textContent = question.explanation;

        const practiceButton = document.createElement('button');
        practiceButton.className = 'btn btn-secondary';
        practiceButton.textContent = 'Try This Question';

        practiceButton.addEventListener('click', function() {
            practiceQuestion(question.id);
        });

        card.appendChild(heading);
        card.appendChild(wrongAnswer);
        card.appendChild(rightAnswer);
        card.appendChild(explanation);
        card.appendChild(practiceButton);

        practiceArea.appendChild(card);
    });
}


function updateResults() {
    const score = totalAnswered === 0
        ? 0
        : Math.round((totalCorrect / totalAnswered) * 100);

    document.getElementById('result-score').textContent = score + '%';
    document.getElementById('result-completed').textContent = totalAnswered;
    document.getElementById('result-missed').textContent =
        getMissedQuestions().length;
   // removed old const of savedSummary so that local access wasn't clashing with
   // database retrieval
}


function checkAnswer() {
    if (!currentQuestion || quizFinished) {
        return;
    }

    const selectedAnswer = document.querySelector(
        'input[name="quiz-answer"]:checked'
    );

    const feedback = document.getElementById('quiz-feedback');

    if (!selectedAnswer) {
        feedback.textContent = 'Please select an answer first.';
        feedback.className = '';
        return;
    }

    quizFinished = true;
    totalAnswered++;

    const isCorrect = selectedAnswer.value === currentQuestion.answer;

    if (isCorrect) {
        totalCorrect++;
        removeMissedQuestion(currentQuestion.id);

        feedback.textContent = 'Correct! ' + currentQuestion.explanation;
        feedback.className = 'correct-message';
    } else {
        saveMissedQuestion(currentQuestion, selectedAnswer.value);

        feedback.textContent = 'Incorrect. The correct answer is "' +
            currentQuestion.options.find(function(option) {
                return option.value === currentQuestion.answer;
            }).text + '". ' + currentQuestion.explanation;

        feedback.className = 'incorrect-message';
    }

  
    document.querySelectorAll('.answer-option').forEach(function(label) {
        const answerValue = label.dataset.value;

        if (answerValue === currentQuestion.answer) {
            label.classList.add('correct');
        } else if (answerValue === selectedAnswer.value) {
            label.classList.add('incorrect');
        }
    });

    
    document.querySelectorAll('input[name="quiz-answer"]').forEach(function(input) {
        input.disabled = true;
    });

    document.getElementById('submit-quiz').disabled = true;
    document.getElementById('next-question').hidden = false;

    lastQuestionId = currentQuestion.id;

    renderMissedQuestions();
    updateResults();
    lastQuizScore = totalAnswered === 0 ? 0 : Math.round((totalCorrect / totalAnswered) * 100);
    if (loggedIn) {
        api('/answer', 'POST', {
            question_id: currentQuestion.id,
            selected: selectedAnswer.value
        }).catch(console.error);
    } else {
        showSavePrompt();
    }
}

 
function nextQuestion() {
    if (questionToPractice) {
        const question = questionBank.find(function(item) {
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


function showPage(pageName) {
    const selectedPage = document.getElementById(pageName);

    if (!selectedPage || !selectedPage.classList.contains('page')) {
        return;
    }
    

    document.querySelectorAll('.page').forEach(function(page) {
        page.classList.remove('active');
    });

    document.getElementById(pageName).classList.add('active');

    if (pageName === 'quiz') {
        if (questionToPractice) {
            const question = questionBank.find(function(item) {
                return item.id === questionToPractice;
            });

            if (question) {
                currentQuestion = question;
                showQuestion();
            } else {
                renderRandomQuestion();
            }
        } else {
            renderRandomQuestion();
        }
    }

    if (pageName === 'gameplay') {
    const frame = document.getElementById('game-frame');
    if (!frame.src) frame.src = '/game/index.html';
}

    if (pageName === 'results') {
        updateResults();
    }

    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}



function continueTo(pageName) {
    showPage(pageName);
}


document.addEventListener('DOMContentLoaded', async function() {
    await initialize_questions(); // loads the questions
    await restoreLogin(); // bring in the user's progress afterwards so data is chronological
    const themeToggle = document.getElementById('theme-toggle');

    
    themeToggle.addEventListener('click', function() {
        document.body.classList.toggle('dark');

        if (document.body.classList.contains('dark')) {
            themeToggle.textContent = '☀️';
            themeToggle.setAttribute('aria-label', 'Switch to light mode');
        } else {
            themeToggle.textContent = '🌙';
            themeToggle.setAttribute('aria-label', 'Switch to dark mode');
        }
        
    });

    
    document.getElementById('submit-quiz').addEventListener('click', checkAnswer);

    document.getElementById('next-question').addEventListener('click', nextQuestion);
    
    document.getElementById('logout-btn').addEventListener('click', logout);

    const loginForm = document.getElementById('login-form');
    const loginMessage = document.getElementById('login-message');

    document.getElementById('show-signin').addEventListener('click', function() {
        setAccountMode('signin');
    });
    document.getElementById('show-signup').addEventListener('click', function() {
        setAccountMode('signup');
    });
    document.getElementById('flashcard').addEventListener('click', flipFlashcard);
    document.getElementById('previous-card').addEventListener('click', function() {
        currentCardIndex = (currentCardIndex - 1 + flashcards.length) % flashcards.length;
        cardIsFlipped = false;
        showFlashcard();
    });
    document.getElementById('next-card').addEventListener('click', function() {
        currentCardIndex = (currentCardIndex + 1) % flashcards.length;
        cardIsFlipped = false;
        showFlashcard();
    });
    document.getElementById('skip-save-prompt').addEventListener('click', function() {
        document.getElementById('save-score-prompt').hidden = true;
    });
    document.getElementById('finish-game').addEventListener('click', function() {
        lastQuizScore = totalAnswered === 0 ? 0 : Math.round((totalCorrect / totalAnswered) * 100);
        showSavePrompt();
        if (loggedIn) {
            document.getElementById('quiz-feedback').textContent = 'Your progress has been saved in this browser.';
        }
    });

    loginForm.addEventListener('submit', async function(event) {
        event.preventDefault();
        if (!loginForm.reportValidity()) return;

        const email = document.getElementById('email').value.trim().toLowerCase();
        const password = document.getElementById('password').value;
        const name = document.getElementById('account-name').value.trim();
        
        let accountAccess;
        try {
    
            if (accountMode === 'signup'){
                accountAccess = await api('/signup', 'POST', {name, email, password});
            } else {
                accountAccess = await api('/login', 'POST', { email, password });
            }
            localStorage.setItem('token', accountAccess.token);
            loginForm.reset()
        } catch (err) {
            loginMessage.textContent = err.message;
            return
        }
        

  
        startSession(accountAccess.user); //Uses function to bring home page and experience fro a loggin user
        await loadProgress(); // function that calls updateResults & renderMissedQuestions 
        loginMessage.textContent = accountMode === 'signup' ? 'Account created!' : 'Signed in! Your saved progress is ready.';
        showPage('results');
    });

    renderMissedQuestions();

    updateResults();
    showFlashcard();
});
