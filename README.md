# AI Code Refactoring System

This is an AI-powered code refactoring system that enables iterative modernization of legacy codebases. It features a React frontend with FastAPI backend.

## Demo

https://github.com/user-attachments/assets/b8cf7a08-5660-490b-bfec-fffeb937ce33

## Prerequisites

Before running the project, you need to install the following tools:

1.  **Node.js** (v20.19.0 or higher)
    -   [Download Node.js](https://nodejs.org/)
    -   *Why?* Required for the frontend (Vite 7) and provides `npm`.
2.  **Python** (v3.8 or higher, v3.12 recommended)
    -   [Download Python](https://www.python.org/)
3.  **uv** (Python Package Manager)
    -   *Windows*: `powershell -c "irm https://astral.sh/uv/install.ps1 | iex"`
    -   *macOS/Linux*: `curl -LsSf https://astral.sh/uv/install.sh | sh`
    -   *Pip*: `pip install uv`
    -   *Why?* Extremely fast dependency management for the backend.

## Setup & Installation

### 1. Backend

Install dependencies using uv (from project root):

```bash
# Creates virtual environment and installs dependencies from pyproject.toml
uv sync
```

### 2. Frontend

Navigate to the frontend directory and install dependencies:

```bash
cd frontend
npm install
```

## Running the Application

You need to run both the backend and frontend terminals simultaneously.

### Backend (Port 12000)

```bash
cd backend
# Using uv run (finds the .venv in project root automatically)
uv run uvicorn main:app --host 0.0.0.0 --port 12000 --reload
```

### Frontend (Port 12001)

```bash
cd frontend
npm run dev -- --host 0.0.0.0
```

Access the application at: [http://localhost:12001](http://localhost:12001)

## Docker Deployment

You can run the entire application using Docker Compose.

1.  **Start Services**
    ```bash
    docker-compose up --build
    ```
2.  **Access Application**
    -   Frontend: [http://localhost:12001](http://localhost:12001)
    -   Backend: [http://localhost:12000](http://localhost:12000)

3.  **Stop Services**
    ```bash
    docker-compose down
    ```

## Architecture

- **Backend**: FastAPI, Python, OpenAI, GitPython
- **Frontend**: React, TypeScript, Vite, Tailwind CSS, Radix UI
- **Communication**: Server-Sent Events (SSE) for real-time progress updates
