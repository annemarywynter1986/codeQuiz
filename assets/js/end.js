const username = document.querySelector('#username');
const saveScoreBtn = document.querySelector('#saveScoreBtn');
const finalScore = document.querySelector('#finalScore');
const mostRecentScore = localStorage.getItem('mostRecentScore');
const playAgainBtn = document.querySelector('#play-again');
const goHomeBtn = document.querySelector('#go-home');

const highScores = JSON.parse(localStorage.getItem('highScores')) || [];

const MAX_HIGH_SCORES = 5;

finalScore.innerText = mostRecentScore;

const displayBtns = () => {
    if (saveScoreBtn.disabled) {
        playAgainBtn.style.display = 'none';
        goHomeBtn.style.display = 'none';
    } else {
        playAgainBtn.style.display = 'block';
        goHomeBtn.style.display = 'block';
    }
};

displayBtns();

username.addEventListener('keyup', () => {
    saveScoreBtn.disabled = !username.value;
    displayBtns();
});

document.querySelector('.end-form-container').addEventListener('submit', e => {
    e.preventDefault();

    const score = {
        score: mostRecentScore,
        name: username.value,
    };

    highScores.push(score);
    highScores.sort((a, b) => b.score - a.score);
    highScores.splice(MAX_HIGH_SCORES);

    localStorage.setItem('highScores', JSON.stringify(highScores));
    window.location.assign('./highscores.html');
});
