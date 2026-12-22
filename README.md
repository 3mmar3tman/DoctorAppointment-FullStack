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

Doctor uploads are stored in `backend/uploads` by default, independently of the process working directory. The directory is created automatically for a valid admin upload. Set `UPLOAD_DIR` only when a different local storage directory is required. Cloudinary integration is deferred until production configuration.

## Environment configuration

### Backend

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `PORT` | No | `5000` | Express HTTP port |
| `MONGO_URI` | Yes | None | MongoDB connection string |
| `SECRET_KEY` | Yes | None | JWT signing secret |
| `CORS_ORIGINS` | No | Empty | Comma-separated exact frontend origins in addition to local development origins |
| `TRUST_PROXY_HOPS` | No | `0` | Number of trusted proxy hops; use `1` only behind a known proxy such as Render |
| `UPLOAD_DIR` | No | `backend/uploads` | Optional absolute override for local doctor image storage |

Backend startup validates that required variables are present and that `PORT` is an integer from 1 to 65535. Validation errors name missing variables but do not print their values. Forwarded client IP headers are ignored while proxy trust is `0`; configure the exact hop count only when the backend runs behind a trusted proxy.

### Frontend

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `PORT` | No | `3000` | React development server port |
| `REACT_APP_API_URL` | No | `http://localhost:5000` | Backend origin for API and uploaded-image URLs |

`REACT_APP_API_URL` must be an absolute HTTP or HTTPS URL. Create React App embeds this value at **build time**, so rebuild the frontend after changing it. Do not put secrets in `REACT_APP_*` variables because they are included in the browser bundle.

## Security and administration

### Initial admin provisioning

After configuring the backend database, create the first admin interactively:

```bash
npm --prefix backend run create-admin
```

The CLI hides password input, validates all fields, requires a password of at least 12 characters, hashes it with bcrypt, and refuses to run if an admin or the requested email already exists. It does not run during server startup and does not create a public admin endpoint. The existing-admin check is application-level rather than a distributed lock, so **do not run the provisioning command concurrently**. No real admin is created by the test suite.

### Authentication limits

Registration is limited to 5 requests per IP per hour, and signin to 10 requests per IP per 15 minutes. Excess requests receive HTTP 429. These limits apply only to the two authentication endpoints. Behind Render, set `TRUST_PROXY_HOPS=1` so client IPs are derived from one known proxy hop; do not enable unrestricted proxy trust.

### Browser origins and security headers

The built-in browser allowlist contains `http://localhost:3000` and `http://127.0.0.1:3000`. For a future Vercel deployment, add the exact deployed frontend origin to `CORS_ORIGINS`; multiple origins are comma-separated. Unapproved browser origins receive HTTP 403, and allowed preflight requests receive HTTP 204. Requests without an `Origin` header remain allowed for CLI, health checks, and server-to-server use. Helmet provides HTTP security headers, with a cross-origin resource policy on uploaded images so approved frontends can display them.

### Doctor image uploads

Only authenticated admins can create doctors and upload images. JPEG, PNG, and WebP signatures are verified against the declared MIME type, with a 2 MB file limit and bounded multipart fields. Filenames and extensions are generated on the server, and failed validation or persistence removes newly written files. Existing and new images remain publicly readable at `/uploads/<filename>`. Department image upload remains deferred.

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
