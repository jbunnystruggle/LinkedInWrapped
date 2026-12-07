#!/usr/bin/env python3
"""Generates the fictional sample export in sample/ and the answers that go with it.

Every person, company, post and message here is invented. Run from the repo root:

    python3 tools/make_sample.py
"""
import csv
import io
import json
import random
from datetime import datetime, timedelta, timezone
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "sample"
YEAR = 2026
rng = random.Random(7)
ME_URL = "https://www.linkedin.com/in/alex-moreno-sample"


def utc(y, mo, d, h=0, mi=0, s=0):
    return datetime(y, mo, d, h, mi, s, tzinfo=timezone.utc)


def post_id(dt, jitter_ms=0):
    ms = int(dt.timestamp() * 1000) + jitter_ms
    return (ms << 22) | rng.randrange(1 << 22)


def enc(urn):
    return urn.replace(":", "%3A").replace("(", "%28").replace(")", "%29").replace(",", "%2C")


def feed(urn):
    return f"https://www.linkedin.com/feed/update/{enc(urn)}"


def write_csv(name, header, rows, preamble="", backslash=False):
    buf = io.StringIO()
    buf.write(preamble)
    if backslash:
        # Comments.csv style: every field quoted, inner quotes escaped with a backslash.
        def q(v):
            return '"' + str(v).replace("\\", "\\\\").replace('"', '\\"') + '"'
        buf.write(",".join(header) + "\n")
        for r in rows:
            buf.write(",".join(q(v) for v in r) + "\n")
    else:
        w = csv.writer(buf, lineterminator="\n")
        w.writerow(header)
        w.writerows(rows)
    (OUT / name).write_text(buf.getvalue(), encoding="utf-8")


# ---------- posts ----------

TOPICS = {
    "Design systems": [
        "Our design system hit version 3 today. Tokens first, components second, opinions third.",
        "Hot take: a design system is a product, not a sticker sheet. It needs a roadmap.",
        "Shipped a new button component to the design system. Seventeen variants. I regret nothing.",
        "Design system office hours are the best hour of my week. Bring your weird edge cases.",
        "If your design system has no changelog, it has no users. Discuss.",
    ],
    "Accessibility": [
        "Ran our checkout flow with a screen reader. Accessibility bugs everywhere. Fixing them this sprint.",
        "Color contrast is not a vibe. Accessibility is a requirement. Here's our checklist.",
        "Keyboard-only Friday: we tested every page without a mouse. Accessibility wins, humbling losses.",
        "Captions on every video from now on. Accessibility is a habit, not a launch.",
    ],
    "Mentoring": [
        "Mentoring three junior designers this year taught me more than any course.",
        "My favorite mentoring question: what would you try if you couldn't fail the review?",
        "Office hours for anyone breaking into design. Mentoring is how I got here.",
    ],
    "Remote teams": [
        "Remote teams need fewer meetings and better docs. Here's our async template.",
        "Two years of remote teams across five time zones. What actually worked.",
        "Remote tip: write the decision down before the call ends.",
    ],
    "Side projects": [
        "My side project, a plant-watering reminder app, has 40 users. 38 are my plants.",
        "Weekend side project update: the pottery glaze calculator works. Mostly.",
    ],
}
MISC = [
    "Grateful for a great week with a great team.",
    "Conference season! Who else is heading to the spring meetup?",
    "Reading list for the holidays, in no particular order.",
]


