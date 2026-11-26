"""Seed data for the 'Design Team' demo group.

Answers are indexes (0..n-1) into the example quiz's answer list for each question.
The example quiz uses 3 answers per question scored 2/1/0 (Nice/Meh/Naughty), so
the maximum score is 12 and the 60%% pass mark is 8.
"""

DEMO_MEMBERS = [
    {"name": "Ananya", "answers": [0, 0, 0, 0, 1, 0],  # 11/12 → good
     "wishes": [("A really good fountain pen", "Fine nib, something that makes my to-do lists look important"),
                ("Matcha starter kit", "The whisk too, please. I'm committing."),
                ("Desk plant that forgives neglect", "A snake plant or a very brave cactus")]},
    {"name": "Rohit", "answers": [1, 1, 2, 1, 1, 1],    # 5/12 → bad
     "wishes": [("Noise-cancelling earbuds", "For open-plan survival"),
                ("Hot sauce sampler", "The hotter the better, I can take it")]},
    {"name": "Meera", "answers": [0, 0, 1, 0, 0, 1],    # 10/12 → good
     "wishes": [("A Risograph print", "Anything with bold colours and a tiny cat"),
                ("Fancy hand cream", "Figma blisters are real"),
                ("Sketchbook, A5, dotted", "")]},
    {"name": "Kabir", "answers": [2, 2, 2, 1, 2, 1],    # 2/12 → bad
     "wishes": [("A mug that says 'MINE'", "Apparently I need one"),
                ("Board game for the team", "Something under 30 minutes, we have stand-ups")]},
    {"name": "Zoya", "answers": [0, 1, 0, 1, 0, 1],     # 9/12 → good
     "wishes": [("Cosy wool socks", "The office AC is a menace"),
                ("A cookbook from anywhere in Asia", "Bonus points for pictures")]},
    {"name": "Arjun", "answers": [1, 0, 1, 2, 1, 1],    # 7/12 → bad (needs 8)
     "wishes": [("Mechanical keyboard keycaps", "Anything festive or retro"),
                ("Single-origin coffee beans", "Medium roast, ground for a moka pot")]},
    {"name": "Priya", "answers": [0, 0, 0, 0, 0, 0],    # 12/12 → good
     "wishes": [("A linen notebook", "Plain pages, I like freedom"),
                ("Tickets to a stand-up comedy show", "Two, so I can bring someone who laughs loudly"),
                ("Tiny desk lamp", "Warm light, not dentist light")]},
]

DEMO_PENDING_INVITE = "dev.from.finance@example.com"
DEMO_EMAIL_DOMAIN = "demo.example.com"
