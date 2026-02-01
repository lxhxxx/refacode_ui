# System Architecture

## Overview
Refacode UI is an AI-powered code refactoring platform designed to modernize legacy codebases iteratively. It uses a **Human-in-the-Loop** approach where AI analyzes code, proposes changes, and executes refactoring cycles under user supervision.

## System Diagram

```mermaid
graph TD
    User[User] -->|Interacts| Frontend[React Client]
    Frontend -->|HTTP API| Backend[FastAPI Server]
    Frontend <--|SSE Events| Backend
    
    subgraph BackendServices ["Backend Services"]
        Backend -->|Orchestrates| Engine[Refactor Engine]
        Backend -->|Analyzes| GitHub[GitHub Service]
        Engine -->|Calls| AI[AI Service / OpenAI]
        Engine -->|Runs| Tests[Test Runner]
    end
    
    subgraph External ["External"]
        GitHub -->|Clones| RemoteRepo[Remote Repository]
        AI -->|LLM API| OpenAI[OpenAI API]
    end
```

## Backend Architecture (Python/FastAPI)

### Core Components
1.  **FastAPI Application (`main.py`)**
    -   **API Endpoints**: Handles HTTP requests for project creation, analysis, and control.
    -   **SSE (Server-Sent Events)**: Pushes real-time updates (logs, progress, metrics) to the frontend.
    -   **State Management**: In-memory storage for active projects and refactoring engines.

2.  **Refactor Engine (`refactor_engine.py`)**
    -   **Iteration Loop**: Manages the lifecycle of a refactoring task (Plan -> Edit -> Test -> Evaluate).
    -   **Stop Conditions**: Monitors metrics (pass rate, token usage) to determine when to halt.
    -   **Phase Management**: executes distinct phases like `PLANNING`, `EDITING`, `VERIFYING`.

3.  **Services**
    -   **`ai_service.py`**: Encapsulates OpenAI API interactions for code analysis and generation.
    -   **`github_service.py`**: Handles git operations (cloning, file system mapping).

### Data Flow
1.  **Initialization**: User provides Repo URL -> Backend clones repo -> AI analyzes structure -> Generates Report.
2.  **Refactoring Loop**:
    -   **Goal Selection**: AI identifies next refactoring target.
    -   **Execution**: AI generates code changes.
    -   **Verification**: System runs tests (simulated in current prototype).
    -   **Feedback**: Results fed back to AI for next iteration.

## Frontend Architecture (React/TypeScript)

### Core Technologies
-   **Vite**: Build tool and dev server.
-   **React 19**: UI library utilizing modern hooks and concurrency.
-   **Tailwind CSS v4**: Utility-first styling.
-   **Radix UI**: Accessible headless UI primitives.

### Component Structure
-   **`App.tsx`**: Main state container, handles global SSE connection and phase switching.
-   **`FileTree.tsx`**: Visualizes the project file structure.
-   **`IterationTimeline.tsx`**: Displays the history of refactoring cycles.
-   **`MetricsChart.tsx`**: Visualizes progress (Test Pass Rate, Token Usage) using Recharts.
-   **`IterationDetails.tsx`**: Shows granular details of a specific refactoring step (Goals, Changes, Console Output).

### State Management
-   Uses local React state (`useState`) lifted to `App.tsx` for global visibility.
-   Real-time updates arrive via `EventSource` (SSE) and update state to trigger re-renders.

## Key Design Decisions
-   **Streaming First**: All heavy operations (analysis, refactoring) are streamed to provide immediate feedback.
-   **Stateless logic**: The backend separates the *Engine* logic from the *API* layer, allowing for potential background worker scaling.
