# Jules

Jules is a full-stack AI chat application with account registration, email/password and Google sign-in, persistent conversations, and profile image management. The frontend is a React single-page application; the API is an Express service backed by MongoDB.

## Features

- Register and sign in with email/password or Google OAuth
- Refresh-token sessions using an HTTP-only cookie
- Stream AI responses and save conversations to MongoDB
- Rename, pin, search, and delete conversations in the chat interface
- Use a Google profile photo or upload/remove a custom profile image
- Adjust theme, typography, transcript width, and accessibility preferences
- Enforce per-user and global daily AI usage limits

## Technology

- **Client:** React 18, Vite, Redux Toolkit, React Router, Axios
- **Server:** Node.js 20+, Express, Mongoose, Passport
- **Database:** MongoDB
- **AI:** Groq through LangChain
- **Profile image storage:** ImageKit

## Requirements

- Node.js 20 or newer and npm
- MongoDB, either local or hosted
- A Groq API key
- Google OAuth client credentials (for Google sign-in)
- An ImageKit private key (for profile image uploads)

## Local development

### 1. Configure the API

Copy `server/.env.example` to `server/.env`, then fill in the values described below. Keep `.env` files and credentials private.

For local development, use:

```dotenv
GOOGLE_CALLBACK_URL=http://localhost:3000/api/v1/auth/google/callback
CLIENT_URL=http://localhost:5173
```

In the Google Cloud OAuth client, add `http://localhost:3000/api/v1/auth/google/callback` as an authorized redirect URI. Configure the OAuth consent screen and add test users if the app is in testing mode.

### 2. Install and start the API

```sh
cd server
npm ci
npm run dev
```

The API listens on `http://localhost:3000`. It connects to MongoDB before accepting requests.

### 3. Install and start the client

In a second terminal:

```sh
cd client
npm ci
npm run dev
```

Open `http://localhost:5173`. Vite forwards `/api` requests to the local API at `http://127.0.0.1:3000`.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `ACCESS_TOKEN_SECRET` | Yes | Secret for signing access tokens; at least 32 characters |
| `REFRESH_TOKEN_SECRET` | Yes | Different secret for refresh tokens; at least 32 characters |
| `GROQ_API_KEY` | Yes | API key used for AI responses |
| `GOOGLE_CLIENT_ID` | Yes | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Yes | Google OAuth client secret |
| `GOOGLE_CALLBACK_URL` | Yes | OAuth callback URL registered with Google |
| `IMAGEKIT_PRIVATE_KEY` | Yes | ImageKit private key used by the server for profile uploads |
| `CLIENT_URL` | No | Frontend origin for OAuth redirects; defaults to `http://localhost:3000` |
| `NODE_ENV` | No | Runtime mode; defaults to `development` |
| `PORT` | No | API port; defaults to `3000` |
| `AI_MAX_OUTPUT_TOKENS` | No | Maximum generated output tokens; defaults to `1200` |
| `USER_DAILY_REQUEST_LIMIT` | No | Per-user daily request limit; defaults to `25` |
| `USER_DAILY_TOKEN_LIMIT` | No | Per-user daily estimated token limit; defaults to `25000` |
| `GLOBAL_DAILY_TOKEN_LIMIT` | No | Global daily estimated token limit; defaults to `1000000` |

Never expose private API keys in client-side environment variables or commit populated `.env` files.

## API

All API routes use the `/api/v1` prefix. Authenticated routes require `Authorization: Bearer <accessToken>`, except refresh/logout, which use the HTTP-only refresh cookie. Successful JSON responses use `{ "success": true, "message": "...", "data": ... }`; errors use `{ "success": false, "message": "...", "errors": [...] }`.

### Authentication and profile

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/v1/auth/register` | Register with `name`, `email`, and `password`; returns a session |
| POST | `/api/v1/auth/login` | Sign in with `email` and `password`; returns a session |
| GET | `/api/v1/auth/google` | Begin Google OAuth sign-in |
| GET | `/api/v1/auth/google/callback` | Google OAuth callback |
| POST | `/api/v1/auth/refresh` | Rotate the refresh cookie and return a new session |
| POST | `/api/v1/auth/logout` | Revoke the current refresh token and clear the cookie |
| GET | `/api/v1/auth/me` | Get the authenticated user's public profile |
| POST | `/api/v1/auth/uploadImage` | Upload one profile image as multipart field `image` (maximum 1 MB) |
| DELETE | `/api/v1/auth/uploadImage` | Remove the uploaded profile image |

Registration passwords must be at least 8 characters and contain a letter and a number. The profile image is stored in ImageKit; Google profile photos are used when no custom image is set.

Example registration request:

```json
{
  "name": "Alex Morgan",
  "email": "alex@example.com",
  "password": "securepass1"
}
```

### Conversations

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/v1/conversation` | Send `content` and optionally a conversation ID in `conversation`; streams the response as server-sent events |
| POST | `/api/v1/conversation/preview` | Stream a preview response from a `messages` array |
| GET | `/api/v1/conversation` | List the authenticated user's conversations |
| GET | `/api/v1/conversation/messages/:conversationId` | Get messages for a conversation |
| DELETE | `/api/v1/conversation/delete/conversation/:conversationId` | Delete a conversation and its messages |

Preview requests accept one or three alternating user/assistant messages and must end with a user message. AI endpoints may return usage-limit or upstream-provider errors.

## Scripts

Run each command from its corresponding `client/` or `server/` directory.

| Project | Command | Purpose |
| --- | --- | --- |
| Client | `npm run dev` | Start the Vite development server |
| Client | `npm run build` | Create the production client bundle |
| Client | `npm run preview` | Preview the production bundle locally |
| Server | `npm run dev` | Start the API with Node watch mode |
| Server | `npm start` | Start the API |
| Server | `npm run check` | Run ESLint on server source |

## Project layout

```text
client/
  src/
    app/                 Redux store, preferences, and theme
    features/
      auth/              Authentication API, state, hooks, and UI
      conversation/      Chat API, state, hooks, and UI
      legal/             Privacy policy pages
server/
  src/
    config/              Environment, database, Passport, and upload setup
    controller/          HTTP request handlers
    DAO/                 Database access
    middleware/          Authentication, validation, and error handling
    models/              Mongoose schemas
    routes/              API route definitions
    services/            AI and image-storage integrations
    validators/          Request validation
```

Conversation data and account/profile information are stored by the API. Interface preferences, chat display options, and display-name overrides are stored in the browser.

## Deployment

`vercel.json` configures the client and Express API as Vercel services. Configure all required server environment variables in the deployment environment. Set `CLIENT_URL` to the deployed frontend origin, and register the corresponding public `/api/v1/auth/google/callback` URL in the Google OAuth client. Confirm that MongoDB and ImageKit are reachable from the deployed API.

## Troubleshooting

- **API does not start:** Check MongoDB connectivity and verify all required values in `server/.env`.
- **Google sign-in fails:** Ensure the Google client ID/secret are correct and the callback URL exactly matches the URL registered with Google.
- **Image upload fails:** Set `IMAGEKIT_PRIVATE_KEY`, sign in before uploading, and use an image no larger than 1 MB.
- **Client cannot reach the API:** Run the API on port `3000` or update the Vite proxy in `client/vite.config.js`.