def make_posts(year, count, weekend=0):
    posts = []
    topic_names = list(TOPICS)
    shares = [0.28, 0.22, 0.16, 0.12, 0.08]
    plan = [t for t, w in zip(topic_names, shares) for _ in range(round(w * count))]
    plan += [None] * (count - len(plan))
    rng.shuffle(plan)
    for i in range(count):
        day = utc(year, 1, 5) + timedelta(days=int(i * 350 / count) + rng.randrange(0, 3))
        while day.weekday() >= 5:
            day += timedelta(days=1)
        if i < weekend:
            while day.weekday() != 5:
                day += timedelta(days=1)
        hour = rng.choice([13, 13, 14, 14, 15, 15, 15, 16, 18, 20])  # 8-11 AM Eastern, mostly
        dt = day.replace(hour=hour, minute=rng.randrange(60), second=rng.randrange(60))
        text = rng.choice(TOPICS[plan[i]]) if plan[i] else rng.choice(MISC)
        pid = post_id(dt)
        kind = "share" if rng.random() < 0.9 else "ugcPost"
        posts.append({"dt": dt, "text": text, "urn": f"urn:li:{kind}:{pid}", "id": pid})
    posts.sort(key=lambda p: p["dt"])
    if year == YEAR:
        posts[0]["text"] = "New year, new design system roadmap. Three bets for the year ahead."
    return posts


posts_prior = make_posts(YEAR - 1, 71)
posts = make_posts(YEAR, 58, weekend=2)
top_posts = sorted(posts, key=lambda p: -len(p["text"]))[:3]
top_posts = [
    next(p for p in posts if "screen reader" in p["text"]),
    next(p for p in posts if "a product, not a sticker sheet" in p["text"]),
    next(p for p in posts if "plant-watering" in p["text"] or "side project" in p["text"].lower()),
]

# ---------- people ----------

FIRST = ["Sam", "Priya", "Jordan", "Mei", "Diego", "Amara", "Lena", "Tomas", "Nia", "Owen", "Hana", "Ravi", "Zoe", "Kofi", "Ines",
         "Marco", "Yuki", "Ada", "Felix", "Rosa", "Theo", "Lila", "Omar", "Greta", "Ike", "Noor", "Pablo", "Sade", "Ezra", "Vera"]
LAST = ["Quill", "Brightwater", "Fennel", "Okonkwo-Sample", "Larkspur", "Mapleton", "Vance", "Hollow", "Ridgeway", "Sorrel",
        "Tamsin", "Underhill", "Wexley", "Yarrow", "Zephyr", "Ashgrove", "Birchfield", "Copperfield", "Dunmore", "Elmstead"]
COMPANIES = ["Pinecone Labs", "Northwind Studio", "Bluebird Health", "Tidepool Systems", "Marigold Finance", "Oakline Retail",
             "Quietwave Audio", "Lumen Learning Co", "Harbor & Hill", "Paper Kite Games"]
TITLES = [
    ("Founder & CEO", 8), ("Co-founder", 5), ("VP of Design", 5), ("Director of Engineering", 6), ("Head of Product", 4),
    ("Product Manager", 7), ("Senior Product Designer", 10), ("Technical Recruiter", 4), ("Talent Acquisition Partner", 3),
    ("UX Researcher", 6), ("Software Engineer", 10), ("Content Designer", 4), ("Marketing Lead", 3),
]


def person():
    first, last = rng.choice(FIRST), rng.choice(LAST)
    slug = f"{first}-{last}-{rng.randrange(1000, 9999)}".lower()
    title = rng.choices([t for t, _ in TITLES], [w for _, w in TITLES])[0]
    return {"first": first, "last": last, "url": f"https://www.linkedin.com/in/{slug}", "company": rng.choice(COMPANIES), "position": title}


connections = []
for i in range(260):
    p = person()
    if i < 84:
        when = utc(YEAR, 1, 3) + timedelta(days=rng.randrange(0, 330))
    else:
        when = utc(rng.randrange(2016, YEAR), rng.randrange(1, 13), rng.randrange(1, 28))
    p["connected"] = when
    connections.append(p)

# ---------- messages ----------

conv_n = 0
messages = []


def conv_id():
    global conv_n
    conv_n += 1
    return f"2-SAMPLE{conv_n:04d}Q=="


def add_thread(sender, lines, start):
    cid = conv_id()
    t = start
    for who, text in lines:
        frm = sender if who == "them" else {"first": "Alex", "last": "Moreno", "url": ME_URL}
        to = {"first": "Alex", "last": "Moreno", "url": ME_URL} if who == "them" else sender
        messages.append([cid, "", f"{frm['first']} {frm['last']}", frm["url"], f"{to['first']} {to['last']}", to["url"],
                         t.strftime("%Y-%m-%d %H:%M:%S UTC"), "", text, "INBOX", ""])
        t += timedelta(hours=rng.randrange(1, 30))


