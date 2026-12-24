# Al Fatima Academy: Backend (Step 1)

1. `npm install`
2. Copy `.env.example` to `.env` and set `MONGO_URI`, `JWT_SECRET`, admin email and password
3. `npm run seed` (creates the 3 courses and your admin account)
4. `npm run dev`

Log in: `POST /api/auth/login` with `{email, password}`. Send `Authorization: Bearer <token>` after that.

| Area | Endpoints | Who |
|---|---|---|
| Auth | `POST /api/auth/login`, `GET /me`, `POST /change-password` | all |
| Users | `GET/POST /api/users`, `PATCH /:id`, `PATCH /:id/active` | admin |
| Courses | `GET /api/courses` (public), `POST`, `PATCH /:id` | admin writes |
| Batches | `GET /api/batches` (scoped by role), `POST`, `PATCH /:id` | admin writes |
| Fees | `GET /api/fees`, `POST /generate {month}`, `PATCH /:id/pay` | admin; students read own |
| Attendance | `PUT /api/attendance`, `GET /api/attendance` | teacher marks own batch |
| Admissions | `POST /api/admissions` (public), `GET`, `PATCH /:id` | admin reads |
| Dashboard | `GET /api/dashboard/admin` | admin |
| Batch students | `GET /api/batches/:id/students`, `PATCH /api/batches/:id/students/:sid/progress` | admin, teacher (own batch) |
| Student home | `GET /api/dashboard/student` | student |
| Homework | `GET/POST /api/homework`, `DELETE /:id`, `GET /:id/submissions` | teacher (own batch), admin; students read own batch |
| Recitations | `POST /api/homework/:id/submissions` (audio upload), `GET /api/submissions/:id/audio`, `PATCH /:id/review` | student submits; teacher reviews |

Recordings are saved in `uploads/` (10 MB max) and are only served to the student, their teacher and admin. On a host with a temporary disk, move this to S3 or Cloudinary.
| Payments | `POST /api/fees/:id/order`, `POST /api/fees/verify`, `POST /api/webhooks/razorpay` | student pays; webhook from Razorpay |
| Reminders | `POST /api/fees/remind {month}` | admin |

Razorpay webhook: in the Razorpay dashboard add `https://YOUR-API/api/webhooks/razorpay`, event `payment.captured`, and put the secret you choose in `RAZORPAY_WEBHOOK_SECRET`.
Emails go out for payment receipts, fee reminders and homework feedback once SMTP is set.
| Recordings | `GET/POST /api/recordings`, `DELETE /:id` | teacher (own batch) and admin add; students see their batch only |
| Daily log | `POST /api/hifz`, `GET /api/hifz?student=` | teacher/admin write; student, parent, teacher read |
| Reports | `GET /api/reports/student/:id?month=`, `POST /api/reports/send {month}` | PDF download; admin emails all |
| Quizzes | `GET/POST /api/quizzes`, `POST /:id/attempt`, `GET /attempts/mine`, `GET /attempts/:id/certificate` | teacher creates; student takes |
| Parents | `GET /api/dashboard/parent`; admin creates a parent user with `children: [studentIds]` | parent |
| Push | `GET /api/push/key`, `POST /api/push/subscribe` | logged-in users |

The class-reminder scheduler runs inside the server process, so the server must stay awake (free hosts that sleep will miss reminders).

## Testing with one email
Several accounts can share one email (for example siblings, or your own test accounts). When you log in, the password picks the account; if more than one matches, you choose which to open.
`npm run demo` (after `npm run seed`) creates a teacher, two students, a parent, a batch, homework, a quiz, a recording, attendance and fees, all on `DEMO_EMAIL`.
