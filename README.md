# 🍬 IrtokarkkiTutka (Candy Radar)

A full-stack, crowdsourced web application for finding and comparing the cheapest pick-and-mix candy (*irtokarkki*) prices across **~2,500 supermarkets in Finland**.

Built with **React**, **Node.js / Express**, **MongoDB Atlas (Geospatial)**, and **Google Gemini Vision API** for receipt and shelf-tag OCR.

---

## ✨ Features

- **Interactive Map & Geospatial Search:** Browse Finnish supermarkets (Prisma, K-Citymarket, K-Supermarket, K-Market, S-Market, Lidl, Alepa, Sale, Tokmanni, R-Kioski) powered by MongoDB geospatial queries.
- **Crowdsourced Price Reporting:** Users can submit and confirm candy prices (€/kg) with automatic deduplication.
- **AI Receipt & Shelf-Tag Scanner:** Uses Google Gemini Vision API to extract price-per-kg values directly from photos.
- **Leaderboard:** Highlights the best active local and nationwide deals.
- **Admin Dashboard (`/?admin=1`):** Protected moderation panel for adding stores manually, reviewing flagged/hidden locations, and managing active deals.

---

## 🛠️ Tech Stack

- **Frontend:** React, Vite, Tailwind CSS
- **Backend:** Node.js, Express
- **Database:** MongoDB Atlas & Mongoose (geospatial indexing)
- **AI / OCR:** Google Gemini Vision API

---

## 📁 Project Structure

```text
IrtokarkkiTutka/
├── client/                  # React + Vite frontend
│   └── src/
│       └── components/
│           ├── CandyMap.jsx
│           ├── Leaderboard.jsx
│           ├── SubmitModal.jsx
│           └── AdminModal.jsx
├── server/                  # Node.js + Express backend
│   ├── index.js             # Entry point & MongoDB connection
│   ├── routes/
│   │   ├── deals.js         # Public store & deal endpoints
│   │   └── admin.js         # Protected admin moderation endpoints
│   └── .env.example         # Template for environment variables
├── .gitignore
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB Atlas account
- Google Gemini API key (optional, for OCR scanning)

### 1. Clone the repository
```bash
git clone https://github.com/<your-username>/IrtokarkkiTutka.git
cd IrtokarkkiTutka
```

### 2. Configure the backend
```bash
cd server
npm install
cp .env.example .env
```

Fill in your real values inside `server/.env`:
- `MONGODB_URI` — Your MongoDB Atlas connection string
- `GEMINI_API_KEY` — Your Gemini API key
- `ADMIN_SECRET` — Any password you choose for the admin panel

Start the server:
```bash
node index.js
```
The API will run at `http://localhost:5000` (health check: `http://localhost:5000/api/health`).

### 3. Configure the frontend
Open a second terminal:
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. Access the admin dashboard at `http://localhost:5173/?admin=1`.

---

## 📝 License

Personal portfolio project by **Joona Manninen**.
