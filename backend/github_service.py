"""GitHub repository analysis service"""
import os
import asyncio
import tempfile
import shutil
from pathlib import Path
from typing import Optional, Dict, List, AsyncGenerator
import httpx
from git import Repo
from models import FileNode


LANGUAGE_EXTENSIONS = {
    '.py': 'Python',
    '.js': 'JavaScript',
    '.ts': 'TypeScript',
    '.tsx': 'TypeScript React',
    '.jsx': 'JavaScript React',
    '.java': 'Java',
    '.kt': 'Kotlin',
    '.go': 'Go',
    '.rs': 'Rust',
    '.rb': 'Ruby',
    '.php': 'PHP',
    '.cs': 'C#',
    '.cpp': 'C++',
    '.c': 'C',
    '.h': 'C/C++ Header',
    '.hpp': 'C++ Header',
    '.swift': 'Swift',
    '.scala': 'Scala',
    '.vue': 'Vue',
    '.svelte': 'Svelte',
    '.html': 'HTML',
    '.css': 'CSS',
    '.scss': 'SCSS',
    '.sass': 'Sass',
    '.less': 'Less',
    '.json': 'JSON',
    '.yaml': 'YAML',
    '.yml': 'YAML',
    '.xml': 'XML',
    '.sql': 'SQL',
    '.md': 'Markdown',
    '.sh': 'Shell',
    '.bash': 'Bash',
    '.zsh': 'Zsh',
    '.dockerfile': 'Dockerfile',
}

FRAMEWORK_INDICATORS = {
    'package.json': ['react', 'vue', 'angular', 'next', 'nuxt', 'svelte', 'express', 'fastify', 'nest'],
    'requirements.txt': ['django', 'flask', 'fastapi', 'tornado', 'pyramid'],
    'pyproject.toml': ['django', 'flask', 'fastapi'],
    'Cargo.toml': ['actix', 'rocket', 'axum', 'tokio'],
    'go.mod': ['gin', 'echo', 'fiber', 'chi'],
    'build.gradle': ['spring', 'ktor'],
    'pom.xml': ['spring', 'quarkus', 'micronaut'],
    'Gemfile': ['rails', 'sinatra', 'hanami'],
}

IGNORE_DIRS = {
    'node_modules', '.git', '__pycache__', '.venv', 'venv', 'env',
    'dist', 'build', '.next', '.nuxt', 'target', 'vendor',
    '.idea', '.vscode', '.pytest_cache', '.mypy_cache',
    'coverage', '.coverage', 'htmlcov', 'eggs', '.eggs',
}

IGNORE_FILES = {
    '.DS_Store', 'Thumbs.db', '.gitignore', '.gitattributes',
    'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml',
    'poetry.lock', 'Pipfile.lock', 'Cargo.lock',
}


