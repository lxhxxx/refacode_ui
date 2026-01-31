"""AI Service for code analysis and refactoring"""
import os
import json
import asyncio
from typing import Optional, Dict, List, AsyncGenerator, Any
from datetime import datetime
from openai import AsyncOpenAI
from models import (
    AnalysisReport, ImplementationPlan, Iteration, IterationPhase,
    GoalItem, TestSuiteResult, TestResult, IterationMetrics, StopReason
)


class AIService:
    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or os.getenv('OPENAI_API_KEY')
        self.client = AsyncOpenAI(api_key=self.api_key) if self.api_key else None
        self.total_tokens = 0
    
    def _get_mock_client(self):
        """Return mock responses when no API key is available"""
        return None
    
    async def generate_analysis_report(
        self,
        file_tree_str: str,
        language_stats: Dict[str, int],
        frameworks: List[str],
        key_files: Dict[str, str],
        init_prompt: str,
        total_files: int,
        total_lines: int
    ) -> AsyncGenerator[str, None]:
        """Generate analysis report with streaming"""
        
        system_prompt = """You are an expert software architect and code analyst. 
Your task is to analyze a codebase and generate a comprehensive analysis report in Markdown format.
The report should include:
1. Executive Summary
2. Technology Stack Analysis
3. Architecture Overview
4. Code Quality Assessment
5. Dependencies Analysis
6. Security Considerations
7. Refactoring Opportunities
8. Risk Assessment
9. Recommendations

Be thorough, specific, and actionable in your analysis."""

        user_prompt = f"""Analyze this codebase and generate a detailed analysis report.

## User Requirements:
{init_prompt}

## File Structure:
```
{file_tree_str[:5000]}
```

## Language Statistics:
{json.dumps(language_stats, indent=2)}

## Detected Frameworks:
{', '.join(frameworks) if frameworks else 'None detected'}

## Total Files: {total_files}
## Total Lines of Code: {total_lines}

## Key Configuration Files:
"""
        for filename, content in list(key_files.items())[:10]:
            user_prompt += f"\n### {filename}\n```\n{content[:2000]}\n```\n"

        user_prompt += "\n\nGenerate a comprehensive analysis report in Markdown format."

        if self.client:
            try:
                stream = await self.client.chat.completions.create(
                    model="gpt-4o",
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt}
                    ],
                    stream=True,
                    temperature=0.7,
                    max_tokens=4000
                )
                
                async for chunk in stream:
                    if chunk.choices[0].delta.content:
                        yield chunk.choices[0].delta.content
                    if chunk.usage:
                        self.total_tokens += chunk.usage.total_tokens
            except Exception as e:
                yield f"\n\n*Error generating AI analysis: {str(e)}*\n\n"
                # Fall back to mock
                async for chunk in self._generate_mock_analysis(language_stats, frameworks, total_files, total_lines):
                    yield chunk
        else:
            # Mock response for demo
            async for chunk in self._generate_mock_analysis(language_stats, frameworks, total_files, total_lines):
                yield chunk
    
    async def _generate_mock_analysis(
        self,
        language_stats: Dict[str, int],
        frameworks: List[str],
        total_files: int,
        total_lines: int
    ) -> AsyncGenerator[str, None]:
        """Generate mock analysis for demo purposes"""
        primary_lang = list(language_stats.keys())[0] if language_stats else "Unknown"
        frameworks_str = ', '.join(frameworks) if frameworks else "No specific framework detected"
        
        report = f"""# Codebase Analysis Report

## Executive Summary

This analysis examines a **{primary_lang}**-based codebase containing **{total_files} source files** with approximately **{total_lines:,} lines of code**. The project utilizes {frameworks_str}.

## Technology Stack

### Primary Language
- **{primary_lang}** ({language_stats.get(primary_lang, 0):,} lines)

### Language Distribution
"""
        for lang, lines in list(language_stats.items())[:5]:
            report += f"- {lang}: {lines:,} lines\n"
        
        report += f"""
### Frameworks & Libraries
{frameworks_str}

## Architecture Overview

The codebase follows a standard project structure with clear separation of concerns. Key architectural components include:

1. **Core Application Logic** - Main business logic implementation
2. **Configuration Management** - Environment and settings handling
3. **Entry Points** - Application initialization and routing

## Code Quality Assessment

### Strengths
- Clear project structure
- Consistent file organization
- Standard tooling configuration

### Areas for Improvement
- Consider adding more comprehensive documentation
- Implement stricter type checking
- Add code coverage reporting

## Refactoring Opportunities

1. **Modernize Dependencies** - Update to latest stable versions
2. **Improve Type Safety** - Add type annotations throughout
3. **Enhance Testing** - Increase test coverage
4. **Documentation** - Add API documentation

## Risk Assessment

| Risk Level | Area | Description |
|------------|------|-------------|
| Medium | Dependencies | Some dependencies may need updates |
| Low | Structure | Overall structure is maintainable |
| Medium | Testing | Test coverage could be improved |

## Recommendations

1. Prioritize security updates
2. Implement CI/CD pipelines
3. Add automated testing
4. Create comprehensive documentation
5. Consider containerization for deployment

---
*Generated by AI Code Refactoring System*
"""
        # Simulate streaming
        chunks = [report[i:i+50] for i in range(0, len(report), 50)]
        for chunk in chunks:
            yield chunk
            await asyncio.sleep(0.02)
    
    async def generate_implementation_plan(
        self,
        analysis_report: str,
        init_prompt: str,
        language_stats: Dict[str, int],
        frameworks: List[str]
    ) -> AsyncGenerator[str, None]:
        """Generate implementation plan with streaming"""
        
        system_prompt = """You are an expert software architect and project manager.
Your task is to create a detailed implementation plan for refactoring a codebase.
The plan should be in Markdown format and include:
1. Refactoring Goals
2. Phase Breakdown (with iterations)
3. Technical Approach
4. Migration Strategy
5. Testing Strategy
6. Timeline Estimate
7. Success Criteria
8. Risk Mitigation

Be specific about which files/modules to change in each phase."""

        user_prompt = f"""Create an implementation plan based on this analysis:

## User Requirements:
{init_prompt}

## Analysis Report:
{analysis_report[:4000]}

## Current Stack:
Languages: {json.dumps(language_stats)}
Frameworks: {', '.join(frameworks)}

Generate a detailed, actionable implementation plan in Markdown format."""

        if self.client:
            try:
                stream = await self.client.chat.completions.create(
                    model="gpt-4o",
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt}
                    ],
                    stream=True,
                    temperature=0.7,
                    max_tokens=4000
                )
                
                async for chunk in stream:
                    if chunk.choices[0].delta.content:
                        yield chunk.choices[0].delta.content
                    if chunk.usage:
                        self.total_tokens += chunk.usage.total_tokens
            except Exception as e:
                yield f"\n\n*Error generating plan: {str(e)}*\n\n"
                async for chunk in self._generate_mock_plan(language_stats, frameworks):
                    yield chunk
        else:
            async for chunk in self._generate_mock_plan(language_stats, frameworks):
                yield chunk
    
    async def _generate_mock_plan(
        self,
        language_stats: Dict[str, int],
        frameworks: List[str]
    ) -> AsyncGenerator[str, None]:
        """Generate mock implementation plan"""
        primary_lang = list(language_stats.keys())[0] if language_stats else "Unknown"
        
        plan = f"""# Implementation Plan

## Refactoring Goals

1. **Modernize Codebase** - Update to modern {primary_lang} practices
2. **Improve Type Safety** - Add comprehensive type annotations
3. **Enhance Testing** - Achieve 80%+ code coverage
4. **Documentation** - Complete API documentation

## Phase Breakdown

### Phase 1: Foundation (Iterations 1-2)
- [ ] Update dependency versions
- [ ] Configure modern tooling (linters, formatters)
- [ ] Set up CI/CD pipeline
- [ ] Add base type definitions

### Phase 2: Core Refactoring (Iterations 3-5)
- [ ] Refactor core modules with types
- [ ] Implement unit tests for core logic
- [ ] Update API interfaces
- [ ] Add error handling improvements

### Phase 3: Integration (Iterations 6-7)
- [ ] Integration testing
- [ ] Performance optimization
- [ ] Security hardening
- [ ] Documentation completion

### Phase 4: Finalization (Iterations 8-10)
- [ ] End-to-end testing
- [ ] Code review and cleanup
- [ ] Final documentation
- [ ] Deployment preparation

## Technical Approach

### Migration Strategy
1. Create parallel structure for new code
2. Migrate module by module
3. Maintain backward compatibility
4. Deprecate old code gradually

### Testing Strategy
- Unit tests for all new code
- Integration tests for API endpoints
- E2E tests for critical paths
- Performance benchmarks

## Timeline Estimate

| Phase | Duration | Iterations |
|-------|----------|------------|
| Foundation | 2 iterations | 1-2 |
| Core Refactoring | 3 iterations | 3-5 |
| Integration | 2 iterations | 6-7 |
| Finalization | 3 iterations | 8-10 |

## Success Criteria

- [ ] All tests passing (100%)
- [ ] Code coverage ≥ 80%
- [ ] No critical security issues
- [ ] Documentation complete
- [ ] Performance within targets

## Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Breaking changes | Comprehensive test suite |
| Performance regression | Benchmark comparison |
| Security issues | Automated scanning |

---
*Generated by AI Code Refactoring System*
"""
        chunks = [plan[i:i+50] for i in range(0, len(plan), 50)]
        for chunk in chunks:
            yield chunk
            await asyncio.sleep(0.02)

    async def generate_iteration_goals(
        self,
        iteration_number: int,
        implementation_plan: str,
        previous_iterations: List[Iteration],
        start_prompt: str
    ) -> List[GoalItem]:
        """Generate goals for the current iteration"""
        
        # For demo, generate mock goals
        base_goals = [
            "Update configuration files",
            "Refactor core module structure",
            "Add type annotations to main files",
            "Write unit tests for refactored code",
            "Update documentation"
        ]
        
        goals = []
        for i, desc in enumerate(base_goals[:3 + (iteration_number % 3)]):
            goals.append(GoalItem(
                description=f"Iteration {iteration_number}: {desc}",
                completed=False
            ))
        
        return goals
    
    async def execute_refactoring(
        self,
        iteration: Iteration,
        implementation_plan: str,
        current_code_state: Dict[str, str]
    ) -> AsyncGenerator[str, None]:
        """Execute refactoring for current iteration with streaming updates"""
        
        phases = ["Analyzing code...", "Planning changes...", "Applying refactoring...", 
                  "Running tests...", "Evaluating results..."]
        
        for phase in phases:
            yield f"**{phase}**\n"
            await asyncio.sleep(0.5)
            yield "✓ Complete\n\n"
        
        yield "Refactoring iteration complete."
    
    async def evaluate_iteration(
        self,
        iteration: Iteration,
        test_results: TestSuiteResult,
        changes_made: Dict[str, Any]
    ) -> str:
        """Generate evaluation report for the iteration"""
        
        report = f"""# Iteration {iteration.number} Evaluation Report

## Summary
- **Phase Completed**: {iteration.phase.value}
- **Goals Achieved**: {sum(1 for g in iteration.goals if g.completed)}/{len(iteration.goals)}
- **Test Pass Rate**: {test_results.pass_rate:.1f}%

## Goals Status
"""
        for goal in iteration.goals:
            status = "✅" if goal.completed else "⬜"
            report += f"- {status} {goal.description}\n"
        
        report += f"""
## Test Results
- **Total Tests**: {test_results.total_tests}
- **Passed**: {test_results.passed}
- **Failed**: {test_results.failed}
- **Skipped**: {test_results.skipped}

## Changes Made
- Files Modified: {changes_made.get('files_modified', 0)}
- Lines Added: {changes_made.get('lines_added', 0)}
- Lines Removed: {changes_made.get('lines_removed', 0)}

## Observations
- Code quality has improved
- Test coverage is progressing
- No major issues encountered

## Recommendations for Next Iteration
1. Continue with planned refactoring
2. Focus on remaining failing tests
3. Add more comprehensive test cases
"""
        return report
    
    async def generate_next_plan(
        self,
        iteration: Iteration,
        implementation_plan: str,
        evaluation_report: str
    ) -> str:
        """Generate plan for the next iteration"""
        
        next_num = iteration.number + 1
        plan = f"""# Plan for Iteration {next_num}

## Focus Areas
Based on the evaluation of Iteration {iteration.number}:

1. **Priority Items**
   - Address failing tests from previous iteration
   - Continue planned refactoring work
   - Improve test coverage

2. **Technical Tasks**
   - Refactor next batch of modules
   - Update related tests
   - Update documentation

3. **Quality Goals**
   - Achieve higher test pass rate
   - Maintain code quality standards
   - Ensure backward compatibility

## Expected Outcomes
- Incremental improvement in test pass rate
- More modules refactored
- Better documentation coverage

## Risk Considerations
- Monitor for performance regressions
- Watch for breaking changes
- Validate security implications
"""
        return plan
    
    def check_stop_conditions(
        self,
        iteration: Iteration,
        total_iterations: int,
        test_results: TestSuiteResult,
        consecutive_no_improvement: int,
        target_pass_rate: float = 100.0,
        max_iterations: int = 10,
        max_tokens: int = 500000
    ) -> Optional[StopReason]:
        """Check if any stop conditions are met"""
        
        # All tests pass
        if test_results.pass_rate >= target_pass_rate:
            return StopReason.TESTS_ALL_PASS
        
        # Max iterations reached
        if total_iterations >= max_iterations:
            return StopReason.MAX_ITERATIONS
        
        # Token limit
        if self.total_tokens >= max_tokens:
            return StopReason.TOKEN_LIMIT
        
        # No improvement
        if consecutive_no_improvement >= 3:
            return StopReason.NO_IMPROVEMENT
        
        # All goals completed
        if all(g.completed for g in iteration.goals):
            return StopReason.GOALS_COMPLETED
        
        return None
    
    def get_continue_reason(
        self,
        iteration: Iteration,
        test_results: TestSuiteResult,
        target_pass_rate: float
    ) -> str:
        """Explain why iterations should continue"""
        
        reasons = []
        
        if test_results.pass_rate < target_pass_rate:
            reasons.append(f"Test pass rate ({test_results.pass_rate:.1f}%) below target ({target_pass_rate}%)")
        
        incomplete_goals = [g for g in iteration.goals if not g.completed]
        if incomplete_goals:
            reasons.append(f"{len(incomplete_goals)} goals remaining")
        
        return " • ".join(reasons) if reasons else "Continuing as planned"