recruiter_notes = [
    "Hi Alex, I'm a recruiter working on a Senior Product Designer role at a fintech client. Open to a quick chat?",
    "Hello! We're hiring a Design Systems Lead and your background stood out. Would you be interested in the position?",
    "Hi Alex, reaching out on behalf of my client about a Principal Designer opportunity. Remote-friendly.",
    "Your profile came up in my search for a Staff Product Designer. Are you open to new roles?",
    "Hi! Talent acquisition at a health startup here. We have an opening for a design manager.",
]
hm_notes = [
    "Hi Alex, I'm the founder of a small climate startup. We're looking for our first designer and I loved your accessibility posts.",
    "Hey Alex, I lead design at a games studio and we're hiring. Would you want to talk about the role?",
    "Alex, I run product at a learning company. Any interest in a design lead position on my team?",
]
pitch_notes = [
    "Hi Alex! Our 6-week UX course cohort starts soon. Early-bird pricing ends Friday.",
    "Hello, we help designers grow their audience with our platform. Book a call?",
    "Hi Alex, we're raising a seed round for a design tool and looking for angel investors. Interested?",
    "Join our design leadership certification program. Enroll now.",
]
recruiters = [c for c in connections if "Recruit" in c["position"] or "Talent" in c["position"]]
for i in range(14):
    who = recruiters[i % len(recruiters)] if recruiters and i % 2 == 0 else person()
    if i % 2:
        who["position"] = "Technical Recruiter"
    add_thread(who, [("them", recruiter_notes[i % len(recruiter_notes)]), ("me", "Thanks for reaching out! Happy to learn more.")] if i % 3 else
               [("them", recruiter_notes[i % len(recruiter_notes)])], utc(YEAR, 1 + i % 11, 3 + i, 15, 10))
for i, note in enumerate(hm_notes):
    add_thread(person(), [("them", note), ("me", "Thank you, that sounds interesting.")], utc(YEAR, 2 + 3 * i, 10, 16))
for i, note in enumerate(pitch_notes):
    add_thread(person(), [("them", note)], utc(YEAR, 3 + 2 * i, 12, 17))
for i in range(25):
    friend = rng.choice(connections)
    lines = [("me", "Hey! Great to see your post about the launch."), ("them", "Thanks! Coffee soon?"), ("me", "Yes please.")]
    if i % 4 == 0:
        lines = [("them", "Loved your talk last week. The slides were great!"), ("me", "Thank you so much!")]
    add_thread(friend, lines, utc(YEAR if i % 3 else YEAR - 1, 1 + i % 12, 1 + i, 14))
add_thread(person(), [("them", "Old note from last year about a role at a startup.")], utc(YEAR - 1, 11, 20, 12))

# ---------- comments and reactions ----------

COMMENT_TEXT = [
    "Love this, thanks for sharing!",
    "Congrats on the launch!",
    "So true. Docs over meetings every time.",
    "I'd push back a little here: \"AI-generated design\" isn't a design system, and the risk is shipping inconsistency faster.",
    "Respectfully, I disagree. Accessibility can't be a phase-two checkbox; it's the baseline.",
    "Great point, but I worry the metric is missing the people who never made it to the signup page.",
    "Not so sure about this one. The hype skips over who maintains it.",
    "This is the way.",
    "Counterpoint: the problem is the process, not the tool. Hiring a tool won't fix it.",
    "Thanks for the shoutout!",
]
comments = []
for i in range(140):
    dt = utc(YEAR if i < 110 else YEAR - 1, 1 + i % 12, 1 + (i * 7) % 27, 12 + i % 8, i % 60)
    other = post_id(dt - timedelta(hours=rng.randrange(2, 40)))
    text = COMMENT_TEXT[(i * 3) % len(COMMENT_TEXT)] if i % 4 == 0 else COMMENT_TEXT[[0, 1, 2, 7, 9][i % 5]]
    comments.append([dt.strftime("%Y-%m-%d %H:%M:%S"), feed(f"urn:li:activity:{other}"), text])
