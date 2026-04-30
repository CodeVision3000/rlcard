# Blackjack Web App

A browser-based Blackjack game powered by the [RLCard](https://github.com/datamllab/rlcard) toolkit.

## Features

- Single-player Blackjack vs. the dealer (dealer draws to 17+)
- Visual playing-card UI with suit symbols and colour coding
- Session-persistent win / loss / push scoreboard
- Keyboard shortcuts: **H** = Hit · **S** = Stand · **N** = New Game

## Setup

```bash
# from the repo root
pip install -e .          # install rlcard
pip install flask         # install Flask

python webapp/app.py      # start the server at http://localhost:5000
```

Or install from the requirements file:

```bash
pip install -r webapp/requirements.txt
pip install -e .
python webapp/app.py
```

## Project structure

```
webapp/
├── app.py               # Flask backend — wraps rlcard BlackjackGame
├── requirements.txt
├── static/
│   ├── style.css        # card-table styling
│   └── app.js           # frontend game logic
└── templates/
    └── index.html       # single-page game UI
```

## API endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET`  | `/`  | Serve the game UI |
| `POST` | `/api/new_game` | Start a new round |
| `POST` | `/api/action`   | Perform `{"action": "hit"}` or `{"action": "stand"}` |
