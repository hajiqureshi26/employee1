# Employee Management Frontend

React + Vite employee dashboard.

## Setup

1. Copy `.env.example` to `.env`.
2. Set `VITE_API_BASE_URL` to your Flask API URL.
3. Install and run:

```bash
npm install
npm run dev
```

## API endpoints expected

- `GET /health`
- `GET /employees`
- `GET /employees/:id`
- `POST /employees`
- `PUT /employees/:id`
- `DELETE /employees/:id`

Employee fields: `first_name`, `last_name`, `email`, `department`, `job_title`, `salary`.

## Note

The Flask backend must allow browser requests from the Vite development origin through CORS.