own_comment_times = []
for p in posts[:6]:
    dt = p["dt"] + timedelta(hours=3)
    comments.append([dt.strftime("%Y-%m-%d %H:%M:%S"), feed(f"urn:li:activity:{post_id(p['dt'], 300)}"), "Thanks everyone for the thoughtful replies!"])
    own_comment_times.append((p, dt))

TYPES = ["LIKE"] * 9 + ["PRAISE"] * 6 + ["EMPATHY"] * 3 + ["INTEREST"] * 2 + ["APPRECIATION"] + ["ENTERTAINMENT"]
reactions = []
for i in range(520):
    dt = utc(YEAR if i < 430 else YEAR - 1, 1 + i % 12, 1 + (i * 5) % 27, 9 + i % 12, i % 60)
    other = post_id(dt - timedelta(hours=rng.randrange(1, 72)))
    reactions.append([dt.strftime("%Y-%m-%d %H:%M:%S"), TYPES[i % len(TYPES)], feed(f"urn:li:activity:{other}")])
for p in posts[:4]:  # reactions on Alex's own posts: excluded from "for other people"
    reactions.append([(p["dt"] + timedelta(minutes=5)).strftime("%Y-%m-%d %H:%M:%S"), "LIKE", feed(f"urn:li:activity:{post_id(p['dt'], 200)}")])
for p in posts[6:12]:  # reactions on other people's comments on Alex's posts: counted
    act = post_id(p["dt"], 400)
    cm = post_id(p["dt"] + timedelta(hours=1))
    urn = f"urn:li:activity:{act}?commentUrn=urn:li:comment:(activity:{act},{cm})"
    reactions.append([(p["dt"] + timedelta(hours=2)).strftime("%Y-%m-%d %H:%M:%S"), "PRAISE", feed(urn)])
for p, dt in own_comment_times[:2]:  # reactions on Alex's own comments on their own posts: excluded
    act = post_id(p["dt"], 300)
    cm = post_id(dt, 50)
    urn = f"urn:li:activity:{act}?commentUrn=urn:li:comment:(activity:{act},{cm})"
    reactions.append([(dt + timedelta(minutes=1)).strftime("%Y-%m-%d %H:%M:%S"), "LIKE", feed(urn)])
reactions.sort(key=lambda r: r[0], reverse=True)

# ---------- write files ----------

OUT.mkdir(exist_ok=True)
for f in OUT.glob("*.csv"):
    f.unlink()

write_csv("Profile.csv", ["First Name", "Last Name", "Maiden Name", "Address", "Birth Date", "Headline", "Summary", "Industry", "Zip Code", "Geo Location", "Twitter Handles", "Websites", "Instant Messengers"],
          [["Alex", "Moreno", "", "", "", "Product designer · design systems · accessibility", "Fictional sample profile for LinkedIn Wrapped.", "Design Services", "", "Springfield", "", "", ""]])

all_posts = posts_prior + posts
write_csv("Shares.csv", ["Date", "ShareLink", "ShareCommentary", "SharedUrl", "MediaUrl", "Visibility"],
          [[p["dt"].strftime("%Y-%m-%d %H:%M:%S"), feed(p["urn"]), p["text"], "", "", "MEMBER_NETWORK"] for p in sorted(all_posts, key=lambda p: p["dt"], reverse=True)])

write_csv("Comments.csv", ["Date", "Link", "Message"], sorted(comments, key=lambda r: r[0], reverse=True), backslash=True)
write_csv("Reactions.csv", ["Date", "Type", "Link"], reactions)

PREAMBLE = ('Notes:\n"When exporting your connection data, you may notice that some of the email addresses are missing. '
            'This is sample data, so all of them are."\n\n')
write_csv("Connections.csv", ["First Name", "Last Name", "URL", "Email Address", "Company", "Position", "Connected On"],
          [[c["first"], c["last"], c["url"], "", c["company"], c["position"], c["connected"].strftime("%d %b %Y")]
           for c in sorted(connections, key=lambda c: c["connected"], reverse=True)], preamble=PREAMBLE)

