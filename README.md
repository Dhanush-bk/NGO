# GO.help

GO.help is a full-stack web app that connects NGOs with nearby volunteers using role-based access, geofencing, and in-app notifications.

## Stack

- Frontend: React + Tailwind CSS
- Backend: Node.js + Express
- Database: MongoDB via Mongoose, with an in-memory fallback if Mongo is unavailable
- Authentication: JWT
- Location: Browser Geolocation API + Haversine distance filtering

## Features

- Separate NGO and Volunteer signup/login flow
- Role-based dashboards and access control
- NGO request creation and applicant management
- Volunteer request feed filtered by category and skills
- 5 km geofencing for NGO request discovery and notifications
- In-app notifications for nearby posts and application updates
- Volunteer posting cap of 2 posts per rolling 7 days

## Run Locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the example environment file and set your values:

   ```bash
   copy .env.example .env
   ```

3. Start the app:

   ```bash
   npm run dev
   ```

4. Open the client at `http://localhost:5173`.

The API runs on `http://localhost:4000` during development.

## MongoDB

Set `MONGO_URI` in `.env` to persist users, requests, and notifications in MongoDB. If MongoDB is not available, the server falls back to an in-memory store so the app still runs for local demo purposes.

