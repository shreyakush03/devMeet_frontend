# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Local setup

1. `npm install`
2. Copy `.env.example` to `.env`. `VITE_BACKEND_API_URL` is the backend address (when empty: `http://localhost:7777` on localhost, `/api` elsewhere). `VITE_GOOGLE_CLIENT_ID` turns on "Continue with Google" (hidden when empty); add the frontend's origin to that client's authorised JavaScript origins in Google Cloud.
3. `npm run dev`. Restart it after changing `.env`.

## Put it online

The backend builds and serves this site, so both share one address. The steps are in `DEPLOY.md` in the
backend repository. After a push to `main` here, click **Manual Deploy** on Render to publish it.