write_csv("messages.csv", ["CONVERSATION ID", "CONVERSATION TITLE", "FROM", "SENDER PROFILE URL", "TO", "RECIPIENT PROFILE URLS", "DATE", "SUBJECT", "CONTENT", "FOLDER", "ATTACHMENTS"],
          sorted(messages, key=lambda r: r[6], reverse=True))

write_csv("Ad_Targeting.csv", ["Member Age", "Member Gender", "Graduation Year", "Years of Experience", "Member Skills", "Member Interests", "Member Traits", "High Value Audience Segments", "Standard Audience Segments", "Job Titles", "Job Titles"],
          [["55+", "Female", "1998", "2+ years", "Beekeeping; Maritime Law; Forklift Operation; Origami; Spreadsheet Art", "Competitive Yodeling; Yacht Racing; Cryptocurrency",
            "Frequent Traveler; Small Business Owner", "Luxury Car Intenders", "Early Adopters", "Product Designer", "Lighthouse Keeper"]])

write_csv("Inferences_about_you.csv", ["Category", "Type of inference", "Description", "Inference"],
          [["Career inferences", "Likely to manage a team", "Whether you may manage people.", "No"],
           ["Inferred personal characteristics", "Inferred gender", "Your inferred gender.", "FEMALE"],
           ["Event inferences", "Likes a conference lanyard", "Whether you attend events.", "true"],
           ["LinkedIn activity inferences", "Reads comments before posts", "How you browse the feed.", "true"]])

write_csv("Topical_profile_inferences_alpha.csv", ["ScoreType", "Topic", "Value", "Type"],
          [["Profile index", "All", "3", "Low certainty / 1-4 (integer)"],
           ["Knowledge", "Design Systems", "High match", "Low certainty / Medium match / High match"],
           ["Knowledge", "Accessibility", "High match", "Low certainty / Medium match / High match"],
           ["Knowledge", "Puppetry", "High match", "Low certainty / Medium match / High match"],
           ["Knowledge", "Cartography", "Medium match", "Low certainty / Medium match / High match"],
           ["Knowledge", "Metaverse Strategy", "Low certainty", "Low certainty / Medium match / High match"]])

dates = ["2026-11-02", "2026-08-03", "2026-05-04", "2026-02-02"]
cred_rows = [["Notability", "", "Notability", "0-5 (integer)", "2", "2", "", "1"]]
scores = {"Accessibility": [3, 2, 4, 3, 3], "Design Systems": [3, 3, 4, 2, 3], "Bread Baking": [3, 3, 3, 3, 2]}
CATS = ["Role and scope", "Tenure and experience", "Content and output", "Education and credentials", "Validation and influence"]
for topic, vals in scores.items():
    for cat, v in zip(CATS, vals):
        cred_rows.append(["Knowledge", topic, cat, "1-4 (integer)", str(v), str(max(1, v - 1)), "", str(max(1, v - 1))])
    cred_rows.append(["Knowledge", topic, "Topic normalized score", "1-4 (continuous, 2 decimals)", f"{sum(vals) / 5:.2f}", "", "", ""])
write_csv("Inferred Credibility Scores.csv", ["ScoreType", "Topic", "Category", "Range"] + dates, cred_rows)

files = sorted(p.name for p in OUT.glob("*.csv"))
(OUT / "manifest.json").write_text(json.dumps({"name": "Sample_LinkedInDataExport_12-31-2026", "files": files}, indent=2) + "\n")

# ---------- answers: the numbers and copy a user would type ----------

