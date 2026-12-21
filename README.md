# SoundForge

> A React music-streaming SPA with a custom audio player, built as a study project in 2020.

[![React](https://img.shields.io/badge/React-16.13-61dafb?logo=react&logoColor=white)](https://reactjs.org/)
[![Create React App](https://img.shields.io/badge/Create%20React%20App-3.4.1-09d3ac?logo=createreactapp&logoColor=white)](https://create-react-app.dev/)
[![SASS](https://img.shields.io/badge/SASS-node--sass%204-cd6799?logo=sass&logoColor=white)](https://sass-lang.com/)
[![Status](https://img.shields.io/badge/status-archived-lightgrey)](#archive-notice)

> **Archive notice**
> This repository is archived and no longer maintained. It is an educational project from 2020
> and is published for reference only. The backend (REST API) is **not** part of this repository,
> so the app cannot be used end-to-end without an external API implementation.

## Screenshots

| Home feed | Profile | Sign in |
| :---: | :---: | :---: |
| [![Home feed with track grid and audio player](docs/screenshots/home.JPG)](docs/screenshots/home.JPG) | [![User profile with tabs](docs/screenshots/profile.JPG)](docs/screenshots/profile.JPG) | [![Sign in screen](docs/screenshots/login.JPG)](docs/screenshots/login.JPG) |

## Features

- **Authentication** — sign-up and sign-in forms with client-side validation; the API token is
  stored in a cookie (`apiToken`) via `react-cookie`.
- **Route guard** — `App` redirects to `/login` when no token is present.
- **Home feed** — grid of tracks loaded from the API, with loading state and a preloader.
- **Sections** — top tracks, recommendations, popular/new songs, favorites and a random track.
- **User profile** — profile header plus tabbed sections: tracks, albums, information, settings and
  "add song".
- **Audio player** — custom player on top of the HTML5 `<audio>` element: play/pause, previous/next,
  seek bar, volume and mute, repeat/shuffle/sequential playback modes.
- **404 page** — a styled `NotFound` screen (see [Known limitations](#known-limitations)).

## Technologies

| Layer | Technology | Version |
| --- | --- | --- |
| UI library | [React](https://reactjs.org/) | 16.13.1 |
| Tooling | [Create React App](https://create-react-app.dev/) (`react-scripts`) | 3.4.1 |
| Routing | [react-router](https://reactrouter.com/) / `react-router-dom` | 5.1.2 / 5.2.0 |
| HTTP client | [axios](https://github.com/axios/axios) | 0.19.2 |
| Cookies | [react-cookie](https://github.com/reactivestack/cookies) | 4.0.3 |
| Props validation | [prop-types](https://github.com/facebook/prop-types) | 15.7.2 |
| Styles | [SASS](https://sass-lang.com/) (`node-sass`) | 4.14.1 |
| Icons | [Font Awesome 5](https://fontawesome.com/) via CDN kit | — |
| Fonts | [Roboto](https://fonts.google.com/specimen/Roboto) (Google Fonts) | — |
| Mock data | [json-server](https://github.com/typicode/json-server) + `src/posts.json` | 0.16.1 |

Unused dependencies are also present in `package.json` (`history`, `react-axios`,
`react-responsive-music-player`); the player is implemented from scratch.

## Architecture

### Project structure

```text
soundforge/
├── public/
│   ├── audio/                  # Demo audio files (audio.mp3, audio2.mp3, audio3.mp3)
│   ├── bom/                    # Demo cover images used by mock sections
│   ├── index.html              # HTML shell, Font Awesome kit, Roboto font
│   └── manifest.json           # PWA manifest
├── src/
│   ├── Components/
│   │   ├── Auth/               # LogIn.jsx, SignUp.jsx
│   │   ├── Header/             # ProfileHeader.jsx (avatar + user name)
│   │   ├── LeftSideBar/        # Statistic.jsx (hard-coded counters)
│   │   ├── Main/
│   │   │   ├── Profile/        # Profile header, tracks, albums, info, settings, add-song
│   │   │   ├── Content.jsx     # Home feed
│   │   │   ├── TopSongs.jsx    # API-driven track grid
│   │   │   ├── Recommend.jsx   # Static demo section
│   │   │   ├── NewSongs.jsx    # Static demo section
│   │   │   ├── FavoriteSongs.jsx
│   │   │   ├── RandomSong.jsx
│   │   │   └── Profile.jsx
│   │   ├── Header.jsx          # Top bar: logo, search, profile
│   │   ├── LeftSideBar.jsx     # Navigation menu + statistics
│   │   ├── RightSideBar.jsx    # Playlists sidebar
│   │   ├── Player.jsx          # Audio player
│   │   ├── Songs.jsx           # Single track card (like/play actions)
│   │   ├── Preloader.jsx
│   │   ├── NotFound.jsx        # 404 screen
│   │   └── Home.jsx            # Authenticated layout + data loading
│   ├── sass/                   # App.sass (all styles), _vars.sass
│   ├── services/               # contentService.js (json-server client)
│   ├── utils/API.js            # Axios instance (baseURL: http://backend/api)
│   ├── img/                    # SVG icons and demo images
│   ├── posts.json              # Mock track collection
│   ├── App.js                  # Root routes + cookie guard
│   └── index.js                # Entry point, CookiesProvider
├── docs/screenshots/           # README screenshots
└── package.json
```

### Component and data flow

```text
index.js
  └── CookiesProvider
        └── App                      routes: /, /login, /signup
              │                      cookie guard → redirect to /login
              ├── LogIn / SignUp     POST /user/login, POST /user/register
              └── Home               loads user + songs, keeps app state
                    ├── Header       → ProfileHeader
                    ├── LeftSideBar  → Statistic
                    ├── <Switch>     main routed content
                    │     ├── Content        (home feed)
                    │     ├── Profile        → ProfileTracks / Albums / Info / Settings / AddSong
                    │     ├── TopSongs       (GET /posts/music)
                    │     ├── Recommend / NewSongs / FavoriteSongs
                    │     └── RandomSong
                    ├── RightSideBar playlists
                    └── Player       HTML5 <audio> + custom controls
```

`Home` is the only stateful container for shared data: it fetches the current user and the song
list on mount, passes them down as props, and receives the selected track id back from `Songs`
(`onCurentSong`). `Player` reads the playlist from props and looks up the active track by id.
State management is therefore local component state plus prop drilling — no Redux or Context.

### Routes

| Path | Component | Notes |
| --- | --- | --- |
| `/` | `Home` → `Content` | Home feed; redirects to `/login` without a token |
| `/login` | `LogIn` | Sets the `apiToken` cookie on success |
| `/signup` | `SignUp` | Client-side password validation |
| `/profile` | `Profile` | Nested routes below |
| `/profile/tracks` | `ProfileTracks` | |
| `/profile/albums` | `ProfileAlbums` | |
| `/profile/info` | `ProfileInfo` | |
| `/profile/settings` | `ProfileSettings` | |
| `/profile/add-song` | `ProfileAddSong` | |
| `/top-tracks` | `TopSongs` | API-driven |
| `/recommendations` | `Recommend` | Static demo content |
| `/new-songs` | `NewSongs` | Static demo content |
| `/favorite` | `FavoriteSongs` | Static demo content |
| `/random-track` | `RandomSong` | Reuses the shared song list |

### API contract

The Axios instance in `src/utils/API.js` uses `REACT_APP_API_URL` if set, otherwise
`http://localhost:4000/api` (the bundled mock server). The expected endpoints are:

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/user/login` | Sign in; returns the API token |
| `POST` | `/user/register` | Sign up |
| `POST` | `/user/get` | Current user profile (token in the body) |
| `POST` | `/songs/all` | All songs for the feed (token in the body) |
| `GET` | `/posts/music` | Track grid for top tracks / profile tracks |

`src/services/contentService.js` is an alternative client that points at `http://localhost:3000`
and fetches `/posts/` — compatible with `json-server src/posts.json`. Note that plain json-server
does not implement `/posts/music` or the `/user/*` endpoints; those require a custom backend.
Several requests and UI actions (likes, playlists, favorites) are commented out in the source and
currently exist as UI-only stubs.

### Styling

All styles live in a single `src/sass/App.sass` (~860 lines) with variables in `_vars.sass`
(accent `#f23005`, dark background `#0a0a0a`). Class names follow a BEM-like convention
(`player__control-btn`, `content-list__item`). The layout is a three-column grid
(sidebar / content / playlists) with a fixed player at the bottom; the theme is dark and
desktop-oriented.

## Getting started

### Prerequisites

- **Node.js 12–14** is recommended. The project pins `node-sass@4.14`, which does not build on
  modern Node.js versions (Node 18+), so `npm install` may fail on a current setup.
- A backend implementing the [API contract](#api-contract), or a mock server.

### Install and run

```bash
npm install
npm start          # http://localhost:3000
```

Other CRA scripts:

```bash
npm run build      # production build in ./build
npm test           # CRA test runner (no tests are included)
```

### Mock API (for local sign-in)

The repository includes a small zero-dependency mock server that implements the auth and data
endpoints described above:

```bash
npm run mock       # http://localhost:4000/api
npm start          # http://localhost:3000 (in a second terminal)
```

`src/utils/API.js` points to `http://localhost:4000/api` by default; override it with the
`REACT_APP_API_URL` environment variable if needed.

Mock accounts (also listed in `mock/db.json`):

| Email | Password |
| --- | --- |
| `user@example.com` | `password123` |
| `maria@example.com` | `password123` |

The mock supports `POST /user/login`, `POST /user/register`, `POST /user/get`, `POST /songs/all`
and `GET /posts/music`; data lives in `mock/db.json` (new registrations are kept in memory).

To serve the mock track collection with json-server instead:

```bash
npx json-server --watch src/posts.json --port 3001
```

Then point `contentService` at that port, or adapt `utils/API.js` to your own backend.

## Known limitations

- No real backend in the repository; `http://localhost:4000/api` is served by the bundled mock server (`npm run mock`).
- Hard-coded `http://localhost:3000` URLs for demo images in some sections.
- Static mock content in recommendations, new songs, favorites and the playlists sidebar.
- Like/favorite/playlist actions are UI stubs; corresponding API calls are commented out.
- Search input in the header is not wired to any logic.
- `NotFound` exists but is not registered in the router.
- No tests, no CI, no license file.
- Dependencies are from 2020 and include known-vulnerable versions.

## License

No license is specified. The source is published for educational and reference purposes only.
