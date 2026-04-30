/* global state */
let gameOver = true;

/* ── DOM helpers ────────────────────────────────────────── */
const $ = id => document.getElementById(id);

const btnNewGame = $('btn-new-game');
const btnHit     = $('btn-hit');
const btnStand   = $('btn-stand');
const spinner    = $('spinner');
const message    = $('message');
const resultBanner = $('result-banner');

/* ── API calls ──────────────────────────────────────────── */
async function apiFetch(path, body) {
  setLoading(true);
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(body || {}),
    });
    const data = await res.json();
    if (data.error) { showMessage(data.error); setLoading(false); return; }
    render(data);
  } catch (e) {
    showMessage('Network error – please try again.');
  } finally {
    setLoading(false);
  }
}

function newGame()  { apiFetch('/api/new_game'); }
function doHit()    { if (!gameOver) apiFetch('/api/action', {action: 'hit'}); }
function doStand()  { if (!gameOver) apiFetch('/api/action', {action: 'stand'}); }

/* ── Rendering ──────────────────────────────────────────── */
function render(state) {
  gameOver = state.over;

  renderHand($('dealer-cards'), state.dealer_hand);
  renderHand($('player-cards'), state.player_hand);

  /* score badges */
  const playerBadge = $('player-score-badge');
  const dealerBadge = $('dealer-score-badge');

  playerBadge.textContent = state.player_score;
  dealerBadge.textContent = state.dealer_score !== null ? state.dealer_score : '?';

  /* scoreboard */
  $('score-wins').textContent   = state.score.wins;
  $('score-losses').textContent = state.score.losses;
  $('score-pushes').textContent = state.score.pushes;

  /* result banner */
  if (state.over && state.result) {
    showResult(state.result);
  } else {
    hideResult();
    showMessage('Your turn — Hit or Stand?');
  }

  /* button states */
  btnHit.disabled   = state.over;
  btnStand.disabled = state.over;
}

function renderHand(container, cards) {
  container.innerHTML = '';
  cards.forEach(card => container.appendChild(buildCard(card)));
}

function buildCard(card) {
  const el = document.createElement('div');
  el.className = 'card';

  if (card.hidden) {
    el.classList.add('hidden');
    return el;
  }

  if (card.red) el.classList.add('red');

  const topRank  = document.createElement('span'); topRank.className  = 'top-rank';    topRank.textContent  = card.rank;
  const topSuit  = document.createElement('span'); topSuit.className  = 'top-suit';    topSuit.textContent  = card.suit;
  const center   = document.createElement('span'); center.className   = 'center-suit'; center.textContent   = card.suit;
  const botRank  = document.createElement('span'); botRank.className  = 'bottom-rank'; botRank.textContent  = card.rank;
  const botSuit  = document.createElement('span'); botSuit.className  = 'bottom-suit'; botSuit.textContent  = card.suit;

  el.appendChild(topRank);
  el.appendChild(topSuit);
  el.appendChild(center);
  el.appendChild(botRank);
  el.appendChild(botSuit);
  return el;
}

/* ── Result helpers ─────────────────────────────────────── */
const RESULT_TEXT = {
  win:  '🎉  You Win!',
  lose: '💀  Dealer Wins',
  push: '🤝  Push  —  It\'s a Tie',
};

function showResult(result) {
  resultBanner.textContent  = RESULT_TEXT[result] || result;
  resultBanner.className    = `${result}`;
  resultBanner.style.display = 'block';
  message.textContent        = 'Click "New Game" to play again.';
}

function hideResult() {
  resultBanner.style.display = 'none';
  resultBanner.className     = '';
}

function showMessage(msg) { message.textContent = msg; }

/* ── Loading state ──────────────────────────────────────── */
function setLoading(on) {
  spinner.style.display  = on ? 'block' : 'none';
  btnNewGame.disabled    = on;
  btnHit.disabled        = on || gameOver;
  btnStand.disabled      = on || gameOver;
}

/* ── Keyboard shortcuts ─────────────────────────────────── */
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.key === 'h' || e.key === 'H') doHit();
  if (e.key === 's' || e.key === 'S') doStand();
  if (e.key === 'n' || e.key === 'N') newGame();
});

/* ── Wire up buttons ────────────────────────────────────── */
btnNewGame.addEventListener('click', newGame);
btnHit.addEventListener('click', doHit);
btnStand.addEventListener('click', doStand);

/* ── Kick off first game automatically ─────────────────── */
newGame();
