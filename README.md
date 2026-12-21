# Doctor Appointment Full Stack

A MERN doctor appointment booking prototype with a React frontend, Express API, MongoDB/Mongoose models, JWT authentication, and local image uploads.

## Technology stack

- **Backend:** Node.js, Express 5, Mongoose, JWT, bcrypt, Multer
- **Frontend:** React 19, React Router, Tailwind CSS 3, Create React App
- **Database:** MongoDB

## Prerequisites

- Node.js **20 or newer**
- npm **10 or newer**
- A local or remote MongoDB instance

The supported runtime ranges are also declared in `backend/package.json` and `frontend/package.json`.

## Project structure

```text
.
├── backend/                  # Express API, models, routes, and tests
└── frontend/                 # React application
```

## Initial setup

Install the exact dependency versions from the existing lockfiles:

```bash
npm --prefix backend ci
npm --prefix frontend ci
```

Create local environment files from the safe examples:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

On Windows PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

Update `backend/.env` with your own MongoDB connection string and JWT secret. Never commit real credentials. The example files contain placeholders only.

The existing upload implementation expects an `uploads` directory in the backend working directory. Create it locally if it does not exist:

```bash
mkdir backend/uploads
```

## Environment configuration

### Backend

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `PORT` | No | `5000` | Express HTTP port |
| `MONGO_URI` | Yes | None | MongoDB connection string |
| `SECRET_KEY` | Yes | None | JWT signing secret |

Backend startup validates that required variables are present and that `PORT` is an integer from 1 to 65535. Validation errors name missing variables but do not print their values.

### Frontend

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `PORT` | No | `3000` | React development server port |
| `REACT_APP_API_URL` | No | `http://localhost:5000` | Backend origin for API and uploaded-image URLs |

`REACT_APP_API_URL` must be an absolute HTTP or HTTPS URL. Create React App embeds this value at **build time**, so rebuild the frontend after changing it. Do not put secrets in `REACT_APP_*` variables because they are included in the browser bundle.

## Development

Start the backend on port 5000:

```bash
npm --prefix backend run dev
```

In a second terminal, start the frontend on port 3000:

```bash
npm --prefix frontend run dev
```

Open `http://localhost:3000`. The frontend uses `http://localhost:5000` as its local API fallback, matching the backend default.

`npm start` in the frontend directory remains an alias for the development server.

## Production

Start the backend without Nodemon:

```bash
npm --prefix backend start
```

Build the frontend for production:

```bash
npm --prefix frontend run build
```

The optimized output is written to `frontend/build`. Serve that directory with a static web host or reverse proxy. Configure the production `REACT_APP_API_URL` before building, use HTTPS for both sites, and configure an SPA fallback to `index.html` so direct React Router URLs work.

## Tests

Run backend smoke tests:

```bash
npm --prefix backend test
```

The backend tests use Node's built-in test runner and an ephemeral HTTP port. They do not require MongoDB or real credentials. To watch backend tests during development:

```bash
npm --prefix backend run test:watch
```

Run frontend tests once, without watch mode:

```bash
npm --prefix frontend run test:ci
```

Run the frontend test watcher interactively:

```bash
npm --prefix frontend test
```

## Styling build

Tailwind CSS and Autoprefixer are configured in `frontend/postcss.config.js`. Tailwind scans the files declared in `frontend/tailwind.config.js`, and the frontend production build verifies that the CSS pipeline compiles successfully.
