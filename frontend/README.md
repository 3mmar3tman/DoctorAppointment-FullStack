# Doctor Appointment Frontend

React frontend for the Doctor Appointment application. See the repository root `README.md` for full-stack setup and backend configuration.

## Requirements

- Node.js 20 or newer
- npm 10 or newer
- The backend API, normally running on port 5000

## Setup

From the repository root:

```bash
npm --prefix frontend ci
cp frontend/.env.example frontend/.env
```

The default frontend port is 3000 and the default API URL is `http://localhost:5000`.

`REACT_APP_API_URL` is embedded in the browser bundle at build time. It must be an absolute HTTP(S) URL and must not contain credentials or other secrets.

## Commands

Run these commands from `frontend`, or prefix them with `npm --prefix frontend` from the repository root.

```bash
npm run dev       # Development server
npm start         # Same development server
npm test          # Interactive test watcher
npm run test:ci   # Run tests once
npm run build     # Production build in build/
```

## Styling

- Tailwind CSS content scanning: `tailwind.config.js`
- Tailwind and Autoprefixer pipeline: `postcss.config.js`
- Global styles and carousel imports: `src/index.css`

## Production hosting

Set `REACT_APP_API_URL` to the deployed backend origin before running `npm run build`. Serve the generated `build` directory over HTTPS and configure the host to rewrite unknown application routes to `index.html` for React Router.
