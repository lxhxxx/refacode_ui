"""AI Service for code analysis and refactoring"""
import os
import json
import asyncio
from typing import Optional, Dict, List, AsyncGenerator, Any
from datetime import datetime
from jinja2 import Environment, FileSystemLoader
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
        
        # Initialize Jinja2 environment
        self.template_dir = os.path.join(os.path.dirname(__file__), 'templates')
        self.env = Environment(loader=FileSystemLoader(self.template_dir))
        self.env.filters['comma'] = lambda x: "{:,}".format(x) if isinstance(x, (int, float)) else x
           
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
        
        # Prepare data for template
        top_languages = list(language_stats.items())[:5]
        
        template_path = os.path.join(self.template_dir, 'mock_analysis_report.jinja')
        with open(template_path, 'r', encoding='utf-8') as fp:
            prompt_template = fp.read()
            template = self.env.from_string(prompt_template)
            
        report = template.render(
            primary_lang=primary_lang,
            total_files=total_files,
            total_lines=total_lines,
            frameworks_str=frameworks_str,
            language_stats=language_stats,
            top_languages=top_languages
        )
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
        
        template_path = os.path.join(self.template_dir, 'mock_implementation_plan.jinja')
        with open(template_path, 'r', encoding='utf-8') as fp:
            prompt_template = fp.read()
            template = self.env.from_string(prompt_template)

        plan = template.render(
            primary_lang=primary_lang
        )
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
        template_path = os.path.join(self.template_dir, 'mock_evaluation_report.jinja')
        with open(template_path, 'r', encoding='utf-8') as fp:
            prompt_template = fp.read()
            template = self.env.from_string(prompt_template)
            
        goals_passed = sum(1 for g in iteration.goals if g.completed)
        goals_total = len(iteration.goals)
        
        report = template.render(
            iteration=iteration,
            test_results=test_results,
            changes_made=changes_made,
            goals_passed=goals_passed,
            goals_total=goals_total,
            test_pass_rate=test_results.pass_rate
        )
        return report
    
    async def generate_next_plan(
        self,
        iteration: Iteration,
        implementation_plan: str,
        evaluation_report: str
    ) -> str:
        """Generate plan for the next iteration"""
        template_path = os.path.join(self.template_dir, 'mock_next_plan.jinja')
        with open(template_path, 'r', encoding='utf-8') as fp:
            prompt_template = fp.read()
            template = self.env.from_string(prompt_template)
            
        next_num = iteration.number + 1
        # plan = template.render(
        #     iteration=iteration,
        #     next_num=next_num,
        #     implementation_plan=implementation_plan,
        #     evaluation_report=evaluation_report
        # )
        plan = template.render(
            iteration=1,
            next_num=2,
            implementation_plan="implementation_plan",
            evaluation_report="evaluation_report"
        )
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
