"""Santa's Good & Bad list examples and bad-list fallback ideas.

The real quiz is now written per-group by the leader (see server.py quiz endpoints).
These examples pre-fill the builder when the leader clicks “Start from Santa's examples”.
"""

# Six editable sample questions the leader can start from.
# Each answer carries a Santa rating: 2 = Nice, 1 = Meh, 0 = Naughty.
EXAMPLE_QUESTIONS = [
    {
        "text": "A colleague's birthday cake arrives at 4 pm. You…",
        "answers": [
            {"text": "Wait for the song, then take one slice", "score": 2},
            {"text": "Take one slice for now and one “for later”", "score": 1},
            {"text": "Already had some at 3:50", "score": 0},
        ],
    },
    {
        "text": "The office printer jams just as you hit print. You…",
        "answers": [
            {"text": "Clear it and refill the paper tray", "score": 2},
            {"text": "Send it to the other printer instead", "score": 1},
            {"text": "Walk away slowly and say nothing", "score": 0},
        ],
    },
    {
        "text": "Someone replies-all to the entire company. You…",
        "answers": [
            {"text": "Ignore it like a professional", "score": 2},
            {"text": "Reply-all asking to be removed", "score": 1},
            {"text": "Reply-all with a celebratory GIF", "score": 0},
        ],
    },
    {
        "text": "There's one biscuit left in the pantry tin. You…",
        "answers": [
            {"text": "Leave it for whoever needs it most", "score": 2},
            {"text": "Break it in half and take half", "score": 1},
            {"text": "It's already in your pocket", "score": 0},
        ],
    },
    {
        "text": "Your mug from Monday is…",
        "answers": [
            {"text": "Washed and back on the shelf", "score": 2},
            {"text": "“Soaking” in the sink since Tuesday", "score": 1},
            {"text": "What mug? I borrow whichever's clean", "score": 0},
        ],
    },
    {
        "text": "The Monday stand-up starts at 10. You join…",
        "answers": [
            {"text": "At 9:59, camera on", "score": 2},
            {"text": "On time, camera “not working”", "score": 1},
            {"text": "From bed, muted, still in a blanket", "score": 0},
        ],
    },
]

DEFAULT_PASS_PCT = 60

BAD_LIST_IDEAS = [
    "A single festive sock",
    "A motivational cat poster",
    "Beautifully wrapped office stationery",
    "A {next_year} diary",
]


def bad_list_ideas() -> list:
    """Light-hearted ideas with the diary year always set to next year."""
    from datetime import datetime, timezone
    ny = datetime.now(timezone.utc).year + 1
    return [i.replace("{next_year}", str(ny)) for i in BAD_LIST_IDEAS]
