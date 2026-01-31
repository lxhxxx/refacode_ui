"""Data models for the AI Code Refactoring System"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from enum import Enum
from datetime import datetime
import uuid


class ProjectStatus(str, Enum):
    INIT = "init"
    ANALYZING = "analyzing"
    ANALYZED = "analyzed"
    RUNNING = "running"
    PAUSED = "paused"
    COMPLETED = "completed"
    FAILED = "failed"


class IterationPhase(str, Enum):
    ANALYZE = "analyze"
    PLAN = "plan"
    REFACTOR = "refactor"
    TEST = "test"
    EVALUATE = "evaluate"
    NEXT = "next"
    COMPLETED = "completed"


class StopReason(str, Enum):
    TESTS_ALL_PASS = "tests_all_pass"
    COVERAGE_THRESHOLD = "coverage_threshold"
    GOALS_COMPLETED = "goals_completed"
    MAX_ITERATIONS = "max_iterations"
    TOKEN_LIMIT = "token_limit"
    NO_IMPROVEMENT = "no_improvement"
    USER_STOPPED = "user_stopped"


class FileNode(BaseModel):
    name: str
    path: str
    type: str = "file"  # file or directory
    children: Optional[List["FileNode"]] = None
    language: Optional[str] = None
    size: Optional[int] = None


class TestResult(BaseModel):
    file_path: str
    total_tests: int = 0
    passed: int = 0
    failed: int = 0
    skipped: int = 0
    error_messages: List[str] = Field(default_factory=list)

    @property
    def pass_rate(self) -> float:
        if self.total_tests == 0:
            return 0.0
        return (self.passed / self.total_tests) * 100


class TestSuiteResult(BaseModel):
    suite_name: str
    total_tests: int = 0
    passed: int = 0
    failed: int = 0
    skipped: int = 0
    file_results: List[TestResult] = Field(default_factory=list)
    top_failing_files: List[str] = Field(default_factory=list)

    @property
    def pass_rate(self) -> float:
        if self.total_tests == 0:
            return 0.0
        return (self.passed / self.total_tests) * 100


class GoalItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4())[:8])
    description: str
    completed: bool = False
    notes: Optional[str] = None


class IterationMetrics(BaseModel):
    test_pass_rate: float = 0.0
    coverage: Optional[float] = None
    tokens_used: int = 0
    files_modified: int = 0
    lines_added: int = 0
    lines_removed: int = 0


class Iteration(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    number: int
    phase: IterationPhase = IterationPhase.ANALYZE
    started_at: datetime = Field(default_factory=datetime.utcnow)
    completed_at: Optional[datetime] = None
    
    # Goals for this iteration
    goals: List[GoalItem] = Field(default_factory=list)
    
    # Test results
    test_results: Optional[TestSuiteResult] = None
    
    # Evaluation report (markdown)
    evaluation_report: str = ""
    
    # Next plan (markdown)
    next_plan: str = ""
    
    # Metrics
    metrics: IterationMetrics = Field(default_factory=IterationMetrics)
    
    # Why continue or stop
    continue_reason: Optional[str] = None
    stop_reason: Optional[StopReason] = None


class AnalysisReport(BaseModel):
    """Generated analysis of the source codebase"""
    content: str = ""
    language_stats: Dict[str, int] = Field(default_factory=dict)
    frameworks_detected: List[str] = Field(default_factory=list)
    total_files: int = 0
    total_lines: int = 0
    complexity_score: Optional[float] = None
    generated_at: Optional[datetime] = None


class ImplementationPlan(BaseModel):
    """Step-by-step refactoring plan"""
    content: str = ""
    phases: List[Dict[str, Any]] = Field(default_factory=list)
    estimated_iterations: int = 5
    target_language: Optional[str] = None
    target_framework: Optional[str] = None
    generated_at: Optional[datetime] = None


class StopConditions(BaseModel):
    """Configurable stop conditions for iterations"""
    max_iterations: int = 10
    target_test_pass_rate: float = 100.0
    target_coverage: Optional[float] = None
    max_tokens: int = 500000
    max_consecutive_no_improvement: int = 3


class Project(BaseModel):
    """Main project entity"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=datetime.utcnow)
    status: ProjectStatus = ProjectStatus.INIT
    
    # Init phase inputs
    repo_url: str = ""
    init_prompt: str = ""
    
    # Analysis outputs
    file_tree: Optional[FileNode] = None
    analysis_report: AnalysisReport = Field(default_factory=AnalysisReport)
    implementation_plan: ImplementationPlan = Field(default_factory=ImplementationPlan)
    
    # Start phase inputs
    start_prompt: str = ""
    edited_report: str = ""
    edited_plan: str = ""
    
    # Iteration tracking
    iterations: List[Iteration] = Field(default_factory=list)
    current_iteration: Optional[int] = None
    
    # Stop conditions
    stop_conditions: StopConditions = Field(default_factory=StopConditions)
    
    # Metrics history for charts
    metrics_history: List[IterationMetrics] = Field(default_factory=list)
    
    # Final summary
    final_summary: str = ""
    total_tokens_used: int = 0


# Request/Response models
class InitAnalysisRequest(BaseModel):
    repo_url: str
    init_prompt: str


class StartRefactoringRequest(BaseModel):
    project_id: str
    start_prompt: str
    edited_report: str
    edited_plan: str


class StopRefactoringRequest(BaseModel):
    project_id: str
    reason: str = "user_stopped"


class ProjectResponse(BaseModel):
    project: Project
    message: str = ""
