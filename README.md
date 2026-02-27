# MovieFlix - Netflix-Style Streaming Application

A modern, feature-rich streaming application built with React that provides users with a Netflix-like experience for discovering, browsing, and managing their favorite movies and TV shows.

## Application Screenshot

![MovieFlix Application Screenshot](https://imgur.com/a/screenshot.png)

## 📋 Table of Contents

- [Project Overview](#project-overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [Project Structure](#project-structure)
- [Available Scripts](#available-scripts)
- [Usage](#usage)
- [Architecture](#architecture)
- [Contributing](#contributing)
- [License](#license)

## 🎬 Project Overview

MovieFlix is a responsive streaming platform that leverages the Movie Database (TMDB) API to deliver a curated collection of movies and TV shows. The application features an intuitive user interface with smooth animations, personalized watchlists, and comprehensive content discovery tools.

## ✨ Features

- **Dynamic Content Discovery**: Browse trending movies, Netflix Originals, and categorized collections including Action, Comedy, Horror, Romance, and Documentaries
- **Personalized Watchlist**: Add or remove movies to your personal "My List" with persistent localStorage storage
- **Detailed Content Pages**: View comprehensive information about movies and TV shows including descriptions, ratings, and trailers
- **Responsive Navigation**: Seamless navigation between Home, Movies, TV Shows, and My List sections
- **Smooth Animations**: Interactive animations and transitions powered by Framer Motion
- **Search Functionality**: Find specific movies or shows across the entire database
- **Real-time Data**: Fetch and display up-to-date content from TMDB API
- **Error Handling**: Robust error handling and loading states for enhanced user experience

## 🛠 Tech Stack

| Technology | Purpose |
|-----------|---------|
| **React 19** | UI framework and component library |
| **React Router v7** | Client-side routing and navigation |
| **Tailwind CSS 4** | Utility-first CSS framework for styling |
| **Framer Motion** | Animation and motion library |
| **Axios** | HTTP client for API requests |
| **Vite** | Lightning-fast build tool and dev server |
| **TMDB API** | Movie and TV show data source |

## 🚀 Installation

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn package manager

### Setup Instructions

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd my-project
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   Create a `.env.local` file in the project root with the following variables:
   ```
   VITE_TMDB_API_KEY=your_api_key_here
   VITE_TMDB_BASE_URL=https://api.themoviedb.org/3
   VITE_TMDB_IMAGE_BASE_URL=https://image.tmdb.org/t/p/original
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open in browser**
   Navigate to `http://localhost:5173`

## 🔐 Environment Variables

Before running the application, ensure you have the following environment variables configured:

| Variable | Description |
|----------|-------------|
| `VITE_TMDB_API_KEY` | Your TMDB API key (obtain from [themoviedb.org](https://www.themoviedb.org/)) |
| `VITE_TMDB_BASE_URL` | TMDB API base URL |
| `VITE_TMDB_IMAGE_BASE_URL` | TMDB image CDN base URL |

## 📁 Project Structure

```
src/
├── components/          # Reusable React components
│   ├── Banner.jsx       # Hero banner with featured content
│   ├── Footer.jsx       # Application footer
│   ├── MovieCard.jsx    # Individual movie/show card
│   ├── Navbar.jsx       # Navigation bar
│   └── Row.jsx          # Horizontal scrollable content row
├── context/             # React Context for state management
│   └── MyListContext.jsx# Global watchlist context
├── hooks/               # Custom React hooks
│   ├── useFetch.js      # Data fetching logic
│   ├── useMovieTrailer.js # Trailer fetching logic
│   └── useMyList.js     # Watchlist management
├── pages/               # Page components for routing
│   ├── Home.jsx         # Home/dashboard page
│   ├── Movies.jsx       # Movies browsing page
│   ├── TVShows.jsx      # TV shows page
│   ├── MyList.jsx       # User's personal watchlist
│   └── MovieDetail.jsx  # Individual movie details page
├── utils/               # Utility functions and constants
│   ├── constants.js     # App constants and helpers
│   └── requests.js      # API endpoint configurations
├── assets/              # Static assets (images, icons)
├── App.jsx              # Root component with routing
├── main.jsx             # Application entry point
├── App.css              # Global styles
└── index.css            # Base styles
```

## 📝 Available Scripts

### Development
```bash
npm run dev
```
Starts the Vite development server with hot module replacement (HMR).

### Production Build
```bash
npm run build
```
Creates an optimized production build in the `dist/` directory.

### Preview Production Build
```bash
npm run preview
```
Previews the production build locally.

### Linting
```bash
npm run lint
```
Runs ESLint to check code quality and consistency.

## 💡 Usage

### Browsing Content
- Navigate through different categories using the main navigation
- Hover over movie cards to see additional details
- Click on any movie to view comprehensive details and trailers

### Managing Your List
- Click the "+" button on any movie card to add it to your watchlist
- Access your personalized list from the "My List" navigation item
- Your list persists across browser sessions using localStorage

### Viewing Trailers
- Open a movie's detail page to watch its official trailer
- Trailers are fetched on-demand from the TMDB API

## 🏗 Architecture

### State Management
The application uses **React Context API** for global state management, specifically for the My List feature. This provides:
- Centralized watchlist management
- Easy access from any component
- Reduced prop drilling

### Custom Hooks
- **useFetch**: Abstracts API data fetching logic with loading and error states
- **useMyList**: Manages watchlist persistence with localStorage
- **useMovieTrailer**: Handles trailer content retrieval

### API Integration
All TMDB API endpoints are centralized in `requests.js` for maintainability and consistency. The application uses Axios for HTTP requests with automatic error handling.

### Styling
Tailwind CSS is used for responsive, utility-first styling with a dark theme matching Netflix's design language.

## 🤝 Contributing

Contributions are welcome! Please follow these guidelines:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is open source and available under the MIT License. See the LICENSE file for more details.

## 🎓 Developed By

Built with ❤️ as a professional streaming platform demonstration.

---

For more information about the TMDB API, visit [themoviedb.org/settings/api](https://www.themoviedb.org/settings/api)
