# AI Code Refactoring System

## Project Overview

This is an AI-powered code refactoring system that enables iterative modernization of legacy codebases. It features a React frontend with FastAPI backend.

## Architecture

```
project/
├── backend/                 # FastAPI Python backend
│   ├── main.py             # API endpoints and routes
│   ├── models.py           # Pydantic data models
│   ├── github_service.py   # GitHub repo cloning and analysis
│   ├── ai_service.py       # AI integration for analysis/refactoring
│   └── refactor_engine.py  # Iteration orchestration engine
├── frontend/               # React TypeScript frontend
│   └── src/
│       ├── App.tsx         # Main application component
│       ├── lib/            # Utilities, types, API client
│       └── components/     # UI components
```

## Running the Application

### Backend (port 12000)
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --host 0.0.0.0 --port 12000
```

### Frontend (port 12001)
```bash
cd frontend
npm install
npm run dev -- --host 0.0.0.0
```

## Workflow

1. **Init Phase**: User enters GitHub repo URL and init prompt
2. **Analysis**: System clones repo, analyzes structure, generates report and plan
3. **Start Phase**: User edits report/plan and provides start prompt
4. **Iteration**: System runs multiple refactoring iterations with:
   - Goals checklist
   - Test results
   - Evaluation report
   - Next plan
5. **Completion**: Final summary with metrics

## Stop Conditions

The iteration loop stops when:
- All tests pass (100% pass rate)
- Max iterations reached (default: 10)
- Token limit exceeded (default: 500,000)
- No improvement for 3 consecutive iterations
- User stops manually

## Key Features

- Real-time streaming updates via SSE
- Interactive file tree visualization
- Editable analysis reports and plans
- Iteration timeline with clickable history
- Dynamic metrics charts (pass rate, coverage, tokens)
- Stop conditions transparency
