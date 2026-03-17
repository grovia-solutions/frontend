import React, { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';
import { BarChart, Bar, Legend } from 'recharts';
import { PieChart, Pie, Cell } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { getVisibleCampaigns } from '@/lib/api';

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#a4de6c', '#d0ed57'];

const SpendTrendChart = ({ performanceData = [] }) => {
  const [campaignData, setCampaignData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchCampaignData();
  }, []);

  const fetchCampaignData = async () => {
    try {
      setIsLoading(true);
      const response = await getVisibleCampaigns();
      setCampaignData(response.data || []);
    } catch (err) {
      console.error('Error fetching campaign data:', err);
      setError('Failed to fetch campaign data');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin h-8 w-8 text-primary" />
      </div>
    );
  }

  if (error) {
    return <div className="text-red-500 text-center p-4">Error: {error}</div>;
  }

  if (!campaignData.length) {
    return <div className="text-muted-foreground text-center p-4">No campaign data available</div>;
  }

  // Transform data for visualization
  const channelSpend = campaignData.reduce((acc, curr) => {
    const channel = curr.channel;
    acc[channel] = (acc[channel] || 0) + (curr.spend || 0);
    return acc;
  }, {});

  const chartData = Object.entries(channelSpend).map(([channel, spend]) => ({
    channel,
    spend
  }));

  // Channel Performance Summary
  const channelPerformance = campaignData.reduce((acc, curr) => {
    const channel = curr.channel;
    if (!acc[channel]) {
      acc[channel] = { 
        channel, 
        clicks: 0, 
        conversions: 0, 
        revenue: 0,
        impressions: 0,
        spend: 0,
        ctr: 0,
        cpc: 0,
        cpa: 0,
        roi: 0,
        count: 0
      };
    }
    acc[channel].clicks += curr.clicks || 0;
    acc[channel].conversions += curr.conversions || 0;
    acc[channel].revenue += curr.revenue || 0;
    acc[channel].impressions += curr.impressions || 0;
    acc[channel].spend += curr.spend || 0;
    acc[channel].ctr += curr.ctr || 0;
    acc[channel].cpc += curr.cpc || 0;
    acc[channel].cpa += curr.cpa || 0;
    acc[channel].roi += curr.roi || 0;
    acc[channel].count += 1;
    return acc;
  }, {});

  const channelPerformanceData = Object.values(channelPerformance).map(channel => ({
    ...channel,
    ctr: +(channel.ctr / channel.count).toFixed(2),
    cpc: +(channel.cpc / channel.count).toFixed(2),
    cpa: +(channel.cpa / channel.count).toFixed(2),
    roi: +(channel.roi / channel.count).toFixed(2)
  }));

  // Cost Distribution by Channel
  const totalSpend = Object.values(channelSpend).reduce((sum, spend) => sum + spend, 0);
  const costDistributionData = Object.entries(channelSpend).map(([channel, spend]) => ({
    channel,
    value: +(spend / totalSpend * 100).toFixed(2)
  }));

  // Revenue vs. Spend by Channel
  const revenueSpendByChannel = campaignData.reduce((acc, curr) => {
    const channel = curr.channel;
    if (!acc[channel]) {
      acc[channel] = { channel, revenue: 0, spend: 0 };
    }
    acc[channel].revenue += curr.revenue || 0;
    acc[channel].spend += curr.spend || 0;
    return acc;
  }, {});

  const revenueSpendData = Object.values(revenueSpendByChannel);

  // Performance Metrics by Channel
  const performanceMetricsData = channelPerformanceData.map(channel => ({
    channel: channel.channel,
    CTR: channel.ctr,
    CPC: channel.cpc,
    CPA: channel.cpa,
    ROI: channel.roi
  }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Spend by Channel */}
        <Card>
          <CardHeader>
            <CardTitle>Spend by Channel</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="channel" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="spend" fill="#8884d8" name="Spend ($)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Cost Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Cost Distribution by Channel</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={costDistributionData}
                    dataKey="value"
                    nameKey="channel"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label={({ name, value }) => `${name}: ${value}%`}
                  >
                    {costDistributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Revenue vs Spend */}
        <Card>
          <CardHeader>
            <CardTitle>Revenue vs Spend by Channel</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueSpendData}>
                  <XAxis dataKey="channel" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="revenue" fill="#82ca9d" name="Revenue ($)" />
                  <Bar dataKey="spend" fill="#8884d8" name="Spend ($)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Channel Performance */}
        <Card>
          <CardHeader>
            <CardTitle>Channel Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={channelPerformanceData}>
                  <XAxis dataKey="channel" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="clicks" fill="#ffc658" name="Clicks" />
                  <Bar dataKey="conversions" fill="#ff7300" name="Conversions" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Performance Metrics */}
        <Card>
          <CardHeader>
            <CardTitle>Performance Metrics by Channel</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={performanceMetricsData}>
                  <XAxis dataKey="channel" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="CTR" fill="#8884d8" name="CTR (%)" />
                  <Bar dataKey="CPC" fill="#82ca9d" name="CPC ($)" />
                  <Bar dataKey="CPA" fill="#ffc658" name="CPA ($)" />
                  <Bar dataKey="ROI" fill="#ff7300" name="ROI (%)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Impressions and Clicks */}
        <Card>
          <CardHeader>
            <CardTitle>Impressions and Clicks by Channel</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={channelPerformanceData}>
                  <XAxis dataKey="channel" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="impressions" fill="#8884d8" name="Impressions" />
                  <Bar dataKey="clicks" fill="#82ca9d" name="Clicks" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SpendTrendChart;
