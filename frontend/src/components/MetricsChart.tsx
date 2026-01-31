import { 
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, Legend, ResponsiveContainer, ComposedChart 
} from 'recharts';
import { IterationMetrics } from '../lib/types';
import { cn } from '../lib/utils';

interface MetricsChartProps {
  metricsHistory: IterationMetrics[];
  className?: string;
}

export function MetricsChart({ metricsHistory, className }: MetricsChartProps) {
  if (metricsHistory.length === 0) {
    return (
      <div className={cn("flex items-center justify-center h-64 bg-muted/30 rounded-lg", className)}>
        <span className="text-muted-foreground">No metrics data yet</span>
      </div>
    );
  }

  const data = metricsHistory.map((m, idx) => ({
    iteration: `#${idx + 1}`,
    passRate: m.test_pass_rate,
    coverage: m.coverage || 0,
    tokens: m.tokens_used,
    cumulativeTokens: metricsHistory.slice(0, idx + 1).reduce((sum, x) => sum + x.tokens_used, 0),
  }));

  return (
    <div className={cn("space-y-6", className)}>
      {/* Pass Rate & Coverage Chart */}
      <div className="p-4 bg-card rounded-lg border">
        <h4 className="font-semibold mb-4 text-sm">Test Pass Rate & Coverage</h4>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
            <XAxis dataKey="iteration" className="text-xs" />
            <YAxis domain={[0, 100]} className="text-xs" />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'hsl(var(--card))', 
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px'
              }}
            />
            <Legend />
            <Line 
              type="monotone" 
              dataKey="passRate" 
              stroke="hsl(var(--primary))" 
              strokeWidth={2}
              dot={{ r: 4 }}
              name="Pass Rate %"
            />
            {data.some(d => d.coverage > 0) && (
              <Line 
                type="monotone" 
                dataKey="coverage" 
                stroke="#22c55e" 
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={{ r: 4 }}
                name="Coverage %"
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Token Usage Chart */}
      <div className="p-4 bg-card rounded-lg border">
        <h4 className="font-semibold mb-4 text-sm">Token Usage</h4>
        <ResponsiveContainer width="100%" height={200}>
          <ComposedChart data={data}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
            <XAxis dataKey="iteration" className="text-xs" />
            <YAxis className="text-xs" />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'hsl(var(--card))', 
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px'
              }}
              formatter={(value: any) => value?.toLocaleString?.() || value}
            />
            <Legend />
            <Bar 
              dataKey="tokens" 
              fill="hsl(var(--primary))" 
              opacity={0.6}
              name="Tokens per Iteration"
            />
            <Line 
              type="monotone" 
              dataKey="cumulativeTokens" 
              stroke="#f59e0b" 
              strokeWidth={2}
              dot={{ r: 4 }}
              name="Cumulative Tokens"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function MetricsSummary({ metricsHistory }: { metricsHistory: IterationMetrics[] }) {
  if (metricsHistory.length === 0) return null;

  const latest = metricsHistory[metricsHistory.length - 1];
  const totalTokens = metricsHistory.reduce((sum, m) => sum + m.tokens_used, 0);
  const totalFiles = metricsHistory.reduce((sum, m) => sum + m.files_modified, 0);
  const totalAdded = metricsHistory.reduce((sum, m) => sum + m.lines_added, 0);
  const totalRemoved = metricsHistory.reduce((sum, m) => sum + m.lines_removed, 0);

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div className="p-4 bg-card rounded-lg border text-center">
        <div className={cn(
          "text-2xl font-bold",
          latest.test_pass_rate >= 100 && "text-green-600",
          latest.test_pass_rate >= 80 && latest.test_pass_rate < 100 && "text-yellow-600",
          latest.test_pass_rate < 80 && "text-red-600"
        )}>
          {latest.test_pass_rate.toFixed(1)}%
        </div>
        <div className="text-xs text-muted-foreground mt-1">Pass Rate</div>
      </div>
      <div className="p-4 bg-card rounded-lg border text-center">
        <div className="text-2xl font-bold">{metricsHistory.length}</div>
        <div className="text-xs text-muted-foreground mt-1">Iterations</div>
      </div>
      <div className="p-4 bg-card rounded-lg border text-center">
        <div className="text-2xl font-bold">{totalTokens.toLocaleString()}</div>
        <div className="text-xs text-muted-foreground mt-1">Total Tokens</div>
      </div>
      <div className="p-4 bg-card rounded-lg border text-center">
        <div className="text-2xl font-bold text-green-600">+{totalAdded}</div>
        <div className="text-2xl font-bold text-red-600">-{totalRemoved}</div>
        <div className="text-xs text-muted-foreground mt-1">Lines Changed</div>
      </div>
    </div>
  );
}
