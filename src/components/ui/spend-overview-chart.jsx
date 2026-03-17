"use client";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

const chartData = [
  { month: "Jan", google: 3000, meta: 2400, amazon: 2000 },
  { month: "Feb", google: 3500, meta: 1398, amazon: 2210 },
  { month: "Mar", google: 9000, meta: 4800, amazon: 2290 },
  { month: "Apr", google: 4000, meta: 3908, amazon: 2000 },
  { month: "May", google: 4500, meta: 4800, amazon: 2181 },
  { month: "Jun", google: 5000, meta: 3800, amazon: 2500 },
];

const chartConfig = {
  google: {
    label: "Google",
    color: "hsl(var(--chart-1))",
  },
  meta: {
    label: "Meta",
    color: "hsl(var(--chart-2))",
  },
  amazon: {
    label: "Amazon",
    color: "hsl(var(--chart-3))",
  },
};

export default function SpendOverviewChart() {
  return (
    <ChartContainer config={chartConfig} className="w-full h-full">
      <LineChart
        data={chartData}
        margin={{
          left: -20,
          right: 10,
          top: 5,
          bottom: 5,
        }}
      >
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis
          dataKey="month"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tickFormatter={(value) => value.slice(0, 3)}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tickFormatter={(value) => `$${value / 1000}K`}
        />
        <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
        <Line dataKey="google" type="monotone" stroke="var(--color-google)" strokeWidth={2} dot={true} />
        <Line dataKey="meta" type="monotone" stroke="var(--color-meta)" strokeWidth={2} dot={true} />
        <Line dataKey="amazon" type="monotone" stroke="var(--color-amazon)" strokeWidth={2} dot={true} />
      </LineChart>
    </ChartContainer>
  );
}
