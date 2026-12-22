# ClinicCare

## Local development

Requires Node.js 22 or newer and npm.

```sh
npm run setup
cp frontend/.env.example frontend/.env.local
cp backend/.env.example backend/.env
npm run dev
```

The frontend is served on port 5173 and the API on port 5000. The example frontend
configuration enables mock data, so Firebase credentials are not required for
the demo. To use Firebase, configure the `VITE_FIREBASE_*` values and backend
credentials in the respective environment files.

Use `npm test` for linting and backend tests, and `npm run build` to create the
production frontend bundle in `frontend/dist`.

## Continuous integration

GitHub Actions runs on pushes, pull requests, or manual dispatch. It installs
the locked dependencies, runs lint and backend tests, builds the frontend, and
starts the built-in frontend server as a smoke check.
