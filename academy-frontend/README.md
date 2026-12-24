# Al Fatima Academy: Frontend

React (Vite) + React Router. Talks to `academy-backend`.

1. Start the backend (`npm run dev` there, port 5000)
2. `npm install`, then `npm run dev` (http://localhost:5173, `/api` is proxied)

It is an installable app (PWA): in production builds, phones offer "Add to Home screen".
Push notifications need the VAPID keys in the backend `.env`.

Production: set `VITE_API_URL` to your API URL and set `CLIENT_URL` in the backend to your site URL.
Host the `dist` folder with a rewrite of all paths to `index.html` (Vercel and Netlify need a one-line rule for this).
