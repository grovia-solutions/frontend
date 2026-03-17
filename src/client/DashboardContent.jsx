"use client"

import { useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Users, TrendingUp, DollarSign, Eye,
  LineChart as LineChartIcon, PieChart as PieChartIcon, Upload, Loader2, CheckCircle, XCircle, FileText
} from "lucide-react"
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell 
} from "recharts"

const StatCard = ({ title, value, icon: Icon }) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent><div className="text-2xl font-bold">{value}</div></CardContent>
    </Card>
);

const ChartPlaceholder = ({ title, description, icon: Icon, data }) => (
  <Card>
    <CardHeader><CardTitle className="text-base">{title}</CardTitle><CardDescription className="text-xs">{description}</CardDescription></CardHeader>
    <CardContent className="h-[280px] flex flex-col items-center justify-center text-muted-foreground">
      {(!data || data.length === 0) ? (
        <><Icon className="h-12 w-12 mb-3 opacity-50" /><span className="text-sm text-center">No analytics data to display.</span></>
      ) : (
        <><Icon className="h-12 w-12 mb-3 opacity-60" /><span className="text-sm text-center">Chart for {title}</span></>
      )}
    </CardContent>
  </Card>
);

const performanceData = [
  { date: "2024-01", spend: 4000, impressions: 2400, clicks: 400 },
  { date: "2024-02", spend: 3000, impressions: 1398, clicks: 300 },
  { date: "2024-03", spend: 2000, impressions: 9800, clicks: 200 },
  { date: "2024-04", spend: 2780, impressions: 3908, clicks: 278 },
  { date: "2024-05", spend: 1890, impressions: 4800, clicks: 189 },
  { date: "2024-06", spend: 2390, impressions: 3800, clicks: 239 },
]

const demographicsData = [
  { name: "18-24", value: 30 },
  { name: "25-34", value: 40 },
  { name: "35-44", value: 20 },
  { name: "45+", value: 10 },
]

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042"]

export function DashboardContent({ 
  selectedCampaign,
  campaignAnalytics,
  onCsvUpload,
  processingState,
  clientName
}) {
  
  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) onCsvUpload(file);
  };

  const stats = useMemo(() => {
    const analyticsData = campaignAnalytics || {};
    const impressions = parseFloat(analyticsData.totalImpressions?.replace(/,/g, '') || 0);
    const clicks = parseFloat(analyticsData.totalClicks?.replace(/,/g, '') || 0);
    const ctr = impressions > 0 ? ((clicks / impressions) * 100).toFixed(2) + "%" : "0.00%";
    return {
      totalImpressions: parseInt(impressions).toLocaleString() || "0",
      totalClicks: parseInt(clicks).toLocaleString() || "0",
      totalSpend: parseFloat(analyticsData.totalSpend || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' }),
      overallCtr: ctr,
    };
  }, [campaignAnalytics]);

  const isProcessing = processingState.step === 'processing';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-semibold">Welcome, {clientName}</h1>
        <p className="text-sm text-muted-foreground mt-1">
          View your campaign performance and analytics
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Impressions" value={stats.totalImpressions} icon={Users} />
          <StatCard title="Total Clicks" value={stats.totalClicks} icon={Eye} />
          <StatCard title="Total Spend" value={stats.totalSpend} icon={DollarSign} />
          <StatCard title="Overall CTR" value={stats.overallCtr} icon={TrendingUp} />
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Campaign Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={performanceData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="spend" stroke="#8884d8" name="Spend" />
                  <Line type="monotone" dataKey="impressions" stroke="#82ca9d" name="Impressions" />
                  <Line type="monotone" dataKey="clicks" stroke="#ffc658" name="Clicks" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Audience Demographics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={demographicsData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {demographicsData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader><CardTitle>Upload Data</CardTitle><CardDescription>Upload a CSV with performance data to update analytics.</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <Button onClick={() => document.getElementById("csv-upload").click()}>
              <FileText className="mr-2 h-4 w-4" />
              Upload CSV
            </Button>
            <input
              id="csv-upload"
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleFileSelect}
              disabled={isProcessing}
            />
            {isProcessing && (<div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />{processingState.message}</div>)}
          </div>
          {(processingState.step === 'success' || processingState.step === 'error') && (
            <div className={`mt-4 p-3 rounded-md text-sm flex items-center gap-2 ${processingState.type === 'success' ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'}`}>
              {processingState.type === 'success' ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              {processingState.message}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}