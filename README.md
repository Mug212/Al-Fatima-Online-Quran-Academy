# Al Fatima Online Quran Academy

A full learning platform for an online Quran academy. Admins run the academy, teachers manage their batches, and students and parents follow progress, pay fees and hand in recited homework, all from one site.

## What it does

- **Four dashboards:** admin, teacher, student and parent, each seeing only what they should
- **Courses and batches:** admins create courses, open batches and assign teachers and students
- **Attendance and Hifz progress:** teachers mark attendance and log memorisation progress for each student
- **Recorded homework:** students upload their recitation as audio, and teachers listen and send feedback
- **Quizzes** with attempts and scores
- **Fees:** monthly fees are generated automatically, students pay online with Razorpay, and receipts and reminders go out by email
- **Admissions:** a public form for new students
- **Push notifications** in the browser, and the interface comes in English, Urdu and Hindi

## Built with

- **Frontend:** React, React Router, Vite
- **Backend:** Node.js, Express, MongoDB with Mongoose
- **Security:** JWT login with role checks, bcrypt, Helmet, rate limiting, Zod validation
- **Other:** Razorpay payments and webhooks, Nodemailer, PDFKit, Web Push, Multer for audio uploads

## Run it locally

You need [Node.js](https://nodejs.org) 18 or newer and MongoDB (local or Atlas).

```sh
git clone https://github.com/Mug212/Al-Fatima-Online-Quran-Academy.git
cd Al-Fatima-Online-Quran-Academy/academy-backend
cp .env.example .env   # set MONGO_URI, JWT_SECRET and your admin login
npm install
npm run seed
npm run dev
```

In a second terminal:

```sh
cd academy-frontend
npm install
npm run dev
```

The full list of API endpoints is in [academy-backend/README.md](academy-backend/README.md).
