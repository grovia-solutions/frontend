// src/app/manager/AnalyticsContent.jsx

"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage } from "@/components/ui/breadcrumb";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { 
    DollarSign, Eye, Target, TrendingUp, Percent, MousePointer, 
    BarChart2, Activity, AlertCircle, Loader2 
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ScatterChart, Scatter, PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  FunnelChart, Funnel, LabelList
} from 'recharts';
import { getVisibleCampaigns, getCampaignAnalyticsSummary, getAllClientMetrics } from '@/lib/api';
import { toast } from "sonner";

// --- Reusable UI Components ---
const KpiCard = ({ title, value, icon: Icon, format = 'number', isLoading }) => {
  const formatValue = (val) => {
    if (val === null || val === undefined || isNaN(val)) return 'N/A';
    try {
      if (format === 'currency') return `$${parseFloat(val).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      if (format === 'percentage') return `${parseFloat(val).toFixed(2)}%`;
      if (format === 'number') return parseInt(val, 10).toLocaleString();
      return val;
    } catch (e) { return 'N/A'; }
  };
  if (isLoading) return <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-4 w-4 rounded-sm" /></CardHeader><CardContent><Skeleton className="h-7 w-1/2" /></CardContent></Card>;
  return <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">{title}</CardTitle><Icon className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{formatValue(value)}</div></CardContent></Card>;
};
const ChartEmptyState = ({ message }) => <div className="flex items-center justify-center h-full w-full text-muted-foreground bg-gray-50/50 rounded-lg min-h-[350px]"><p>{message}</p></div>;
const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

// --- Main Analytics Component for Manager ---
export default function AnalyticsContent({ clients = [], campaigns = [] }) {
  const [selectedClientId, setSelectedClientId] = useState(null);
  const [selectedCampaignId, setSelectedCampaignId] = useState('');
  const [allMetrics, setAllMetrics] = useState([]);
  const [campaignSummary, setCampaignSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchInitialData = async () => {
      setIsPageLoading(true);
      try {
        const allMetricsRes = await getAllClientMetrics();
        setAllMetrics(allMetricsRes.data || []);
      } catch (err) {
        toast.error("Could not load overall metrics for your clients.");
        setError("Could not load initial data.");
      } finally {
        setIsPageLoading(false);
      }
    };
    fetchInitialData();
  }, []);

  const availableCampaigns = useMemo(() => {
    if (!selectedClientId) return [];
    return campaigns.filter(c => c.clientId === selectedClientId);
  }, [campaigns, selectedClientId]);

  useEffect(() => {
    setSelectedCampaignId('');
    setCampaignSummary(null);
  }, [selectedClientId]);

  useEffect(() => {
    if (!selectedCampaignId) { setCampaignSummary(null); return; }
    const fetchCampaignSummary = async () => {
      setIsLoading(true); setError(null);
      try {
        const summaryRes = await getCampaignAnalyticsSummary(selectedCampaignId);
        setCampaignSummary(summaryRes.data);
      } catch (err) {
        setError(`Could not load data for the selected campaign.`);
        setCampaignSummary(null);
      } finally {
        setIsLoading(false);
      }
    };
    fetchCampaignSummary();
  }, [selectedCampaignId]);

  const processedData = useMemo(() => {
    const metricsForSelectedClient = selectedClientId ? allMetrics.filter(m => m.clientId === selectedClientId) : [];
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

    const campaignMap = new Map();
    metricsForSelectedClient.forEach(metric => {
      const id = metric.campaignId;
      if (!campaignMap.has(id)) campaignMap.set(id, { name: campaigns.find(c => c.campaignId === id)?.campaignName || id, spend: 0, revenue: 0 });
      const campaign = campaignMap.get(id);
      campaign.spend += parseFloat(metric.spend) || 0;
      campaign.revenue += parseFloat(metric.revenue) || 0;
    });
    const campaignComparisonData = Array.from(campaignMap.values()).map(c => ({...c, roi: c.spend > 0 ? ((c.revenue - c.spend) / c.spend) * 100 : 0 }));
    const top10CampaignsByRoi = [...campaignComparisonData].sort((a,b) => b.roi - a.roi).slice(0, 10);

    const channelMap = new Map();
    metricsForSelectedClient.forEach(metric => {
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
        top5ChannelsForRadar.forEach(ch => { entry[ch.name] = Math.round(ch[metric.toLowerCase()] || 0); });
        return entry;
    });

    const selectedCampaignChannelPerformance = performanceData.map(d => ({ name: d.channel, Spend: parseFloat(d.spend), Revenue: parseFloat(d.revenue) })).sort((a, b) => b.Revenue - a.Revenue);
    const selectedCampaignMultiMetric = performanceData.map(d => ({ name: d.channel, CTR: parseFloat(d.ctr), ROI: parseFloat(d.roi), ConversionRate: (d.clicks > 0 ? (d.conversions / d.clicks) * 100 : 0) }));
    const funnelData = kpiData.clicks > 0 ? [{ name: 'Clicks', value: kpiData.clicks }, { name: 'Conversions', value: kpiData.conversions }] : [];
    const costMetricsData = performanceData.map(d => ({ name: d.channel, CPC: parseFloat(d.cpc), CPA: parseFloat(d.cpa) }));
    
    return { kpiData, campaignComparisonData, top10CampaignsByRoi, channelComparisonData, radarData, top5ChannelsForRadar, selectedCampaignChannelPerformance, channelRevenueByCampaign, selectedCampaignMultiMetric, funnelData, costMetricsData };
  }, [campaignSummary, allMetrics, campaigns, selectedClientId]);

  if (isPageLoading) return <div className="p-8 flex items-center justify-center h-screen"><Loader2 className="h-12 w-12 animate-spin text-primary" /><p className="ml-4 text-lg text-muted-foreground">Loading Analytics...</p></div>;
  if (error) return <div className="p-8 flex flex-col items-center justify-center h-screen bg-red-50 text-red-700"><AlertCircle className="h-16 w-16 mb-4" /><h2 className="text-2xl font-bold">An Error Occurred</h2><p>{error}</p></div>;

  return (
    <SidebarInset>
      <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>Analytics</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex flex-1 flex-col gap-6 p-6">
        <div>
          <h1 className="text-2xl font-semibold">Campaign Analytics</h1>
          <p className="text-sm text-muted-foreground mt-1">Select a client and campaign to view performance metrics.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select onValueChange={setSelectedClientId} value={selectedClientId || ''}>
            <SelectTrigger><SelectValue placeholder="Select a Client..." /></SelectTrigger>
            <SelectContent>{clients.map(client => <SelectItem key={client.id} value={client.id}>{client.name}</SelectItem>)}</SelectContent>
          </Select>
          <Select onValueChange={setSelectedCampaignId} value={selectedCampaignId || ''} disabled={!selectedClientId}>
            <SelectTrigger><SelectValue placeholder="Select a Campaign..." /></SelectTrigger>
            <SelectContent>
              {availableCampaigns.length > 0 ? 
                availableCampaigns.map(campaign => <SelectItem key={campaign.campaignId} value={campaign.campaignId}>{campaign.campaignName}</SelectItem>) :
                <div className="p-2 text-center text-sm text-muted-foreground">No campaigns for this client.</div>
              }
            </SelectContent>
          </Select>
        </div>
        
        {/* ✅ THIS IS THE CORRECTED, FULL RENDER BLOCK */}
        {!selectedClientId ? (
          <div className="text-center py-20 text-muted-foreground bg-gray-50 rounded-lg"><p>Please select a client to view their analytics.</p></div>
        ) : isLoading ? (
          <div className="flex justify-center items-center py-10"><Loader2 className="h-8 w-8 animate-spin text-primary" /><span className="ml-2">Loading analytics...</span></div>
        ) : (
          <div className="space-y-6">
            {/* Section 1: High-Level Performance (Selected Client) */}
            <div className="pt-6"><h2 className="text-2xl font-bold text-gray-800">High-Level Performance for {clients.find(c => c.id === selectedClientId)?.name}</h2><hr className="my-4" /></div>
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card><CardHeader><CardTitle>Top Campaigns by ROI</CardTitle></CardHeader><CardContent>{processedData.top10CampaignsByRoi.length > 0 ? <ResponsiveContainer width="100%" height={350}><BarChart data={processedData.top10CampaignsByRoi} layout="vertical"><CartesianGrid strokeDasharray="3 3" /><XAxis type="number" unit="%" /><YAxis dataKey="name" type="category" width={120} interval={0} /><Tooltip formatter={(v) => `${v.toFixed(2)}%`} /><Bar dataKey="roi" fill="#00C49F" name="ROI" /></BarChart></ResponsiveContainer> : <ChartEmptyState message="No campaigns to compare." />}</CardContent></Card>
              <Card><CardHeader><CardTitle>Campaign Spend vs. Revenue</CardTitle></CardHeader><CardContent>{processedData.campaignComparisonData.length > 0 ? <ResponsiveContainer width="100%" height={350}><BarChart data={processedData.campaignComparisonData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" angle={-45} textAnchor="end" height={80} interval={0} /><YAxis unit="$" /><Tooltip formatter={(v) => `$${v.toLocaleString()}`} /><Legend /><Bar dataKey="spend" fill="#FF8042" name="Spend" /><Bar dataKey="revenue" fill="#82ca9d" name="Revenue" /></BarChart></ResponsiveContainer> : <ChartEmptyState message="No campaign data to display." />}</CardContent></Card>
            </section>

            {/* Section 2: Detailed Breakdown for Selected Campaign */}
            {!selectedCampaignId ? (
              <div className="text-center py-10 text-muted-foreground"><p>Please select a campaign to see its detailed breakdown.</p></div>
            ) : (
              <>
                <div className="pt-6"><h2 className="text-2xl font-bold text-gray-800">Detailed Breakdown for: <span className="text-primary">{campaigns.find(c => c.campaignId === selectedCampaignId)?.campaignName}</span></h2><hr className="my-4" /></div>
                <section className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                  <KpiCard title="Total Spend" value={processedData.kpiData.spend} icon={DollarSign} format="currency" isLoading={isLoading} />
                  <KpiCard title="Total Revenue" value={processedData.kpiData.revenue} icon={BarChart2} format="currency" isLoading={isLoading} />
                  <KpiCard title="ROI" value={processedData.kpiData.roi} icon={TrendingUp} format="percentage" isLoading={isLoading} />
                  <KpiCard title="Impressions" value={processedData.kpiData.impressions} icon={Eye} format="number" isLoading={isLoading} />
                  <KpiCard title="Clicks" value={processedData.kpiData.clicks} icon={MousePointer} format="number" isLoading={isLoading} />
                </section>
                <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card><CardHeader><CardTitle>Key Metrics by Channel</CardTitle><CardDescription>CTR, Conversion Rate, and ROI</CardDescription></CardHeader><CardContent>{isLoading ? <Skeleton className="h-[350px] w-full" /> : processedData.selectedCampaignMultiMetric.length > 0 ? <ResponsiveContainer width="100%" height={350}><BarChart data={processedData.selectedCampaignMultiMetric}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis unit="%" /><Tooltip formatter={(v) => `${v.toFixed(2)}%`} /><Legend /><Bar dataKey="CTR" fill="#8884d8" /><Bar dataKey="ConversionRate" fill="#82ca9d" /><Bar dataKey="ROI" fill="#ffc658" /></BarChart></ResponsiveContainer> : <ChartEmptyState message="No data for this campaign." />}</CardContent></Card>
                  <Card><CardHeader><CardTitle>Cost Per Click (CPC) vs. Cost Per Acquisition (CPA)</CardTitle></CardHeader><CardContent>{isLoading ? <Skeleton className="h-[350px] w-full" /> : processedData.costMetricsData.length > 0 ? <ResponsiveContainer width="100%" height={350}><BarChart data={processedData.costMetricsData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis unit="$" /><Tooltip formatter={(v) => `$${v.toFixed(2)}`} /><Legend /><Bar dataKey="CPC" fill="#FF8042" /><Bar dataKey="CPA" fill="#0088FE" /></BarChart></ResponsiveContainer> : <ChartEmptyState message="No cost data for this campaign." />}</CardContent></Card>
                </section>
              </>
            )}
          </div>
        )}
      </div>
    </SidebarInset>
  );
}