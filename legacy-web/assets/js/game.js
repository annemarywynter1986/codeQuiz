const question = document.querySelector('#question');
const choices = Array.from(document.querySelectorAll('.choice-text'));
const progressText = document.querySelector('#progressText');
const scoreText = document.querySelector('#score');
const progressBarFull = document.querySelector('#progressBarFull');
const timeEl = document.querySelector('#timer');

let currentQuestion = {};
let acceptingAnswers = true;
let score = 0;
let questionCounter = 0;
let availableQuestions = [];
let timerInterval = null;
let secondsLeft = 120;

const questions = [
    {
        question: 'A new build was deployed to staging. You open all apps to verify they load and core features work before detailed testing. What testing type is this?',
        choice1: 'Regression Testing',
        choice2: 'Smoke Testing',
        choice3: 'Functional Testing',
        choice4: 'UAT',
        answer: 2,
    },
    {
        question: 'You test a specific feature against the acceptance criteria on a Jira ticket. What testing type is this?',
        choice1: 'Smoke Testing',
        choice2: 'Exploratory Testing',
        choice3: 'Functional Testing',
        choice4: 'E2E Testing',
        answer: 3,
    },
    {
        question: 'After a bug fix is deployed, you verify that existing functionality was not broken. What testing type is this?',
        choice1: 'Smoke Testing',
        choice2: 'Functional Testing',
        choice3: 'Regression Testing',
        choice4: 'UAT',
        answer: 3,
    },
    {
        question: 'You open DevTools Network tab and inspect the API response to verify it returns correct data, bypassing the UI. What testing type is this?',
        choice1: 'Integration Testing',
        choice2: 'Performance Testing',
        choice3: 'Functional Testing',
        choice4: 'API Testing',
        answer: 4,
    },
    {
        question: 'You test: Admin creates assignment > Staffer sees it > Staffer submits interest > Manager books staffer > Shift appears on schedule. What testing type is this?',
        choice1: 'Functional Testing',
        choice2: 'Integration Testing',
        choice3: 'End-to-End (E2E) Testing',
        choice4: 'Smoke Testing',
        answer: 3,
    },
    {
        question: 'You go off-script, ask "what if?", and find a bug the acceptance criteria did not cover. What testing type is this?',
        choice1: 'Functional Testing',
        choice2: 'Regression Testing',
        choice3: 'UAT',
        choice4: 'Exploratory Testing',
        answer: 4,
    },
    {
        question: 'The PO reviews a feature and confirms: "Yes, this is exactly how it should work for our managers in the field." What testing type is this?',
        choice1: 'Functional Testing',
        choice2: 'UAT (User Acceptance Testing)',
        choice3: 'Smoke Testing',
        choice4: 'E2E Testing',
        answer: 2,
    },
    {
        question: 'You deployed a hotfix to prod. What do you run first?',
        choice1: 'Full regression suite',
        choice2: 'Smoke test across all apps',
        choice3: 'E2E test of the affected workflow',
        choice4: 'UAT with the product owner',
        answer: 2,
    },
    {
        question: 'The Client tab and Orders tab return different credential data for the same staffer. What type of bug is this?',
        choice1: 'Functional bug',
        choice2: 'Integration bug',
        choice3: 'Performance bug',
        choice4: 'UI bug',
        answer: 2,
    },
    {
        question: 'You have 1 hour before release. Which do you test first?',
        choice1: 'Report column sort order',
        choice2: 'Login flow for all apps',
        choice3: 'Dashboard icon alignment',
        choice4: 'Breadcrumb link text',
        answer: 2,
    },
    {
        question: 'You notice the Staff List takes 15 seconds to load 1,500 records. What do you do?',
        choice1: 'Ignore it — it is not in the ticket',
        choice2: 'Log a bug immediately as S1 Critical',
        choice3: 'Note the observation, check API response time in DevTools, and log a bug with details',
        choice4: 'Tell the developer in Slack and move on',
        answer: 3,
    },
    {
        question: 'After fixing a bug in the staffer shift display, what areas should you regression test?',
        choice1: 'Only the exact bug that was fixed',
        choice2: 'The entire application',
        choice3: 'The fixed area plus related features (shift booking, shift list, admin shift view)',
        choice4: 'Nothing — the developer already tested it',
        answer: 3,
    },
];

const SCORE_POINTS = 25;
const MAX_QUESTIONS = questions.length;

const startGame = () => {
    questionCounter = 0;
    score = 0;
    availableQuestions = [...questions];
    getNewQuestion();
    startTimer();
};

const getNewQuestion = () => {
    if (availableQuestions.length === 0 || questionCounter >= MAX_QUESTIONS) {
        endGame();
        return;
    }

    questionCounter++;
    progressText.innerText = `Question ${questionCounter} of ${MAX_QUESTIONS}`;
    progressBarFull.style.width = `${(questionCounter / MAX_QUESTIONS) * 100}%`;

    const questionsIndex = Math.floor(Math.random() * availableQuestions.length);
    currentQuestion = availableQuestions[questionsIndex];
    question.innerText = currentQuestion.question;

    choices.forEach(choice => {
        const number = choice.dataset['number'];
        choice.innerText = currentQuestion['choice' + number];
    });

    availableQuestions.splice(questionsIndex, 1);
    acceptingAnswers = true;
};

choices.forEach(choice => {
    choice.addEventListener('click', e => {
        if (!acceptingAnswers) return;

        acceptingAnswers = false;
        const selectedChoice = e.target;
        const selectedAnswer = selectedChoice.dataset['number'];

        const classToApply = selectedAnswer == currentQuestion.answer ? 'correct' : 'incorrect';

        if (classToApply === 'correct') {
            incrementScore(SCORE_POINTS);
        } else {
            decrementScore(SCORE_POINTS);
        }

        selectedChoice.parentElement.classList.add(classToApply);

        setTimeout(() => {
            selectedChoice.parentElement.classList.remove(classToApply);
            getNewQuestion();
        }, 1000);
    });
});

const incrementScore = num => {
    score += num;
    scoreText.innerText = score;
};

const decrementScore = num => {
    score = Math.max(0, score - num);
    scoreText.innerText = score;
};

const endGame = () => {
    clearInterval(timerInterval);
    localStorage.setItem('mostRecentScore', score);
    window.location.assign('./end.html');
};

const startTimer = () => {
    timeEl.textContent = secondsLeft + ' seconds left';
    timerInterval = setInterval(() => {
        secondsLeft--;
        timeEl.textContent = secondsLeft + ' seconds left';

        if (secondsLeft === 0) {
            endGame();
        }
    }, 1000);
};

startGame();
