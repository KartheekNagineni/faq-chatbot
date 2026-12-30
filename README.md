# 🤖 FAQ Chatbot — AI Customer Support Assistant

An AI-powered customer support chatbot for e-commerce websites that answers customer queries using **OpenAI's GPT-OSS 20B** model, hosted by Groq, and a curated FAQ knowledge base. The application provides natural language question answering through a modern chat interface built with FastAPI and JavaScript.

## 🌐 Live Demo

[![The Sanchi bag shop, with green bags hanging on a rail](docs/store.png)](https://resilient-lolly-285ab4.netlify.app/)

**Store with the chatbot:** https://resilient-lolly-285ab4.netlify.app/

**Chat on its own page:** https://resilient-lolly-285ab4.netlify.app/chat.html

**Backend:** Render

---

## ✨ Features

* 💬 Natural language question answering
* 🧠 AI-powered responses using GPT-OSS 20B on Groq
* 📚 79 curated e-commerce FAQ pairs
* 💡 Answers other questions, such as how to clean leather, from the AI's own knowledge
* ⌨️ Answers appear word by word
* 💡 Follow-up questions that fit each answer
* 🌍 Answers in the customer's own language, with the page itself in seven languages, including Telugu
* 🌗 Light and dark mode, on phones and computers
* 🧩 Chat widget that any website can add with one line of code
* 🎒 Recommends products from the store's own list, with prices, sizes and colors
* 🛍️ Demo bag shop that shows the chatbot at work in an online store
* 🎨 Shop by color: pick one, and the page and its bags follow
* 🔎 Search, sorting, saved bags and links to a single bag
* 📏 Size comparison that draws every bag to the same scale
* 👍 Ratings and a list of questions the FAQ does not cover
* 🛡️ Request limit per visitor
* ⚡ FastAPI REST API backend
* ☁️ Cloud deployment using Netlify and Render

---

## 🛠️ Tech Stack

### Backend

* Python
* FastAPI
* Uvicorn

### AI

* Groq API
* GPT-OSS 20B

### Frontend

* HTML5
* CSS3
* Vanilla JavaScript

### Dataset

* Kaggle Ecommerce FAQ Chatbot Dataset (79 FAQ pairs)

### Deployment

* Netlify (Frontend)
* Render (Backend)

---

## 📂 Project Structure

```text
faq-chatbot/
│
├── docs/                       # picture for this page
│
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   ├── requirements-dev.txt
│   ├── .env.example
│   ├── Ecommerce_FAQ_Chatbot_dataset.json
│   ├── products.json           # the store's bags
│   ├── services/
│   │   ├── chat.py        # asks the model, streams the answer
│   │   ├── search.py      # finds matching FAQs and follow-ups
│   │   ├── products.py    # describes the bags to the model
│   │   ├── storage.py     # saves questions and ratings
│   │   └── limits.py      # request limit
│   └── tests/
│
└── frontend/
    ├── index.html, store.js    # home page: demo shop with a cart
    ├── products.js             # its bags, the same list as backend/products.json
    ├── drawings.js, store.css  # how they look
    ├── chat.html, app.js       # chat page
    ├── i18n.js                 # page texts in each language
    ├── widget.js               # chat button for other websites
    ├── widget-demo.html
    ├── admin.html, admin.js    # ratings and missing FAQs
    ├── config.js               # backend address, theme
    └── style.css
```

---

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/KartheekNagineni/faq-chatbot.git
cd faq-chatbot/backend
```

### 2. Create a Virtual Environment

Windows

```bash
python -m venv venv
venv\Scripts\activate
```

Mac/Linux

```bash
python3 -m venv venv
source venv/bin/activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables

Copy `.env.example` to `.env`

Add your Groq API key:

```text
GROQ_API_KEY=your_api_key_here
```

You can obtain a free API key from the Groq Console.

### 5. Run the Application

```bash
uvicorn main:app --reload --port 8000
```

Visit:

```
http://localhost:8000
```

### 6. Run the Tests

```bash
pip install -r requirements-dev.txt
python -m pytest
```

The tests do not call Groq, so they need no API key.

---

## 🧩 Add the Chat to a Website

Paste this line before `</body>`:

```html
<script src="https://resilient-lolly-285ab4.netlify.app/widget.js" async></script>
```

To open the chat with a question already asked, add `data-chat-question` to any button on the page:

```html
<button data-chat-question="How long does shipping take?">Shipping times</button>
```

To open the chat without a question, use `data-chat-open` instead.

[See it in a demo store](https://resilient-lolly-285ab4.netlify.app/) or [on a plain page](https://resilient-lolly-285ab4.netlify.app/widget-demo.html).

---

## 👍 Ratings and Missing FAQs

The backend saves questions, answers and ratings for 90 days once it has a database:

1. Create a Postgres database. [Neon](https://neon.com) has a free plan.
2. On the backend, set `DATABASE_URL` to its connection string and `ADMIN_PASSWORD` to a long password.
3. Open `/admin.html` on the site and enter that password.

Without `DATABASE_URL`, nothing is saved and customers do not see the rating buttons.

To try it locally, set `DATABASE_URL=sqlite:///chatbot.db`.

---

## ⚙️ How It Works

1. The user enters a question in the chat interface.
2. The frontend sends the question and conversation history to the FastAPI backend.
3. If the question is not in English, the model translates it for the search.
4. The backend finds the FAQ entries that best match the question.
5. GPT-OSS 20B, running on Groq, writes an answer in the customer's language. Facts about the store come only from those entries and the product list; other questions are answered from the model's own knowledge.
6. The answer is streamed to the frontend, followed by related questions.

Groq limits how many requests an account may send per day. To save them, questions that are in the FAQ itself get its answer directly, and other first questions are remembered until the server restarts. If Groq still refuses, the closest FAQ entry is shown when there is a good match.

---

## 💡 Sample Questions

* How can I create an account?
* What payment methods do you accept?
* How do I track my order?
* What is your return policy?
* Can I order without logging in?
* How long does shipping take?

---

## 🔑 Environment Variables

| Variable        | Required | Description |
| --------------- | -------- | ----------- |
| GROQ_API_KEY    | Yes      | Your Groq API key |
| GROQ_MODEL      | No       | Groq model to use. Default: `openai/gpt-oss-20b` |
| GROQ_FALLBACK_MODEL | No | Used while the first model has reached its Groq limit. Default: `openai/gpt-oss-120b`. Leave empty to turn it off |
| ALLOWED_ORIGINS | No       | Comma-separated websites allowed to call the API. Default: the Netlify site |
| CHAT_LIMIT_PER_MINUTE | No | Questions one visitor may ask per minute. Default: 5 |
| CHAT_LIMIT_PER_DAY | No | Questions one visitor may ask per day. Default: 30 |
| DATABASE_URL    | No       | Postgres address for ratings and missing FAQs |
| ADMIN_PASSWORD  | No       | Password for `/admin.html` |

---

## 📌 Challenges Solved

* Integrated the Groq API with FastAPI
* Managed conversation history
* Built a responsive chat interface
* Connected frontend and backend through REST APIs
* Deployed a full-stack AI application using Netlify and Render

---

## 🚀 Future Improvements

* Semantic search using embeddings
* Vector database integration
* Voice input support
* User authentication

---

## ⚠️ Note

The backend is hosted on Render's free tier. The first request may take slightly longer if the service has been inactive due to cold start behavior. Subsequent responses are significantly faster.

---

## 👨‍💻 Author

**Nagineni Kartheek**

* MSc in Artificial Intelligence
* University of Jyväskylä, Finland

---

## 📄 License

This project is licensed under the MIT License.
