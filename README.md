<div align="center">
  <br />
  <h1>TASKFLOW<span style="color: #DFE104;">.</span></h1>
  <p><strong>A Kinetic, High-Performance Task Manager</strong></p>
  <p>
    Built with pure Vanilla ES6+ and a custom CSS Design System.<br />
    No frameworks. No dependencies. No build steps.
  </p>
</div>

<br />

## ✨ Features

- **Brutalist Aesthetic:** High-contrast typography, electric yellow accents, and sharp edges.
- **Fluid Micro-Interactions:** Staggered reveals, parallax scrolling, bounce animations, and a 100% completion confetti burst.
- **Client-Side Auth:** Fully simulated, session-persistent authentication system.
- **Local Storage Engine:** Blazing fast state management directly in the browser.
- **Responsive Design:** Optimized for mobile, tablet, and desktop without using external libraries.
- **Dark/Light Mode:** Seamless theme switching with persistent preferences.

---

## 🏗️ Architecture

TaskFlow uses a modular, vanilla JavaScript architecture, heavily leveraging modern browser APIs for state and UI management.

```mermaid
graph TD
    %% Styling
    classDef default fill:#09090B,stroke:#3F3F46,stroke-width:2px,color:#FAFAFA;
    classDef highlight fill:#DFE104,stroke:#DFE104,stroke-width:2px,color:#000000,font-weight:bold;
    classDef storage fill:#27272A,stroke:#3F3F46,stroke-width:2px,color:#FAFAFA,stroke-dasharray: 5 5;

    %% Nodes
    A[index.html<br/>Landing Page] --> B[signup.html / signin.html<br/>Auth Pages]
    B --> C[app.html<br/>Task Manager]
    
    subgraph "Core Logic (Vanilla JS)"
        L[landing.js<br/>Scroll & Animations]
        Auth[auth.js<br/>Session Manager]
        App[app.js<br/>Task & State Manager]
    end

    subgraph "Local Storage"
        DB1[(Users DB)]:::storage
        DB2[(Session Token)]:::storage
        DB3[(Task List)]:::storage
        DB4[(Theme Prefs)]:::storage
    end

    %% Connections
    A -.-> L
    B -.-> Auth
    C -.-> Auth
    C -.-> App

    Auth ==>|CRUD| DB1
    Auth ==>|Set/Check| DB2
    App ==>|CRUD| DB3
    App ==>|Toggle| DB4
```

---

## 🛠️ Technology Stack

TaskFlow is intentionally built without heavy frameworks to maximize performance and maintainability.

| Technology | Purpose |
| :--- | :--- |
| **HTML5** | Semantic structure and accessible forms. |
| **CSS3** | Custom design system using CSS Variables, Flexbox, CSS Grid, and native `@keyframes`. |
| **JavaScript (ES6+)** | State management, DOM manipulation, `IntersectionObserver` for animations, and `localStorage` API. |

---

## 🚀 Getting Started

Since TaskFlow uses zero dependencies or build tools, running it is incredibly simple.

1. **Clone the repository:**
   ```bash
   git clone https://github.com/BAJI-761/TASKFLOW.git
   ```
2. **Navigate to the directory:**
   ```bash
   cd TASKFLOW
   ```
3. **Open `index.html` in any modern web browser.**
   _Tip: For the best experience, you can serve it via a local development server like `npx serve` or VS Code Live Server._

---

## ⌨️ Keyboard Shortcuts

Power users can navigate TaskFlow entirely via keyboard on the main application page:

- <kbd>N</kbd> - Focus input to create a new task
- <kbd>/</kbd> - Focus the search bar
- <kbd>Ctrl</kbd> + <kbd>Z</kbd> - Undo task deletion
- <kbd>Double-Click</kbd> - Inline edit task text
- <kbd>Enter</kbd> - Save task / Submit form
- <kbd>Esc</kbd> - Cancel edit / Clear search

---

## 🎨 Design System

The custom CSS architecture uses CSS variables mapped to functional roles to ensure consistency and facilitate theming:

```css
:root {
  --bg: #09090B;          /* Pure Dark Background */
  --fg: #FAFAFA;          /* Off-White Text */
  --accent: #DFE104;      /* Electric Yellow Accent */
  --font-primary: 'Space Grotesk', sans-serif;
}
```

<div align="center">
  <br/>
  <p><i>TaskFlow ✦ Built with Precision</i></p>
</div>
