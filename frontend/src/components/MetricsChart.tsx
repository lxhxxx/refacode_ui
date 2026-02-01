import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, ComposedChart
} from 'recharts';
import { IterationMetrics } from '../lib/types';
import { cn } from '../lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";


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
    passRate: m.test_pass_rate ?? 0,
    coverage: m.coverage || 0,
    tokens: m.tokens_used ?? 0,
    cumulativeTokens: metricsHistory.slice(0, idx + 1).reduce((sum, x) => sum + x.tokens_used, 0),
  }));

  return (
    <div className={cn("space-y-6", className)}>
      {/* Pass Rate & Coverage Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Test Pass Rate & Coverage</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="iteration" className="text-xs" axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} className="text-xs" width={40} axisLine={false} tickLine={false} />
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
                  stroke="#3b82f6"
                  strokeWidth={3}
                  connectNulls={true}
                  activeDot={{ r: 6, fill: "#3b82f6" }}
                  dot={{ r: 4, fill: "#3b82f6", strokeWidth: 0 }}
                  name="Pass Rate %"
                />
                {data.some(d => d.coverage > 0) && (
                  <Line
                    type="monotone"
                    dataKey="coverage"
                    stroke="#22c55e"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    activeDot={{ r: 6, fill: "#22c55e" }}
                    dot={{ r: 4, fill: "#22c55e", strokeWidth: 0 }}
                    name="Coverage %"
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Token Usage Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Token Usage</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="iteration" className="text-xs" axisLine={false} tickLine={false} />
                <YAxis className="text-xs" width={40} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px'
                  }}
                  formatter={(value: any) => value?.toLocaleString?.() || value}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="tokens"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  activeDot={{ r: 6, fill: "#3b82f6" }}
                  dot={{ r: 4, fill: "#3b82f6", strokeWidth: 0 }}
                  name="Tokens per Iteration"
                />
                <Line
                  type="monotone"
                  dataKey="cumulativeTokens"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  activeDot={{ r: 6, fill: "#f59e0b" }}
                  dot={{ r: 4, fill: "#f59e0b", strokeWidth: 0 }}
                  name="Cumulative Tokens"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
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

      <Card className="flex flex-col">
        <CardContent className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className={cn(
            "text-2xl font-bold",
            latest.test_pass_rate >= 100 && "text-green-600",
            latest.test_pass_rate >= 80 && latest.test_pass_rate < 100 && "text-yellow-600",
            latest.test_pass_rate < 80 && "text-red-600"
          )}>
            {latest.test_pass_rate.toFixed(1)}%
          </div>
          <p className="text-xs text-muted-foreground mt-1">Pass Rate</p>
        </CardContent>
      </Card>
      <Card className="flex flex-col">
        <CardContent className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="text-2xl font-bold">{metricsHistory.length}</div>
          <p className="text-xs text-muted-foreground mt-1">Iterations</p>
        </CardContent>
      </Card>
      <Card className="flex flex-col">
        <CardContent className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="text-2xl font-bold">{totalTokens.toLocaleString()}</div>
          <p className="text-xs text-muted-foreground mt-1">Total Tokens</p>
        </CardContent>
      </Card>
      <Card className="flex flex-col">
        <CardContent className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="flex flex-col items-center gap-1">
            <div className="text-2xl font-bold text-green-600">+{totalAdded}</div>
            <div className="text-2xl font-bold text-red-600">-{totalRemoved}</div>
          </div>
          <p className="text-xs text-muted-foreground mt-1">Lines Changed</p>
        </CardContent>
      </Card>
    </div>
  );
}
