"""FastAPI Backend for AI Code Refactoring System"""
import os
import json
import asyncio
from typing import Dict, Optional
from datetime import datetime
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sse_starlette.sse import EventSourceResponse

from models import (
    Project, ProjectStatus, AnalysisReport, ImplementationPlan,
    InitAnalysisRequest, StartRefactoringRequest, StopRefactoringRequest,
    Iteration, StopConditions
)
from github_service import GitHubService
from ai_service import AIService
from refactor_engine import RefactorEngine


# In-memory storage (replace with database in production)
projects: Dict[str, Project] = {}
engines: Dict[str, RefactorEngine] = {}
github_services: Dict[str, GitHubService] = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    # Cleanup on shutdown
    for gs in github_services.values():
        gs.cleanup()


app = FastAPI(
    title="AI Code Refactoring System",
    description="Iterative AI-powered code refactoring with analysis and planning",
    version="1.0.0",
    lifespan=lifespan
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def file_tree_to_string(node, prefix="", is_last=True) -> str:
    """Convert FileNode to tree string representation"""
    if node is None:
        return ""
    
    connector = "└── " if is_last else "├── "
    result = prefix + connector + node.name + "\n"
    
    if node.children:
        for i, child in enumerate(node.children):
            is_child_last = i == len(node.children) - 1
            extension = "    " if is_last else "│   "
            result += file_tree_to_string(child, prefix + extension, is_child_last)
    
    return result


# ============ Init Phase Endpoints ============

@app.post("/api/projects")
async def create_project(request: InitAnalysisRequest):
    """Create a new project and start analysis"""
    project = Project(
        repo_url=request.repo_url,
        init_prompt=request.init_prompt,
        status=ProjectStatus.INIT
    )
    projects[project.id] = project
    return {"project_id": project.id, "status": project.status}


@app.get("/api/projects/{project_id}")
async def get_project(project_id: str):
    """Get project details"""
    if project_id not in projects:
        raise HTTPException(status_code=404, detail="Project not found")
    return projects[project_id]


@app.get("/api/projects/{project_id}/analyze")
async def analyze_project_stream(project_id: str):
    """Stream analysis progress and results"""
    if project_id not in projects:
        raise HTTPException(status_code=404, detail="Project not found")
    
    project = projects[project_id]
    
    async def generate():
        try:
            project.status = ProjectStatus.ANALYZING
            
            # Initialize services
            github_token = os.getenv('GITHUB_TOKEN')
            github = GitHubService(github_token)
            github_services[project_id] = github
            ai = AIService()
            
            # Step 1: Clone repository
            yield {
                "event": "step",
                "data": json.dumps({"step": "clone", "status": "in_progress", "message": "Cloning repository..."})
            }
            
            try:
                repo_path = await github.clone_repo(project.repo_url)
                yield {
                    "event": "step",
                    "data": json.dumps({"step": "clone", "status": "complete", "message": "Repository cloned"})
                }
            except Exception as e:
                yield {
                    "event": "error",
                    "data": json.dumps({"step": "clone", "error": str(e)})
                }
                return
            
            # Step 2: Build file tree
            yield {
                "event": "step",
                "data": json.dumps({"step": "file_tree", "status": "in_progress", "message": "Analyzing file structure..."})
            }
            
            project.file_tree = github.build_file_tree(repo_path)
            file_tree_str = file_tree_to_string(project.file_tree)
            
            yield {
                "event": "file_tree",
                "data": json.dumps({
                    "tree": project.file_tree.model_dump(),
                    "tree_string": file_tree_str
                })
            }
            yield {
                "event": "step",
                "data": json.dumps({"step": "file_tree", "status": "complete", "message": "File structure analyzed"})
            }
            
            # Step 3: Analyze languages and frameworks
            yield {
                "event": "step",
                "data": json.dumps({"step": "languages", "status": "in_progress", "message": "Detecting languages and frameworks..."})
            }
            
            language_stats = github.analyze_languages(repo_path)
            frameworks = github.detect_frameworks(repo_path)
            total_files, total_lines = github.count_files_and_lines(repo_path)
            key_files = github.get_key_files_content()
            
            project.analysis_report.language_stats = language_stats
            project.analysis_report.frameworks_detected = frameworks
            project.analysis_report.total_files = total_files
            project.analysis_report.total_lines = total_lines
            
            yield {
                "event": "step",
                "data": json.dumps({"step": "languages", "status": "complete", "message": "Languages detected"})
            }
            
            # Step 4: Generate analysis report (streaming)
            yield {
                "event": "step",
                "data": json.dumps({"step": "report", "status": "in_progress", "message": "Generating analysis report..."})
            }
            
            report_content = ""
            async for chunk in ai.generate_analysis_report(
                file_tree_str,
                language_stats,
                frameworks,
                key_files,
                project.init_prompt,
                total_files,
                total_lines
            ):
                report_content += chunk
                yield {
                    "event": "report_chunk",
                    "data": json.dumps({"chunk": chunk})
                }
            
            project.analysis_report.content = report_content
            project.analysis_report.generated_at = datetime.utcnow()
            
            yield {
                "event": "step",
                "data": json.dumps({"step": "report", "status": "complete", "message": "Analysis report complete"})
            }
            
            # Step 5: Generate implementation plan (streaming)
            yield {
                "event": "step",
                "data": json.dumps({"step": "plan", "status": "in_progress", "message": "Generating implementation plan..."})
            }
            
            plan_content = ""
            async for chunk in ai.generate_implementation_plan(
                report_content,
                project.init_prompt,
                language_stats,
                frameworks
            ):
                plan_content += chunk
                yield {
                    "event": "plan_chunk",
                    "data": json.dumps({"chunk": chunk})
                }
            
            project.implementation_plan.content = plan_content
            project.implementation_plan.target_language = list(language_stats.keys())[0] if language_stats else None
            project.implementation_plan.target_framework = frameworks[0] if frameworks else None
            project.implementation_plan.generated_at = datetime.utcnow()
            
            yield {
                "event": "step",
                "data": json.dumps({"step": "plan", "status": "complete", "message": "Implementation plan complete"})
            }
            
            # Analysis complete
            project.status = ProjectStatus.ANALYZED
            
            yield {
                "event": "complete",
                "data": json.dumps({
                    "status": "analyzed",
                    "project_id": project.id
                })
            }
            
        except Exception as e:
            yield {
                "event": "error",
                "data": json.dumps({"error": str(e)})
            }
            project.status = ProjectStatus.FAILED
    
    return EventSourceResponse(generate())


# ============ Start Phase Endpoints ============

class UpdateReportPlanRequest(BaseModel):
    report: str
    plan: str


@app.put("/api/projects/{project_id}/report-plan")
async def update_report_plan(project_id: str, request: UpdateReportPlanRequest):
    """Update edited report and plan"""
    if project_id not in projects:
        raise HTTPException(status_code=404, detail="Project not found")
    
    project = projects[project_id]
    project.edited_report = request.report
    project.edited_plan = request.plan
    
    return {"status": "updated"}


class StartPromptRequest(BaseModel):
    start_prompt: str
    stop_conditions: Optional[StopConditions] = None


@app.post("/api/projects/{project_id}/start")
async def start_refactoring(project_id: str, request: StartPromptRequest):
    """Start the refactoring process"""
    if project_id not in projects:
        raise HTTPException(status_code=404, detail="Project not found")
    
    project = projects[project_id]
    
    if project.status != ProjectStatus.ANALYZED:
        raise HTTPException(status_code=400, detail="Project must be analyzed first")
    
    project.start_prompt = request.start_prompt
    if request.stop_conditions:
        project.stop_conditions = request.stop_conditions
    
    project.status = ProjectStatus.RUNNING
    
    return {"status": "started", "project_id": project_id}


@app.get("/api/projects/{project_id}/refactor")
async def refactor_stream(project_id: str):
    """Stream refactoring iterations"""
    if project_id not in projects:
        raise HTTPException(status_code=404, detail="Project not found")
    
    project = projects[project_id]
    
    async def generate():
        github = github_services.get(project_id)
        if not github:
            github = GitHubService()
            github_services[project_id] = github
        
        ai = AIService()
        engine = RefactorEngine(project, github, ai)
        engines[project_id] = engine
        
        try:
            async for update in engine.run_iterations():
                yield {
                    "event": update.get("type", "update"),
                    "data": json.dumps(update)
                }
        except Exception as e:
            yield {
                "event": "error",
                "data": json.dumps({"error": str(e)})
            }
    
    return EventSourceResponse(generate())


@app.post("/api/projects/{project_id}/stop")
async def stop_refactoring(project_id: str):
    """Stop the refactoring process"""
    if project_id not in projects:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if project_id in engines:
        engines[project_id].stop()
    
    project = projects[project_id]
    project.status = ProjectStatus.PAUSED
    
    return {"status": "stopped"}


# ============ Iteration Endpoints ============

@app.get("/api/projects/{project_id}/iterations")
async def get_iterations(project_id: str):
    """Get all iterations for a project"""
    if project_id not in projects:
        raise HTTPException(status_code=404, detail="Project not found")
    
    project = projects[project_id]
    return {
        "iterations": [it.model_dump() for it in project.iterations],
        "current": project.current_iteration,
        "metrics_history": [m.model_dump() for m in project.metrics_history]
    }


@app.get("/api/projects/{project_id}/iterations/{iteration_num}")
async def get_iteration(project_id: str, iteration_num: int):
    """Get a specific iteration"""
    if project_id not in projects:
        raise HTTPException(status_code=404, detail="Project not found")
    
    project = projects[project_id]
    
    for it in project.iterations:
        if it.number == iteration_num:
            return it.model_dump()
    
    raise HTTPException(status_code=404, detail="Iteration not found")


# ============ Final Report ============

@app.get("/api/projects/{project_id}/final-report")
async def get_final_report(project_id: str):
    """Get the final refactoring report"""
    if project_id not in projects:
        raise HTTPException(status_code=404, detail="Project not found")
    
    project = projects[project_id]
    
    if not project.iterations:
        raise HTTPException(status_code=400, detail="No iterations completed")
    
    engine = engines.get(project_id)
    if engine:
        summary = engine._generate_final_summary()
    else:
        # Generate summary from project data
        last_it = project.iterations[-1]
        summary = {
            "summary_text": f"Completed {len(project.iterations)} iterations",
            "metrics": {
                "total_iterations": len(project.iterations),
                "final_pass_rate": last_it.test_results.pass_rate if last_it.test_results else 0,
                "total_tokens": project.total_tokens_used,
                "pass_rate_history": [m.test_pass_rate for m in project.metrics_history]
            }
        }
    
    return summary


# Health check
@app.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=12000)
