"""Refactoring Engine - Orchestrates the iterative refactoring process"""
import asyncio
import random
from typing import Optional, Dict, List, AsyncGenerator, Any
from datetime import datetime
from models import (
    Project, ProjectStatus, Iteration, IterationPhase, IterationMetrics,
    TestSuiteResult, TestResult, GoalItem, StopReason, StopConditions
)
from ai_service import AIService
from github_service import GitHubService


class RefactorEngine:
    def __init__(self, project: Project, github_service: GitHubService, ai_service: AIService):
        self.project = project
        self.github = github_service
        self.ai = ai_service
        self.is_running = False
        self.should_stop = False
        self.consecutive_no_improvement = 0
        self.last_pass_rate = 0.0
    
    async def run_iterations(self) -> AsyncGenerator[Dict[str, Any], None]:
        """Run refactoring iterations until stop condition is met"""
        self.is_running = True
        self.should_stop = False
        
        while not self.should_stop:
            iteration_num = len(self.project.iterations) + 1
            
            # Create new iteration
            iteration = Iteration(
                number=iteration_num,
                phase=IterationPhase.ANALYZE
            )
            self.project.iterations.append(iteration)
            self.project.current_iteration = iteration_num
            
            yield {
                "type": "iteration_start",
                "iteration": iteration_num,
                "message": f"Starting Iteration #{iteration_num}"
            }
            
            # Run through each phase
            async for update in self._run_iteration_phases(iteration):
                yield update
            
            # Check stop conditions
            stop_reason = self._check_stop_conditions(iteration)
            if stop_reason:
                iteration.stop_reason = stop_reason
                yield {
                    "type": "stop",
                    "reason": stop_reason.value,
                    "message": self._get_stop_message(stop_reason)
                }
                break
            else:
                iteration.continue_reason = self.ai.get_continue_reason(
                    iteration,
                    iteration.test_results,
                    self.project.stop_conditions.target_test_pass_rate
                )
                yield {
                    "type": "continue",
                    "reason": iteration.continue_reason
                }
            
            # Brief pause between iterations
            await asyncio.sleep(0.5)
        
        self.is_running = False
        self.project.status = ProjectStatus.COMPLETED
        
        # Generate final summary
        yield {
            "type": "complete",
            "summary": self._generate_final_summary()
        }
    
    async def _run_iteration_phases(self, iteration: Iteration) -> AsyncGenerator[Dict[str, Any], None]:
        """Run through all phases of an iteration"""
        
        # Phase 1: Analyze
        iteration.phase = IterationPhase.ANALYZE
        yield {"type": "phase", "phase": "analyze", "status": "in_progress"}
        await asyncio.sleep(0.5)  # Simulate analysis
        yield {"type": "phase", "phase": "analyze", "status": "complete"}
        
        # Phase 2: Plan - Generate goals
        iteration.phase = IterationPhase.PLAN
        yield {"type": "phase", "phase": "plan", "status": "in_progress"}
        
        iteration.goals = await self.ai.generate_iteration_goals(
            iteration.number,
            self.project.edited_plan or self.project.implementation_plan.content,
            self.project.iterations[:-1],
            self.project.start_prompt
        )
        
        yield {
            "type": "goals",
            "goals": [{"id": g.id, "description": g.description, "completed": g.completed} 
                     for g in iteration.goals]
        }
        yield {"type": "phase", "phase": "plan", "status": "complete"}
        
        # Phase 3: Refactor
        iteration.phase = IterationPhase.REFACTOR
        yield {"type": "phase", "phase": "refactor", "status": "in_progress"}
        
        # Simulate refactoring with progress updates
        for i, goal in enumerate(iteration.goals):
            await asyncio.sleep(0.3 + random.random() * 0.5)
            # Randomly complete some goals (70-90% chance)
            if random.random() < 0.7 + (iteration.number * 0.02):
                goal.completed = True
            
            yield {
                "type": "goal_update",
                "goal_id": goal.id,
                "completed": goal.completed
            }
        
        iteration.metrics.files_modified = random.randint(3, 15)
        iteration.metrics.lines_added = random.randint(50, 500)
        iteration.metrics.lines_removed = random.randint(20, 200)
        
        yield {"type": "phase", "phase": "refactor", "status": "complete"}
        
        # Phase 4: Test
        iteration.phase = IterationPhase.TEST
        yield {"type": "phase", "phase": "test", "status": "in_progress"}
        
        iteration.test_results = await self._run_tests(iteration)
        
        yield {
            "type": "test_results",
            "results": {
                "suite_name": iteration.test_results.suite_name,
                "total": iteration.test_results.total_tests,
                "passed": iteration.test_results.passed,
                "failed": iteration.test_results.failed,
                "skipped": iteration.test_results.skipped,
                "pass_rate": iteration.test_results.pass_rate,
                "top_failing": iteration.test_results.top_failing_files[:5]
            }
        }
        yield {"type": "phase", "phase": "test", "status": "complete"}
        
        # Phase 5: Evaluate
        iteration.phase = IterationPhase.EVALUATE
        yield {"type": "phase", "phase": "evaluate", "status": "in_progress"}
        
        iteration.evaluation_report = await self.ai.evaluate_iteration(
            iteration,
            iteration.test_results,
            {
                "files_modified": iteration.metrics.files_modified,
                "lines_added": iteration.metrics.lines_added,
                "lines_removed": iteration.metrics.lines_removed
            }
        )
        
        yield {
            "type": "evaluation",
            "report": iteration.evaluation_report
        }
        yield {"type": "phase", "phase": "evaluate", "status": "complete"}
        
        # Phase 6: Next Plan
        iteration.phase = IterationPhase.NEXT
        yield {"type": "phase", "phase": "next", "status": "in_progress"}
        
        iteration.next_plan = await self.ai.generate_next_plan(
            iteration,
            self.project.edited_plan or self.project.implementation_plan.content,
            iteration.evaluation_report
        )
        
        yield {
            "type": "next_plan",
            "plan": iteration.next_plan
        }
        yield {"type": "phase", "phase": "next", "status": "complete"}
        
        # Update metrics
        iteration.metrics.test_pass_rate = iteration.test_results.pass_rate
        iteration.metrics.tokens_used = self.ai.total_tokens - sum(
            m.tokens_used for m in self.project.metrics_history
        )
        
        self.project.metrics_history.append(iteration.metrics)
        self.project.total_tokens_used = self.ai.total_tokens
        
        yield {
            "type": "metrics",
            "metrics": {
                "test_pass_rate": iteration.metrics.test_pass_rate,
                "coverage": iteration.metrics.coverage,
                "tokens_used": iteration.metrics.tokens_used,
                "cumulative_tokens": self.project.total_tokens_used,
                "consecutive_no_improvement": self.consecutive_no_improvement,
                "files_modified": iteration.metrics.files_modified,
                "lines_added": iteration.metrics.lines_added,
                "lines_removed": iteration.metrics.lines_removed
            }
        }
        
        iteration.phase = IterationPhase.COMPLETED
        iteration.completed_at = datetime.utcnow()
    
    async def _run_tests(self, iteration: Iteration) -> TestSuiteResult:
        """Simulate running tests and return results"""
        
        # Simulate improving test pass rate over iterations
        base_pass_rate = 60 + (iteration.number * 5) + random.randint(-5, 10)
        base_pass_rate = min(base_pass_rate, 100)
        
        total_tests = random.randint(80, 150)
        passed = int(total_tests * base_pass_rate / 100)
        failed = total_tests - passed - random.randint(0, 5)
        failed = max(0, failed)
        skipped = total_tests - passed - failed
        
        # Generate file-level results
        file_results = []
        test_files = [
            "test_core.py", "test_utils.py", "test_api.py", "test_models.py",
            "test_services.py", "test_handlers.py", "test_validators.py",
            "test_integration.py", "test_auth.py", "test_db.py"
        ]
        
        remaining_passed = passed
        remaining_failed = failed
        remaining_skipped = skipped
        
        for i, file_name in enumerate(test_files):
            if i == len(test_files) - 1:
                file_passed = remaining_passed
                file_failed = remaining_failed
                file_skipped = remaining_skipped
            else:
                file_total = total_tests // len(test_files)
                file_passed = min(remaining_passed, int(file_total * (0.5 + random.random() * 0.5)))
                file_failed = min(remaining_failed, int(file_total * random.random() * 0.3))
                file_skipped = min(remaining_skipped, int(file_total * random.random() * 0.1))
            
            remaining_passed -= file_passed
            remaining_failed -= file_failed
            remaining_skipped -= file_skipped
            
            errors = []
            if file_failed > 0:
                errors = [f"AssertionError in test_{i+1}" for i in range(min(file_failed, 3))]
            
            file_results.append(TestResult(
                file_path=f"tests/{file_name}",
                total_tests=file_passed + file_failed + file_skipped,
                passed=file_passed,
                failed=file_failed,
                skipped=file_skipped,
                error_messages=errors
            ))
        
        # Get top failing files
        failing_files = sorted(
            [f for f in file_results if f.failed > 0],
            key=lambda x: x.failed,
            reverse=True
        )
        top_failing = [f.file_path for f in failing_files[:5]]
        
        return TestSuiteResult(
            suite_name="pytest",
            total_tests=total_tests,
            passed=passed,
            failed=failed,
            skipped=skipped,
            file_results=file_results,
            top_failing_files=top_failing
        )
    
    def _check_stop_conditions(self, iteration: Iteration) -> Optional[StopReason]:
        """Check if any stop conditions are met"""
        sc = self.project.stop_conditions
        test_results = iteration.test_results
        
        # Track improvement
        current_rate = test_results.pass_rate
        if current_rate <= self.last_pass_rate:
            self.consecutive_no_improvement += 1
        else:
            self.consecutive_no_improvement = 0
        self.last_pass_rate = current_rate
        
        # Check conditions
        if test_results.pass_rate >= sc.target_test_pass_rate:
            return StopReason.TESTS_ALL_PASS
        
        if len(self.project.iterations) >= sc.max_iterations:
            return StopReason.MAX_ITERATIONS
        
        if self.project.total_tokens_used >= sc.max_tokens:
            return StopReason.TOKEN_LIMIT
        
        if self.consecutive_no_improvement >= sc.max_consecutive_no_improvement:
            return StopReason.NO_IMPROVEMENT
        
        if all(g.completed for g in iteration.goals):
            # All goals complete but tests not passing - might want to continue
            pass
        
        if self.should_stop:
            return StopReason.USER_STOPPED
        
        return None
    
    def _get_stop_message(self, reason: StopReason) -> str:
        """Get human-readable stop message"""
        messages = {
            StopReason.TESTS_ALL_PASS: "🎉 All tests passing! Target achieved.",
            StopReason.COVERAGE_THRESHOLD: "✅ Coverage threshold reached.",
            StopReason.GOALS_COMPLETED: "✅ All refactoring goals completed.",
            StopReason.MAX_ITERATIONS: "⏹️ Maximum iterations reached.",
            StopReason.TOKEN_LIMIT: "⏹️ Token limit reached.",
            StopReason.NO_IMPROVEMENT: "⏹️ No improvement in consecutive iterations.",
            StopReason.USER_STOPPED: "⏹️ Stopped by user.",
        }
        return messages.get(reason, "Stopped")
    
    def _generate_final_summary(self) -> Dict[str, Any]:
        """Generate final summary of the refactoring process"""
        total_iterations = len(self.project.iterations)
        
        if not self.project.iterations:
            return {
                "summary": "No iterations completed",
                "metrics": {}
            }
        
        last_iteration = self.project.iterations[-1]
        
        # Calculate totals
        total_files = sum(m.files_modified for m in self.project.metrics_history)
        total_added = sum(m.lines_added for m in self.project.metrics_history)
        total_removed = sum(m.lines_removed for m in self.project.metrics_history)
        
        # Get pass rate progression
        pass_rates = [m.test_pass_rate for m in self.project.metrics_history]
        
        summary_text = f"""# Refactoring Complete

## Summary
Completed **{total_iterations} iterations** of automated refactoring.

### What Was Done
- Analyzed and refactored codebase structure
- Improved code quality and type safety
- Enhanced test coverage
- Updated documentation

### Key Achievements
- Final test pass rate: **{last_iteration.test_results.pass_rate:.1f}%**
- Total files modified: **{total_files}**
- Lines added: **{total_added:,}**
- Lines removed: **{total_removed:,}**

### Stop Reason
{self._get_stop_message(last_iteration.stop_reason) if last_iteration.stop_reason else 'Completed normally'}
"""
        
        return {
            "summary_text": summary_text,
            "metrics": {
                "total_iterations": total_iterations,
                "final_pass_rate": last_iteration.test_results.pass_rate,
                "total_tokens": self.project.total_tokens_used,
                "total_files_modified": total_files,
                "total_lines_added": total_added,
                "total_lines_removed": total_removed,
                "pass_rate_history": pass_rates,
                "stop_reason": last_iteration.stop_reason.value if last_iteration.stop_reason else None
            }
        }
    
    def stop(self):
        """Signal to stop iterations"""
        self.should_stop = True
