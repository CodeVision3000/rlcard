import os
import sys
import uuid

from flask import Flask, jsonify, render_template, request, session

# Allow importing rlcard from parent directory when running standalone
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import rlcard  # noqa: E402

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "blackjack-rlcard-webapp-2024")

# In-memory game storage: session_id -> game data dict
_games: dict = {}

RANK_DISPLAY = {
    "A": "A", "2": "2", "3": "3", "4": "4", "5": "5",
    "6": "6", "7": "7", "8": "8", "9": "9", "T": "10",
    "J": "J", "Q": "Q", "K": "K",
}

SUIT_SYMBOL = {"S": "♠", "H": "♥", "D": "♦", "C": "♣"}
RED_SUITS = {"H", "D"}


def _get_session_id() -> str:
    """Return existing session ID or create a new one."""
    if "sid" not in session:
        session["sid"] = str(uuid.uuid4())
    return session["sid"]


def _card_to_dict(index: str, hidden: bool = False) -> dict:
    """Convert a card index string (e.g. 'AS', 'TC') to a display dict."""
    if hidden:
        return {"hidden": True}
    rank = index[:-1]  # everything except last char
    suit = index[-1]
    return {
        "hidden": False,
        "rank": RANK_DISPLAY.get(rank, rank),
        "suit": SUIT_SYMBOL.get(suit, suit),
        "red": suit in RED_SUITS,
        "index": index,
    }


def _build_state(sid: str) -> dict:
    """Build a JSON-serialisable state dict for the frontend."""
    gd = _games[sid]
    game = gd["env"].game

    player_hand = [_card_to_dict(c.get_index()) for c in game.players[0].hand]

    if gd["over"]:
        dealer_hand = [_card_to_dict(c.get_index()) for c in game.dealer.hand]
        dealer_score = game.judger.judge_score(game.dealer.hand)
    else:
        # Hide the first (hole) card
        dealer_cards = game.dealer.hand
        dealer_hand = [_card_to_dict(dealer_cards[0].get_index(), hidden=True)]
        dealer_hand += [_card_to_dict(c.get_index()) for c in dealer_cards[1:]]
        dealer_score = None

    player_score = game.judger.judge_score(game.players[0].hand)

    return {
        "player_hand": player_hand,
        "dealer_hand": dealer_hand,
        "player_score": player_score,
        "dealer_score": dealer_score,
        "over": gd["over"],
        "result": gd["result"],
        "score": gd["score"],
    }


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/new_game", methods=["POST"])
def new_game():
    sid = _get_session_id()
    prev_score = _games.get(sid, {}).get("score", {"wins": 0, "losses": 0, "pushes": 0})

    env = rlcard.make("blackjack")
    env.reset()

    _games[sid] = {
        "env": env,
        "over": False,
        "result": None,
        "score": prev_score,
    }

    return jsonify(_build_state(sid))


@app.route("/api/action", methods=["POST"])
def action():
    sid = _get_session_id()
    if sid not in _games or _games[sid]["over"]:
        return jsonify({"error": "No active game. Start a new game first."}), 400

    data = request.get_json(silent=True) or {}
    move = data.get("action")
    if move not in ("hit", "stand"):
        return jsonify({"error": "Invalid action. Use 'hit' or 'stand'."}), 400

    gd = _games[sid]
    env = gd["env"]

    action_id = 0 if move == "hit" else 1
    env.step(action_id)

    if env.is_over():
        gd["over"] = True
        payoffs = env.get_payoffs()
        p = payoffs[0]
        if p > 0:
            gd["result"] = "win"
            gd["score"]["wins"] += 1
        elif p < 0:
            gd["result"] = "lose"
            gd["score"]["losses"] += 1
        else:
            gd["result"] = "push"
            gd["score"]["pushes"] += 1

    return jsonify(_build_state(sid))


if __name__ == "__main__":
    debug = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    app.run(debug=debug, host="0.0.0.0", port=5000)
