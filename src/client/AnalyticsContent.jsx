import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';

// UI Components (assuming you have a UI library like shadcn/ui)
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

// Icons from lucide-react
import { 
    DollarSign, Eye, Target, TrendingUp, Percent, MousePointer, 
    BarChart2, Activity, AlertCircle, Loader2 
} from 'lucide-react';

// Charting Library: recharts
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ScatterChart, Scatter, PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  FunnelChart, Funnel, LabelList
} from 'recharts';

// =================================================================
// --- API Layer ---
// =================================================================

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: { 'Content-Type': 'application/json' },
    withCredentials: true
});

api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('authToken')?.replace(/^"(.*)"$/, '$1');
        if (token) {
            config.headers.Authorization = `Bearer ${token.trim()}`;
        } else if (!config.url.includes('/auth/login')) {
            window.location.href = '/login';
            return Promise.reject('No auth token available');
        }
        return config;
    },
    (error) => Promise.reject(error)
);

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401 || error.response?.status === 403) {
            localStorage.removeItem('authToken');
            localStorage.removeItem('user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

const getVisibleCampaigns = () => api.get('/analytics/campaigns');
const getCampaignAnalyticsSummary = (campaignId) => api.get(`/analytics/campaigns/${campaignId}`);
const getAllClientMetrics = () => api.get('/analytics/metrics/all-for-client');

// =================================================================
// --- Reusable UI Components ---
// =================================================================

const KpiCard = ({ title, value, icon: Icon, format = 'number', isLoading }) => {
  const formatValue = (val) => {
    if (val === null || val === undefined || isNaN(val)) return 'N/A';
    try {
      if (format === 'currency') return `$${parseFloat(val).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      if (format === 'percentage') return `${parseFloat(val).toFixed(2)}%`;
      if (format === 'number') return parseInt(val, 10).toLocaleString();
      return val;
    } catch (e) {
      return 'N/A';
    }
  };

  if (isLoading) {
    return (
      <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-4 w-4 rounded-sm" /></CardHeader><CardContent><Skeleton className="h-7 w-1/2" /></CardContent></Card>
    );
  }

  return (
    <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">{title}</CardTitle><Icon className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{formatValue(value)}</div></CardContent></Card>
  );
};

const ChartEmptyState = ({ message }) => (
  <div className="flex items-center justify-center h-full w-full text-muted-foreground bg-gray-50/50 rounded-lg min-h-[350px]"><p>{message}</p></div>
);

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

// =================================================================
// --- Main Analytics Dashboard Component ---
// =================================================================

const AnalyticsContent = () => {
  const [campaigns, setCampaigns] = useState([]);
  const [allMetrics, setAllMetrics] = useState([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState('');
  const [campaignSummary, setCampaignSummary] = useState(null);
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchInitialData = async () => {
      setIsPageLoading(true);
      setError(null);
      try {
        const [campaignsRes, allMetricsRes] = await Promise.all([ getVisibleCampaigns(), getAllClientMetrics() ]);
        const visibleCampaigns = campaignsRes.data || [];
        setCampaigns(visibleCampaigns);
        setAllMetrics(allMetricsRes.data || []);
        if (visibleCampaigns.length > 0) setSelectedCampaignId(visibleCampaigns[0].campaignId);
      } catch (err) {
        console.error("Failed to fetch initial analytics data:", err);
        setError("Could not load analytics data. Please try again later.");
      } finally {
        setIsPageLoading(false);
      }
    };
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (!selectedCampaignId) return;
    const fetchCampaignSummary = async () => {
      setIsSummaryLoading(true);
      setError(null);
      try {
        const summaryRes = await getCampaignAnalyticsSummary(selectedCampaignId);
        setCampaignSummary(summaryRes.data);
      } catch (err) {
        console.error(`Failed to fetch summary for campaign ${selectedCampaignId}:`, err);
        setError(`Could not load data for the selected campaign.`);
        setCampaignSummary(null);
      } finally {
        setIsSummaryLoading(false);
      }
    };
    fetchCampaignSummary();
  }, [selectedCampaignId]);

  const processedData = useMemo(() => {
    // === 1. DATA FOR KPI CARDS (from selected campaign) ===
    const performanceData = campaignSummary?.performanceData || [];
    const kpiData = {
      spend: parseFloat(campaignSummary?.totalSpend) || 0,
      impressions: parseInt(campaignSummary?.totalImpressions, 10) || 0,
      clicks: parseInt(campaignSummary?.totalClicks, 10) || 0,
      revenue: performanceData.reduce((sum, item) => sum + (parseFloat(item.revenue) || 0), 0),
      conversions: performanceData.reduce((sum, item) => sum + (parseInt(item.conversions, 10) || 0), 0),
    };
    kpiData.ctr = kpiData.impressions > 0 ? (kpiData.clicks / kpiData.impressions) * 100 : 0;
    kpiData.cpc = kpiData.clicks > 0 ? kpiData.spend / kpiData.clicks : 0;
    kpiData.cpa = kpiData.conversions > 0 ? kpiData.spend / kpiData.conversions : 0;
    kpiData.roi = kpiData.spend > 0 ? ((kpiData.revenue - kpiData.spend) / kpiData.spend) * 100 : 0;

    // === 2. AGGREGATED DATA ACROSS ALL CAMPAIGNS (from allMetrics) ===
    const campaignMap = new Map();
    allMetrics.forEach(metric => {
      const id = metric.campaignId;
      if (!campaignMap.has(id)) campaignMap.set(id, { name: campaigns.find(c => c.campaignId === id)?.campaignName || id, spend: 0, revenue: 0 });
      const campaign = campaignMap.get(id);
      campaign.spend += parseFloat(metric.spend) || 0;
      campaign.revenue += parseFloat(metric.revenue) || 0;
    });
    const campaignComparisonData = Array.from(campaignMap.values()).map(c => ({...c, roi: c.spend > 0 ? ((c.revenue - c.spend) / c.spend) * 100 : 0 }));
    const top10CampaignsByRoi = [...campaignComparisonData].sort((a,b) => b.roi - a.roi).slice(0, 10);

    // === 3. AGGREGATED DATA ACROSS ALL CHANNELS (from allMetrics) ===
    const channelMap = new Map();
    allMetrics.forEach(metric => {
      const name = metric.channel || 'Unknown';
      if (!channelMap.has(name)) channelMap.set(name, { name, spend: 0, revenue: 0, clicks: 0, impressions: 0, conversions: 0 });
      const channel = channelMap.get(name);
      channel.spend += parseFloat(metric.spend) || 0;
      channel.revenue += parseFloat(metric.revenue) || 0;
      channel.clicks += parseInt(metric.clicks, 10) || 0;
      channel.impressions += parseInt(metric.impressions, 10) || 0;
      channel.conversions += parseInt(metric.conversions, 10) || 0;
    });
    const channelComparisonData = Array.from(channelMap.values()).map(ch => ({ ...ch, roi: ch.spend > 0 ? ((ch.revenue - ch.spend) / ch.spend) * 100 : 0, ctr: ch.impressions > 0 ? (ch.clicks / ch.impressions) * 100 : 0, cpc: ch.clicks > 0 ? ch.spend / ch.clicks : 0 }));
    const channelRevenueByCampaign = Array.from(channelMap.values()).map(ch => ({name: ch.name, value: ch.revenue}));
    const top5ChannelsForRadar = [...channelComparisonData].sort((a, b) => b.revenue - a.revenue).slice(0, 5);
    const radarData = ['Revenue', 'Spend', 'ROI', 'CTR'].map(metric => {
        const entry = { metric };
        top5ChannelsForRadar.forEach(ch => { entry[ch.name] = Math.round(ch[metric.toLowerCase()]); });
        return entry;
    });

    // === 4. DETAILED DATA FOR SELECTED CAMPAIGN (from performanceData) ===
    const selectedCampaignChannelPerformance = performanceData.map(d => ({ name: d.channel, Spend: parseFloat(d.spend), Revenue: parseFloat(d.revenue) })).sort((a, b) => b.Revenue - a.Revenue);
    const selectedCampaignMultiMetric = performanceData.map(d => ({
        name: d.channel,
        CTR: parseFloat(d.ctr),
        ROI: parseFloat(d.roi),
        ConversionRate: (d.clicks > 0 ? (d.conversions / d.clicks) * 100 : 0),
    }));
    const funnelData = kpiData.clicks > 0 ? [{ name: 'Clicks', value: kpiData.clicks }, { name: 'Conversions', value: kpiData.conversions }] : [];
    const costMetricsData = performanceData.map(d => ({ name: d.channel, CPC: parseFloat(d.cpc), CPA: parseFloat(d.cpa) }));
    
    return { 
        kpiData, campaignComparisonData, top10CampaignsByRoi, channelComparisonData, 
        radarData, top5ChannelsForRadar, selectedCampaignChannelPerformance,
        channelRevenueByCampaign, selectedCampaignMultiMetric, funnelData, costMetricsData
    };
  }, [campaignSummary, allMetrics, campaigns]);

  if (isPageLoading) return (<div className="p-8 flex items-center justify-center h-screen"><Loader2 className="h-12 w-12 animate-spin text-primary" /><p className="ml-4 text-lg text-muted-foreground">Loading Analytics Dashboard...</p></div>);
  if (error && !isPageLoading) return (<div className="p-8 flex flex-col items-center justify-center h-screen bg-red-50 text-red-700"><AlertCircle className="h-16 w-16 mb-4" /><h2 className="text-2xl font-bold">An Error Occurred</h2><p>{error}</p></div>);

  return (
    <div className="space-y-6 p-4 md:p-8 bg-gray-50 min-h-screen">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div><h1 className="text-3xl font-bold text-gray-900">Client Analytics Dashboard</h1><p className="text-muted-foreground">Explore campaign performance and key metrics.</p></div>
      </header>

      {/* KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        <KpiCard title="Total Spend" value={processedData.kpiData.spend} icon={DollarSign} format="currency" isLoading={isSummaryLoading} /><KpiCard title="Total Revenue" value={processedData.kpiData.revenue} icon={BarChart2} format="currency" isLoading={isSummaryLoading} /><KpiCard title="ROI" value={processedData.kpiData.roi} icon={TrendingUp} format="percentage" isLoading={isSummaryLoading} /><KpiCard title="Impressions" value={processedData.kpiData.impressions} icon={Eye} format="number" isLoading={isSummaryLoading} /><KpiCard title="Clicks" value={processedData.kpiData.clicks} icon={MousePointer} format="number" isLoading={isSummaryLoading} /><KpiCard title="CTR" value={processedData.kpiData.ctr} icon={Percent} format="percentage" isLoading={isSummaryLoading} /><KpiCard title="Conversions" value={processedData.kpiData.conversions} icon={Target} format="number" isLoading={isSummaryLoading} /><KpiCard title="Avg. CPC" value={processedData.kpiData.cpc} icon={MousePointer} format="currency" isLoading={isSummaryLoading} /><KpiCard title="Avg. CPA" value={processedData.kpiData.cpa} icon={Activity} format="currency" isLoading={isSummaryLoading} />
      </section>

      {/* Section 1: High-Level Performance (All Campaigns) */}
      <div className="pt-6"><h2 className="text-2xl font-bold text-gray-800">High-Level Performance (All Campaigns)</h2><hr className="my-4" /></div>
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card><CardHeader><CardTitle>Top 10 Campaigns by ROI</CardTitle></CardHeader><CardContent>{processedData.top10CampaignsByRoi.length > 0 ? <ResponsiveContainer width="100%" height={350}><BarChart data={processedData.top10CampaignsByRoi} layout="vertical"><CartesianGrid strokeDasharray="3 3" /><XAxis type="number" unit="%" /><YAxis dataKey="name" type="category" width={120} interval={0} /><Tooltip formatter={(v) => `${v.toFixed(2)}%`} /><Bar dataKey="roi" fill="#00C49F" name="ROI" /></BarChart></ResponsiveContainer> : <ChartEmptyState message="No campaigns to compare." />}</CardContent></Card>
        <Card><CardHeader><CardTitle>Campaign Spend Comparison</CardTitle></CardHeader><CardContent>{processedData.campaignComparisonData.length > 1 ? <ResponsiveContainer width="100%" height={350}><BarChart data={processedData.campaignComparisonData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" angle={-45} textAnchor="end" height={80} interval={0} /><YAxis unit="$" /><Tooltip formatter={(v) => `$${v.toLocaleString()}`} /><Bar dataKey="spend" fill="#8884d8" name="Spend" /></BarChart></ResponsiveContainer> : <ChartEmptyState message="At least two campaigns needed for comparison." />}</CardContent></Card>
        <Card><CardHeader><CardTitle>Campaign Efficiency (Revenue vs Spend)</CardTitle></CardHeader><CardContent>{processedData.campaignComparisonData.length > 0 ? <ResponsiveContainer width="100%" height={350}><ScatterChart><CartesianGrid /><XAxis type="number" dataKey="spend" name="Spend" unit="$" /><YAxis type="number" dataKey="revenue" name="Revenue" unit="$" /><Tooltip cursor={{ strokeDasharray: '3 3' }} formatter={(v) => `$${v.toLocaleString()}`} /><Scatter name="Campaigns" data={processedData.campaignComparisonData} fill="#FF8042" /></ScatterChart></ResponsiveContainer> : <ChartEmptyState message="No campaign data to display." />}</CardContent></Card>
        <Card><CardHeader><CardTitle>Campaign Spend vs. Revenue</CardTitle></CardHeader><CardContent>{processedData.campaignComparisonData.length > 0 ? <ResponsiveContainer width="100%" height={350}><BarChart data={processedData.campaignComparisonData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" angle={-45} textAnchor="end" height={80} interval={0} /><YAxis unit="$" /><Tooltip formatter={(v) => `$${v.toLocaleString()}`} /><Legend /><Bar dataKey="spend" fill="#FF8042" name="Spend" /><Bar dataKey="revenue" fill="#82ca9d" name="Revenue" /></BarChart></ResponsiveContainer> : <ChartEmptyState message="No campaign data to display." />}</CardContent></Card>
      </section>

      {/* Section 2: Channel Analysis (All Campaigns) */}
      <div className="pt-6"><h2 className="text-2xl font-bold text-gray-800">Channel Analysis (All Campaigns)</h2><hr className="my-4" /></div>
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card><CardHeader><CardTitle>Channel ROI Comparison</CardTitle></CardHeader><CardContent>{processedData.channelComparisonData.length > 0 ? <ResponsiveContainer width="100%" height={350}><BarChart data={processedData.channelComparisonData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis unit="%" /><Tooltip formatter={(v) => `${v.toFixed(2)}%`} /><Bar dataKey="roi" name="ROI" fill="#00C49F" /></BarChart></ResponsiveContainer> : <ChartEmptyState message="No channel data available." />}</CardContent></Card>
        <Card><CardHeader><CardTitle>CTR vs. CPC by Channel</CardTitle></CardHeader><CardContent>{processedData.channelComparisonData.length > 0 ? <ResponsiveContainer width="100%" height={350}><ScatterChart><CartesianGrid /><XAxis type="number" dataKey="ctr" name="CTR" unit="%" /><YAxis type="number" dataKey="cpc" name="CPC" unit="$" /><Tooltip cursor={{ strokeDasharray: '3 3' }} /><Scatter name="Channels" data={processedData.channelComparisonData} fill="#ffc658" /></ScatterChart></ResponsiveContainer> : <ChartEmptyState message="No channel data available." />}</CardContent></Card>
        <Card><CardHeader><CardTitle>Total Revenue by Channel</CardTitle></CardHeader><CardContent>{processedData.channelRevenueByCampaign.filter(d => d.value > 0).length > 0 ? <ResponsiveContainer width="100%" height={350}><PieChart><Pie data={processedData.channelRevenueByCampaign} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={120} label>{processedData.channelRevenueByCampaign.map((e, i) => <Cell key={`cell-${i}`} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip formatter={(v) => `$${v.toLocaleString()}`} /><Legend /></PieChart></ResponsiveContainer> : <ChartEmptyState message="No revenue data to display." />}</CardContent></Card>
        <Card><CardHeader><CardTitle>Top 5 Channels Performance Radar</CardTitle></CardHeader><CardContent>{processedData.top5ChannelsForRadar.length > 0 ? <ResponsiveContainer width="100%" height={350}><RadarChart cx="50%" cy="50%" outerRadius="80%" data={processedData.radarData}><PolarGrid /><PolarAngleAxis dataKey="metric" /><PolarRadiusAxis /><Tooltip /><Legend />{processedData.top5ChannelsForRadar.map((ch, i) => <Radar key={ch.name} name={ch.name} dataKey={ch.name} stroke={COLORS[i % COLORS.length]} fill={COLORS[i % COLORS.length]} fillOpacity={0.2} />)}</RadarChart></ResponsiveContainer> : <ChartEmptyState message="Not enough channel data for a radar analysis." />}</CardContent></Card>
      </section>
      
      {/* Section 3: Detailed Breakdown for Selected Campaign */}
      <div className="pt-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <h2 className="text-2xl font-bold text-gray-800">Detailed Breakdown for: <span className="text-primary">{campaigns.find(c => c.campaignId === selectedCampaignId)?.campaignName || "..."}</span></h2>
            <div className="w-full md:w-72">{campaigns.length > 0 ? (<Select value={selectedCampaignId} onValueChange={setSelectedCampaignId}><SelectTrigger><SelectValue placeholder="Select a campaign..." /></SelectTrigger><SelectContent>{campaigns.map(c => <SelectItem key={c.campaignId} value={c.campaignId}>{c.campaignName}</SelectItem>)}</SelectContent></Select>) : <Skeleton className="h-10 w-full" />}</div>
        </div>
        <hr className="my-4" />
      </div>
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card><CardHeader><CardTitle>Key Metrics by Channel</CardTitle><CardDescription>CTR, Conversion Rate, and ROI</CardDescription></CardHeader><CardContent>{isSummaryLoading ? <Skeleton className="h-[350px] w-full" /> : processedData.selectedCampaignMultiMetric.length > 0 ? <ResponsiveContainer width="100%" height={350}><BarChart data={processedData.selectedCampaignMultiMetric}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis unit="%" /><Tooltip formatter={(v) => `${v.toFixed(2)}%`} /><Legend /><Bar dataKey="CTR" fill="#8884d8" /><Bar dataKey="ConversionRate" fill="#82ca9d" /><Bar dataKey="ROI" fill="#ffc658" /></BarChart></ResponsiveContainer> : <ChartEmptyState message="No data for this campaign." />}</CardContent></Card>
        <Card><CardHeader><CardTitle>Cost Per Click (CPC) vs. Cost Per Acquisition (CPA)</CardTitle></CardHeader><CardContent>{isSummaryLoading ? <Skeleton className="h-[350px] w-full" /> : processedData.costMetricsData.length > 0 ? <ResponsiveContainer width="100%" height={350}><BarChart data={processedData.costMetricsData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis unit="$" /><Tooltip formatter={(v) => `$${v.toFixed(2)}`} /><Legend /><Bar dataKey="CPC" fill="#FF8042" /><Bar dataKey="CPA" fill="#0088FE" /></BarChart></ResponsiveContainer> : <ChartEmptyState message="No cost data for this campaign." />}</CardContent></Card>
        <Card className="lg:col-span-2"><CardHeader><CardTitle>Clicks to Conversions Funnel</CardTitle></CardHeader><CardContent>{isSummaryLoading ? <Skeleton className="h-[350px] w-full" /> : processedData.funnelData.length > 0 ? <ResponsiveContainer width="100%" height={350}><FunnelChart><Tooltip /><Funnel data={processedData.funnelData} dataKey="value" nameKey="name"><LabelList position="right" fill="#000" stroke="none" dataKey="value" formatter={(v) => v.toLocaleString()} /><LabelList position="center" fill="#fff" stroke="none" dataKey="name" /></Funnel></FunnelChart></ResponsiveContainer> : <ChartEmptyState message="No clicks or conversions data for this campaign." />}</CardContent></Card>
        <Card className="lg:col-span-2"><CardHeader><CardTitle>Campaign Spend vs. Revenue</CardTitle></CardHeader><CardContent>{isSummaryLoading ? <Skeleton className="h-[350px] w-full" /> : processedData.selectedCampaignChannelPerformance.length > 0 ? <ResponsiveContainer width="100%" height={350}><BarChart data={processedData.selectedCampaignChannelPerformance}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis unit="$" /><Tooltip formatter={(v) => `$${v.toLocaleString()}`} /><Legend /><Bar dataKey="Spend" fill="#FF8042" name="Spend" /><Bar dataKey="Revenue" fill="#82ca9d" name="Revenue" /></BarChart></ResponsiveContainer> : <ChartEmptyState message="No spend or revenue data for this campaign." />}</CardContent></Card>
      </section>
    </div>
  );
};

export default AnalyticsContent;