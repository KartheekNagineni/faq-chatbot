import json
import math
import re
from collections import Counter
from pathlib import Path

from services.products import CATALOG

DATASET_PATH = Path(__file__).parent.parent / "Ecommerce_FAQ_Chatbot_dataset.json"

with open(DATASET_PATH, encoding="utf-8") as f:
    FAQS = json.load(f)["questions"]

for faq in FAQS:
    # The dataset has "[phone number]" and similar where a store fills in its own.
    faq["answer"] = re.sub(r"( at)? \[[^\]]+\]", "", faq["answer"])

FAQ_QUESTIONS = {faq["question"] for faq in FAQS}

STOPWORDS = set(
    "a an and are as at back be been but by can could did do does for from had has have "
    "hello hey hi how i if in is it its me my of on or our please should so thank "
    "thanks that the their them there they this to was we were what when where which "
    "who will with would you your get want need tell".split()
)

# Words customers use, mapped to the words the FAQ uses (keys are stemmed).
SYNONYMS = {
    "abroad": ["international", "country"],
    "overseas": ["international", "country"],
    "deliver": ["ship"],
    "delivery": ["ship"],
    "money": ["refund", "return"],
    "send": ["return"],
    "register": ["account"],
    "signup": ["account"],
    "login": ["account"],
    "pay": ["payment"],
    "broken": ["damag"],
    "coupon": ["promo", "discount"],
    "voucher": ["promo", "discount"],
    "phone": ["contact"],
    "email": ["contact"],
    "parcel": ["package"],
    "arrive": ["ship", "long"],
    "come": ["ship", "long"],
    "reach": ["ship", "long"],
    "safe": ["secure"],
    "data": ["personal", "detail"],
    "human": ["contact"],
    "agent": ["contact"],
}

# Suggested when too few FAQs are related to the question.
POPULAR_QUESTIONS = [
    "How can I track my order?",
    "What is your return policy?",
    "How long does shipping take?",
    "What payment methods do you accept?",
    "How can I contact customer support?",
]


def _stem(word):
    for suffix in ("ing", "ed", "es", "s"):
        if word.endswith(suffix) and len(word) - len(suffix) >= 3:
            word = word[: -len(suffix)]
            break
    # shipping -> shipp -> ship
    if len(word) > 3 and word[-1] == word[-2] and word[-1] not in "ls":
        word = word[:-1]
    # damage / damaged and exchange / exchanging end up the same
    if len(word) > 4 and word.endswith("e"):
        word = word[:-1]
    return word


def _words(text):
    return re.findall(r"\w+", text.lower())


def tokenize(text):
    return [_stem(w) for w in _words(text) if w not in STOPWORDS]


_SYNONYMS = {
    _stem(word): [_stem(m) for m in meanings] for word, meanings in SYNONYMS.items()
}
_INDEX = [
    (set(tokenize(faq["question"])), set(tokenize(faq["answer"])), faq) for faq in FAQS
]
_DOC_FREQUENCY = Counter(word for q, a, _ in _INDEX for word in q | a)


_PRODUCT_WORDS = set(tokenize(CATALOG))


def _weight(word):
    """Rare words such as "track" say more than common ones such as "product"."""
    return math.log(1 + len(FAQS) / _DOC_FREQUENCY[word])


def normalize(question):
    """The same text for questions that differ only in capitals and punctuation."""
    return " ".join(_words(question))


_FAQ_ANSWERS = {normalize(faq["question"]): faq["answer"] for faq in FAQS}


def exact_answer(question):
    """The answer to a question that is in the FAQ itself, such as a suggested one."""
    return _FAQ_ANSWERS.get(normalize(question))


def closest_faq(question):
    """The best match, or None if it is about too little of the question."""
    words = tokenize(question)
    matches = search_faq(question, limit=1)
    if not matches:
        return None
    topic = set(tokenize(matches[0]["question"]))
    covered = [w for w in words if topic.intersection([w, *_SYNONYMS.get(w, [])])]
    return matches[0] if len(covered) * 2 >= len(words) else None


def search_faq(question, limit=5):
    """Return the FAQs that best match the question, best first."""
    words = {word: 1.0 for word in tokenize(question)}
    for word in list(words):
        for synonym in _SYNONYMS.get(word, []):
            words.setdefault(synonym, 0.7)

    results = []
    for question_words, answer_words, faq in _INDEX:
        score = 0
        for word, strength in words.items():
            if word in question_words:
                score += 2 * strength * _weight(word)
            elif word in answer_words:
                score += strength * _weight(word)
        if score > 0:
            # Prefer the more general FAQ when two match equally well.
            results.append((score / math.sqrt(len(question_words) + 3), faq))

    results.sort(reverse=True, key=lambda r: r[0])
    return [faq for _, faq in results[:limit]]


def looks_english(question):
    """True if enough of the words are ones the FAQ or its search knows.

    "naa order cancel cheyyacha" is Telugu in Latin letters. Half of it is known, but
    unlike "do you sell bikes" it has no small English words. Without those, words such
    as "laptop" say little, because people use them in any language.
    """
    words = _words(question)
    small = [w for w in words if w in STOPWORDS]
    vocabulary = _DOC_FREQUENCY.keys() | _SYNONYMS.keys()
    if small:
        vocabulary |= _PRODUCT_WORDS
    known = small + [w for w in words if w not in STOPWORDS and _stem(w) in vocabulary]
    share = len(known) / len(words) if words else 1
    return share > 0.5 or (share == 0.5 and bool(small))


def _overlap(a, b):
    return len(a & b) / len(a | b)


def suggest_followups(question, asked=(), limit=3):
    """Return related FAQ questions the customer has not asked yet."""
    ranked = search_faq(question, limit=15)
    # The best match is what the answer is about, so it is not a follow-up.
    seen = [set(tokenize(q)) for q in [question, *asked]]
    seen += [set(tokenize(faq["question"])) for faq in ranked[:1]]

    suggestions = []
    for text in [faq["question"] for faq in ranked[1:]] + POPULAR_QUESTIONS:
        words = set(tokenize(text))
        # The FAQ has many near copies, such as twelve about returning a product.
        if all(_overlap(words, other) < 0.5 for other in seen):
            suggestions.append(text)
            seen.append(words)
        if len(suggestions) == limit:
            break
    return suggestions
