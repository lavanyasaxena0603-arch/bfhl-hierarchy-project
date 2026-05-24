# Smart Hiring Assistant

## Backend Guide

A Node.js Express backend with a `POST /bfhl` endpoint.

### Run locally

```bash
npm install
npm start
```

Backend runs on `http://localhost:3000`.

## Frontend Guide

A simple static frontend in `frontend/index.html`.

### Usage

Open `frontend/index.html` in a browser or deploy to a static host.

Enter comma-separated edges like:

```
A->B, A->C, B->D
```

Click Submit to call the backend and display the JSON response.

## Notes

- CORS enabled in backend
- No database
- No login
- Simple beginner-friendly UI
