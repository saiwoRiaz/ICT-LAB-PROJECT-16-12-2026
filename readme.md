# Campus Find — University Lost & Found Portal

A straightforward, browser-based lost and found notice board designed for university campuses. Students and staff can report missing belongings, list items they've picked up around campus, filter through active posts, and mark items once they've been returned.

Built entirely with vanilla HTML, CSS, and JavaScript—no frameworks, build tools, or backend setup needed.

## Features

- **Post Lost or Found Reports:** Toggle between reporting a lost item or logging a found one, complete with item category, campus location (Main Library, SAC, Cafeteria, Computer Lab, etc.), date, description, and contact info.
- **Live Counters:** Header pills automatically update total, lost, and found item counts as posts are added or removed.
- **Instant Search & Filtering:** Filter the board by status (`All Items`, `Lost`, `Found`, `Resolved / Claimed`), narrow down by category, or search across item titles, locations, descriptions, and student names in real time.
- **Claim & Manage Listings:** Mark items as claimed/returned to move them into the resolved tab, or delete outdated notices directly from the board.
- **Safe Rendering & Responsive Layout:** Escapes user-submitted text before rendering cards to prevent broken markup or XSS, and adapts from a two-column desktop view to a single-column mobile layout.

## Project Structure

```text
├── index.html   # Page layout, report form, and board markup
├── style.css    # Responsive grid layout, status badges, and component styles
└── script.js    # State management, filtering, search, and DOM rendering
