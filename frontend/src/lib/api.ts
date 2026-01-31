const API_BASE = '/api';

export async function createProject(repoUrl: string, initPrompt: string) {
  const response = await fetch(`${API_BASE}/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ repo_url: repoUrl, init_prompt: initPrompt }),
  });
  if (!response.ok) throw new Error('Failed to create project');
  return response.json();
}

export async function getProject(projectId: string) {
  const response = await fetch(`${API_BASE}/projects/${projectId}`);
  if (!response.ok) throw new Error('Failed to get project');
  return response.json();
}

export function analyzeProjectStream(projectId: string, onEvent: (event: any) => void) {
  const eventSource = new EventSource(`${API_BASE}/projects/${projectId}/analyze`);
  
  eventSource.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      onEvent({ type: 'message', data });
    } catch {
      onEvent({ type: 'message', data: event.data });
    }
  };

  eventSource.addEventListener('step', (event: any) => {
    onEvent({ type: 'step', data: JSON.parse(event.data) });
  });

  eventSource.addEventListener('file_tree', (event: any) => {
    onEvent({ type: 'file_tree', data: JSON.parse(event.data) });
  });

  eventSource.addEventListener('report_chunk', (event: any) => {
    onEvent({ type: 'report_chunk', data: JSON.parse(event.data) });
  });

  eventSource.addEventListener('plan_chunk', (event: any) => {
    onEvent({ type: 'plan_chunk', data: JSON.parse(event.data) });
  });

  eventSource.addEventListener('complete', (event: any) => {
    onEvent({ type: 'complete', data: JSON.parse(event.data) });
    eventSource.close();
  });

  eventSource.addEventListener('error', (event: any) => {
    if (event.data) {
      onEvent({ type: 'error', data: JSON.parse(event.data) });
    }
    eventSource.close();
  });

  eventSource.onerror = () => {
    eventSource.close();
  };

  return () => eventSource.close();
}

export async function updateReportPlan(projectId: string, report: string, plan: string) {
  const response = await fetch(`${API_BASE}/projects/${projectId}/report-plan`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ report, plan }),
  });
  if (!response.ok) throw new Error('Failed to update report/plan');
  return response.json();
}

export async function startRefactoring(projectId: string, startPrompt: string, stopConditions?: any) {
  const response = await fetch(`${API_BASE}/projects/${projectId}/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ start_prompt: startPrompt, stop_conditions: stopConditions }),
  });
  if (!response.ok) throw new Error('Failed to start refactoring');
  return response.json();
}

export function refactorStream(projectId: string, onEvent: (event: any) => void) {
  const eventSource = new EventSource(`${API_BASE}/projects/${projectId}/refactor`);
  
  const eventTypes = [
    'iteration_start', 'phase', 'goals', 'goal_update', 
    'test_results', 'evaluation', 'next_plan', 'metrics',
    'continue', 'stop', 'complete', 'error'
  ];

  eventTypes.forEach(type => {
    eventSource.addEventListener(type, (event: any) => {
      try {
        onEvent({ type, data: JSON.parse(event.data) });
      } catch {
        onEvent({ type, data: event.data });
      }
    });
  });

  eventSource.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      onEvent({ type: data.type || 'message', data });
    } catch {
      onEvent({ type: 'message', data: event.data });
    }
  };

  eventSource.onerror = () => {
    eventSource.close();
  };

  return () => eventSource.close();
}

export async function stopRefactoring(projectId: string) {
  const response = await fetch(`${API_BASE}/projects/${projectId}/stop`, {
    method: 'POST',
  });
  if (!response.ok) throw new Error('Failed to stop refactoring');
  return response.json();
}

export async function getIterations(projectId: string) {
  const response = await fetch(`${API_BASE}/projects/${projectId}/iterations`);
  if (!response.ok) throw new Error('Failed to get iterations');
  return response.json();
}

export async function getFinalReport(projectId: string) {
  const response = await fetch(`${API_BASE}/projects/${projectId}/final-report`);
  if (!response.ok) throw new Error('Failed to get final report');
  return response.json();
}
