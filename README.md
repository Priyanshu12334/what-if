# WHAT IF?

A full-stack web app with a new speculative question every day. Vote on outcomes, explore scenarios by category, ask AI your own what-ifs, and share them with the community.

---

![What If landing page](screenshots/landing.png)

## Table of Contents

- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Project Screenshots](#project-screenshots)
- [Project Structure](#project-structure)
- [Installation & Setup](#installation--setup)
- [Environment Variables](#environment-variables)
- [Running the Project](#running-the-project)
- [API Overview](#api-overview)
- [Future Improvements](#future-improvements)
- [Author](#author)

---

## Project Overview

**WHAT IF?** is a daily interactive poll, community feed, and AI-powered what-if engine. Each day a new question is served to all users—they pick the outcome they think is most likely, see real-time community vote percentages, and read an AI-generated explanation of what might actually happen. Users can also browse 16 curated categories—covering topics from Marvel to Indian mythology to space—share and discuss their own scenarios in the public Community feed (with replies, likes, daily limits, and reporting), and ask open-ended what-if questions answered by a large language model via the Groq API.

---

## Key Features

- **Daily What-If Poll** — One new question per day for all users. Answers are locked to one vote per user per day, with optimistic UI updates and real-time percentage bars.
- **Community:** Post your own "What if" questions, like and reply to posts, with daily posting limits, post/comment reporting, and public read-only view.
- **Ask AI** — Users can type any what-if scenario and receive a structured AI reply (Answer + Fun fact). Requests are rate-limited to 10 per user per day.
- **Multi-language Support** — The AI detects the question language (English, Hindi/Devanagari, Hinglish) and responds in the same language and script.
- **Streak Tracking** — Users accumulate a daily voting streak that resets if they miss a day.
- **Category Explorer** — 16 hand-curated categories with 15–20 questions each (Marvel, DC, Harry Potter, Anime, Ramayana, Mahabharata, Space, Science, and more). Each category has a photo banner and a searchable accordion list.
- **Ask History** — Stores each user's last 20 AI questions from the past 7 days, with options to delete individually or clear all at once.
- **Authentication** — WT-based register/login with bcrypt password hashing.
- **Protected Routes** — App pages require login; the Community feed is public to read, but posting, liking and commenting need an account.
- **Responsive Design** — Fully responsive across mobile and desktop with a sticky navbar, skeleton loading states, and smooth accordion animations.
- **Rate Limiting** — The `/api/ask` endpoint is rate-limited per user (10 requests / 24 hours) using `express-rate-limit`.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React, React Router, Vite, Tailwind CSS |
| **Backend** | Node.js, Express |
| **Database** | MongoDB with Mongoose |
| **AI / LLM** | Groq API (OpenAI-compatible endpoint) |
| **Auth** | JSON Web Tokens (JWT), bcryptjs |
| **Email (Contact)** | EmailJS (browser SDK) |
| **HTTP Client** | Axios |
| **Rate Limiting** | express-rate-limit |
| **Dev Tools** | Vite HMR, PostCSS, Autoprefixer |

---


## Project Structure

```
What If/
├── backend/
│   ├── scripts/
│   │   ├── cleanupAnswers.js       # Removes expired Answer documents
│   │   └── fetchCategoryImages.js  # Downloads Pexels images for categories
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js               # MongoDB connection
│   │   ├── controllers/
│   │   │   ├── askController.js    # AI ask + history CRUD
│   │   │   ├── authController.js   # Register, login
│   │   │   ├── communityController.js # Community posts, comments, reactions, reports
│   │   │   ├── dailyController.js  # Daily question + voting
│   │   │   └── exploreController.js # Category listing + lookup
│   │   ├── data/
│   │   │   └── categories.json     # 16 categories with questions
│   │   ├── middleware/
│   │   │   ├── auth.js             # JWT verification middleware
│   │   │   └── rateLimit.js        # Ask rate limiter (10/day)
│   │   ├── models/
│   │   │   ├── Answer.js           # User answers / AI history
│   │   │   ├── CommunityPost.js    # Community post schema
│   │   │   ├── Question.js         # Daily question schema
│   │   │   ├── User.js             # User account schema
│   │   │   └── Vote.js             # Daily poll votes
│   │   ├── routes/
│   │   │   ├── askRoutes.js
│   │   │   ├── authRoutes.js
│   │   │   ├── communityRoutes.js
│   │   │   ├── dailyRoutes.js
│   │   │   └── exploreRoutes.js
│   │   ├── seed/
│   │   │   └── questions.js        # Seeds daily questions into MongoDB
│   │   ├── services/
│   │   │   └── llm.js              # Groq API calls (ask + daily generation)
│   │   └── app.js                  # Express app setup
│   ├── .env.example
│   ├── package.json
│   └── server.js                   # Entry point, connects DB and starts server
│
├── frontend/
│   ├── public/
│   │   ├── categories/             # Category banner images (.jpg)
│   │   ├── videos/
│   │   │   └── space-bg.mp4        # Hero section background video
│   │   ├── brand-icon.svg
│   │   └── favicon.svg
│   ├── src/
│   │   ├── api/
│   │   │   ├── axios.js            # Axios instance with base URL + auth header
│   │   │   └── memoryCache.js      # In-memory cache for API responses
│   │   ├── components/
│   │   │   ├── AskBox.jsx          # Reusable ask-AI input widget
│   │   │   ├── AuthLayout.jsx      # Two-column shell for login/register
│   │   │   ├── Navbar.jsx          # Sticky top nav (hidden on auth pages)
│   │   │   ├── ProtectedRoute.jsx  # Redirects unauthenticated users
│   │   │   └── Skeleton.jsx        # Loading skeleton component
│   │   ├── context/
│   │   │   └── AuthContext.jsx     # Auth state, login/logout, JWT storage
│   │   ├── data/
│   │   │   └── categoryImages.js   # Slug → image path map
│   │   ├── pages/
│   │   │   ├── Ask.jsx             # Ask AI page with rate-limit counter
│   │   │   ├── Category.jsx        # Single category accordion page
│   │   │   ├── Community.jsx       # Community feed with posts, replies, likes
│   │   │   ├── Contact.jsx         # Contact form (EmailJS)
│   │   │   ├── Explore.jsx         # Category grid / browse page
│   │   │   ├── History.jsx         # Recent AI questions history
│   │   │   ├── Home.jsx            # Daily poll page
│   │   │   ├── Landing.jsx         # Public landing page
│   │   │   ├── Login.jsx           # Login form
│   │   │   └── Register.jsx        # Register form
│   │   ├── App.jsx                 # Routes definition
│   │   ├── index.css               # Tailwind directives + global CSS
│   │   └── main.jsx                # React entry point
│   ├── .env.example (if present)
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
│
├── .env.example
├── .gitignore
├── README.md
└── server.js                       # Root-level server entry (delegates to backend)
```

---

## Installation & Setup

### Prerequisites

- **Node.js** v18 or higher
- **npm** v9 or higher
- **MongoDB** — a running local instance (`mongodb://localhost:27017`) or a MongoDB Atlas connection string

### 1. Clone the repository

```bash
git clone https://github.com/Priyanshu12334/what-if
cd "what-if"
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Configure backend environment variables

```bash
cp .env.example .env
```

Open `backend/.env` and fill in your values (see [Environment Variables](#environment-variables) below).

### 4. Install frontend dependencies

```bash
cd ../frontend
npm install
```

### 5. (Optional) Seed daily questions

If your MongoDB `questions` collection is empty, run the seed script from the `backend/` directory:

```bash
cd ../backend
npm run seed
```

---

## Environment Variables

### `backend/.env`

Create this file based on `backend/.env.example`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/whatif
JWT_SECRET=your_jwt_secret_key_here
GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=your_groq_model_name_here
CLIENT_URL=http://localhost:3000
```

| Variable | Description |
|---|---|
| `PORT` | Port the Express server listens on (default: `5000`) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign and verify JSON Web Tokens. Use a long random string. |
| `GROQ_API_KEY` | API key from [console.groq.com](https://console.groq.com) |
| `GROQ_MODEL` | Groq model identifier (e.g. the model used for completions) |
| `CLIENT_URL` | Frontend origin allowed by CORS (e.g. `http://localhost:3000`) |

> **Never commit your `.env` file or expose real keys in source control.**

### `frontend` environment variables

The frontend reads the backend URL from Vite's proxy or the Axios base URL defined in `src/api/axios.js`. No `.env` file is required for the frontend in development unless you change the backend port.

---

## API Overview

All API routes are prefixed with `/api`. Protected routes require a `Authorization: Bearer <token>` header.

### Auth — `/api/auth`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | No | Register a new user. Returns `{ message }`. |
| `POST` | `/api/auth/login` | No | Login. Returns `{ token, user }`. |

### Daily Poll — `/api/daily`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/daily` | Yes | Get today's question, options, vote counts, the user's vote, and their streak. |
| `POST` | `/api/daily/vote` | Yes | Submit or toggle a vote. Body: `{ optionIndex: number \| null }`. Returns updated poll data. |

### Ask AI — `/api/ask`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/ask` | Yes | Submit a what-if prompt. Rate-limited to 10 per user per 24 hours. Body: `{ prompt }`. Returns `{ answer }`. |
| `GET` | `/api/ask/history` | Yes | Get the user's last 20 AI questions from the past 7 days. |
| `DELETE` | `/api/ask/history/:id` | Yes | Delete a single history entry by ID. |
| `DELETE` | `/api/ask/history` | Yes | Delete all history entries for the authenticated user. |

### Categories — `/api/categories`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/categories` | Yes | List all 16 categories (name, slug, group, image, description). |
| `GET` | `/api/categories/random` | Yes | Return one random question from a random category. |
| `GET` | `/api/categories/:slug` | Yes | Return full category data including all questions and answers. |

---

## Future Improvements

- **User profiles** — Display vote history, total questions asked, and streak statistics on a profile page.
- **Comments / reactions** — Let users leave a short comment or emoji reaction on the daily question.
- **Push notifications** — Browser or email reminders to maintain a voting streak.
- **Admin dashboard** — A protected panel to create, edit, and schedule daily questions without touching the database directly.
- **Leaderboard** — Rank users by longest current streak or total days voted.
- **Shareable cards** — Generate a shareable image for a user's answer or category question.
- **Search** — Global search across all categories and questions.
- **More categories** — Expand the content library with new themes (sports, literature, gaming, etc.).
- **Offline support** — Cache the daily question via a service worker so users can read it without internet.

---

## Author

**Priyanshu Suyal**

- Portfolio: [Portfolio](https://portfolio-ten-blond-87.vercel.app)
- GitHub: [GitHub](https://github.com/Priyanshu12334)
- LinkedIn: [Linkedin](https://www.linkedin.com/in/priyanshu-suyal-5732b224a)
