# AI Code Refactoring System

This is an AI-powered code refactoring system that enables iterative modernization of legacy codebases. It features a React frontend with FastAPI backend.

## Prerequisites

- **Node.js**: v20.19.0 or higher (Required for Vite 7)
- **Python**: v3.8 or higher
- **Package Managers**: `npm` (for frontend), `pip` or `uv` (for backend)

## Setup & Installation

### 1. Backend

Navigate to the backend directory and install dependencies:

```bash
cd backend
# Using uv (Recommended)
uv venv
uv pip install -r requirements.txt

# Or using standard pip
# python -m venv .venv
# .venv\Scripts\activate
# pip install -r requirements.txt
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
# If using venv
.venv\Scripts\python -m uvicorn main:app --host 0.0.0.0 --port 12000 --reload
```

### Frontend (Port 12001)

```bash
cd frontend
npm run dev -- --host 0.0.0.0
```

Access the application at: [http://localhost:12001](http://localhost:12001)

## Architecture

- **Backend**: FastAPI, Python, OpenAI, GitPython
- **Frontend**: React, TypeScript, Vite, Tailwind CSS, Radix UI
- **Communication**: Server-Sent Events (SSE) for real-time progress updates