class GitHubService:
    def __init__(self, github_token: Optional[str] = None):
        self.github_token = github_token or os.getenv('GITHUB_TOKEN')
        self.temp_dir: Optional[str] = None
        self.repo_path: Optional[Path] = None
    
    def parse_repo_url(self, url: str) -> tuple[str, str]:
        """Extract owner and repo name from GitHub URL"""
        url = url.rstrip('/')
        if url.endswith('.git'):
            url = url[:-4]
        parts = url.split('/')
        return parts[-2], parts[-1]
    
    async def clone_repo(self, repo_url: str) -> Path:
        """Clone a GitHub repository"""
        # save repo in temp dir
        # self.temp_dir = tempfile.mkdtemp(prefix='refactor_')
        # self.repo_path = Path(self.temp_dir) / 'repo'
        
        # Create a local directory for repos
        local_repos_dir = Path("downloaded_repos")
        local_repos_dir.mkdir(exist_ok=True)
        
        # Use repo name from URL to create a subdirectory
        repo_name = repo_url.split('/')[-1].replace('.git', '')
        self.repo_path = local_repos_dir / repo_name
        self.temp_dir = None # No temp dir to cleanup
        
        clone_url = repo_url
        if self.github_token and 'github.com' in repo_url:
            # Add token to URL for private repos
            if repo_url.startswith('https://'):
                clone_url = repo_url.replace(
                    'https://github.com',
                    f'https://{self.github_token}@github.com'
                )
        
        # Clone in background thread if not exists
        if not self.repo_path.exists():
            await asyncio.get_event_loop().run_in_executor(
                None,
                lambda: Repo.clone_from(clone_url, str(self.repo_path), depth=1)
            )
        else:
             # If exists, we can optionally pull, but for safety we just use it as is
             pass
        
        return self.repo_path
    
    def build_file_tree(self, path: Path, relative_to: Optional[Path] = None) -> FileNode:
        """Build a file tree structure from a directory"""
        if relative_to is None:
            relative_to = path
        
        rel_path = str(path.relative_to(relative_to)) if path != relative_to else '.'
        
        if path.is_file():
            ext = path.suffix.lower()
            return FileNode(
                name=path.name,
                path=rel_path,
                type='file',
                language=LANGUAGE_EXTENSIONS.get(ext),
                size=path.stat().st_size
            )
        
        children = []
        try:
            for child in sorted(path.iterdir(), key=lambda x: (x.is_file(), x.name.lower())):
                if child.name in IGNORE_DIRS or child.name in IGNORE_FILES:
                    continue
                if child.name.startswith('.') and child.is_dir():
                    continue
                children.append(self.build_file_tree(child, relative_to))
        except PermissionError:
            pass
        
        return FileNode(
            name=path.name if path != relative_to else '.',
            path=rel_path,
            type='directory',
            children=children if children else None
        )
    
    def analyze_languages(self, path: Path) -> Dict[str, int]:
        """Count lines of code by language"""
        stats = {}
        
        for file_path in path.rglob('*'):
            if file_path.is_file():
                # Skip ignored directories
                if any(ignored in file_path.parts for ignored in IGNORE_DIRS):
                    continue
                
                ext = file_path.suffix.lower()
                lang = LANGUAGE_EXTENSIONS.get(ext)
                if lang:
                    try:
                        lines = len(file_path.read_text(errors='ignore').splitlines())
                        stats[lang] = stats.get(lang, 0) + lines
                    except Exception:
                        pass
        
        return dict(sorted(stats.items(), key=lambda x: x[1], reverse=True))
    
    def detect_frameworks(self, path: Path) -> List[str]:
        """Detect frameworks used in the project"""
        frameworks = set()
        
        for config_file, framework_names in FRAMEWORK_INDICATORS.items():
            config_path = path / config_file
            if config_path.exists():
                try:
                    content = config_path.read_text().lower()
                    for fw in framework_names:
                        if fw in content:
                            frameworks.add(fw.capitalize())
                except Exception:
                    pass
        
        # Additional detection patterns
        if (path / 'next.config.js').exists() or (path / 'next.config.mjs').exists():
            frameworks.add('Next.js')
        if (path / 'nuxt.config.js').exists() or (path / 'nuxt.config.ts').exists():
            frameworks.add('Nuxt')
        if (path / 'angular.json').exists():
            frameworks.add('Angular')
        if (path / 'svelte.config.js').exists():
            frameworks.add('Svelte')
        if (path / 'manage.py').exists():
            frameworks.add('Django')
        if (path / 'app.py').exists() or (path / 'wsgi.py').exists():
            frameworks.add('Flask')
        
        return sorted(list(frameworks))
    
    def count_files_and_lines(self, path: Path) -> tuple[int, int]:
        """Count total files and lines of code"""
        total_files = 0
        total_lines = 0
        
        for file_path in path.rglob('*'):
            if file_path.is_file():
                if any(ignored in file_path.parts for ignored in IGNORE_DIRS):
                    continue
                ext = file_path.suffix.lower()
                if ext in LANGUAGE_EXTENSIONS:
                    total_files += 1
                    try:
                        total_lines += len(file_path.read_text(errors='ignore').splitlines())
                    except Exception:
                        pass
        
        return total_files, total_lines
    
    def get_file_content(self, relative_path: str) -> str:
        """Get content of a file in the cloned repo"""
        if self.repo_path is None:
            raise ValueError("No repository cloned")
        
        file_path = self.repo_path / relative_path
        if not file_path.exists():
            raise FileNotFoundError(f"File not found: {relative_path}")
        
        return file_path.read_text(errors='ignore')
    
    def get_key_files_content(self, max_files: int = 20) -> Dict[str, str]:
        """Get content of key configuration and entry files"""
        if self.repo_path is None:
            raise ValueError("No repository cloned")
        
        key_patterns = [
            'README.md', 'readme.md', 'README.rst',
            'package.json', 'tsconfig.json', 'jsconfig.json',
            'requirements.txt', 'pyproject.toml', 'setup.py', 'setup.cfg',
            'Cargo.toml', 'go.mod', 'build.gradle', 'pom.xml', 'Gemfile',
            'Dockerfile', 'docker-compose.yml', 'docker-compose.yaml',
            '.env.example', '.env.sample',
            'src/main.py', 'src/index.ts', 'src/index.js', 'src/App.tsx', 'src/App.vue',
            'app/main.py', 'app/__init__.py', 'main.py', 'index.js', 'index.ts',
        ]
        
        contents = {}
        for pattern in key_patterns:
            file_path = self.repo_path / pattern
            if file_path.exists() and len(contents) < max_files:
                try:
                    content = file_path.read_text(errors='ignore')
                    if len(content) < 50000:  # Skip very large files
                        contents[pattern] = content
                except Exception:
                    pass
        
        return contents
    
    def cleanup(self):
        """Clean up temporary directory"""
        if self.temp_dir and os.path.exists(self.temp_dir):
            shutil.rmtree(self.temp_dir, ignore_errors=True)
            self.temp_dir = None
        
        # [MODIFIED] Do not clear repo_path as it is now local and persistent
        # if self.repo_path:
        #    self.repo_path = None