answers = {
    "firstName": "Alex",
    "year": YEAR,
    "tz": "America/New_York",
    "analytics": {
        "top": [
            {"post": feed(top_posts[0]["urn"]), "title": "We tested checkout with a screen reader and found a lot to fix.", "impressions": "9,412", "engagements": "131"},
            {"post": feed(top_posts[1]["urn"]), "title": "A design system is a product, not a sticker sheet.", "impressions": "3,208"},
            {"post": feed(top_posts[2]["urn"]), "title": "My side project's users are mostly my plants.", "impressions": "1,977"},
        ],
        "nextDayFollowers": "34", "bestDay": True, "reached": "21,350", "outsidePct": "64", "followers": "2,140", "followersPrior": "1,610", "growthPct": "",
    },
    "job": {"applied": "22", "interviewed": "9", "interviews": "17", "finals": "3", "walkedAway": "1", "detail": "including a take-home exercise"},
    "shipped": ["a design system", "a plant-watering app", "a pottery glaze calculator"],
    "substack": {
        "articles": "9", "month": "April", "monthArticles": "2", "monthViews": "640",
        "top": [{"title": "Your Design System Needs a Roadmap", "views": "512"}, {"title": "Keyboard-Only Fridays", "views": "388"}, {"title": "Mentoring Without a Title", "views": "201"}],
        "topics": "design systems, accessibility, mentoring", "url": "alexmoreno-sample.substack.com",
    },
    "topics": [
        {"name": "Design systems", "keywords": ["design system", "design systems", "component"]},
        {"name": "Accessibility", "keywords": ["accessibility", "screen reader", "contrast", "keyboard"]},
        {"name": "Mentoring", "keywords": ["mentoring", "junior designers", "breaking into"]},
        {"name": "Remote teams", "keywords": ["remote", "async"]},
        {"name": "Side projects", "keywords": ["side project"]},
    ],
    "inbox": {},
    "pushback": None,
    "pushbackCount": "",
    "desk": {
        "time": "9 AM", "place": "Desk",
        "objects": [
            {"icon": "coffee", "object": "Coffee", "stat": "posts.peak", "fact": "", "because": "first draft before the first meeting"},
            {"icon": "laptop", "object": "A component library", "stat": "topic:Design systems", "fact": "", "because": ""},
            {"icon": "headphones", "object": "A screen reader, on", "stat": "topic:Accessibility", "fact": "", "because": ""},
            {"icon": "envelope", "object": "Recruiter message", "stat": "inbox.count", "fact": "", "because": "reading every one"},
            {"icon": "cat", "object": "A cat on the keyboard", "stat": "", "fact": "the cat has seniority", "because": ""},
        ],
    },
    "range": {"roles": [
        {"name": "Systems nerd", "stat": "topic:Design systems"},
        {"name": "Skeptic", "stat": "pushback"},
        {"name": "Mentor", "stat": "topic:Mentoring"},
        {"name": "Hype squad", "stat": "react:PRAISE"},
    ]},
    "alter": {"skills": ["Beekeeping", "Maritime Law", "Forklift Operation"], "interests": ["Competitive Yodeling", "Yacht Racing"], "also": ["Small Business Owner", "Luxury Car Intenders"]},
    "labels": None,
    "ratings": {"topics": None, "nameCategory": False, "matches": None},
    "copy": {
        "cover": {"tagline": "Let's get into it."},
        "posts": {"punchline": "Fewer posts, more shipping.", "listIntro": "In 2026 I shipped:"},
        "topics": {"weekendLine": "Weekends were for the plants."},
        "topPosts": {"t3line": "The plants thank you.", "t2line": "Sticker sheets everywhere, shaking."},
        "topPost": {"punchline": "You care about checkout.\nSo do I."},
        "reach": {"aside": "Hi, new people."},
        "range": {"closing": "Range, not chaos."},
        "inbox": {"rangeLine": "from a design lead at a climate startup to a principal role in fintech.", "punchline": "Still a designer. Still reading every one."},
        "jobSearch": {"closing": "Still interviewing the interviewers."},
        "alterEgo": {"punchline": "Accurate, if you squint."},
        "labels": {"labelsPunch": "Guilty on both counts.", "ratingsPunch": "Framing this one."},
        "substack": {"ask": "New issue every other Tuesday."},
    },
}
(OUT / "answers.json").write_text(json.dumps(answers, indent=2) + "\n")
print(f"Wrote {len(files)} files to {OUT}")
