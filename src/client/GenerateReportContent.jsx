"use client"

import React, { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { FileOutput, Download, Loader2, FileText, Table } from "lucide-react"

// --- Import required libraries & API functions ---
import { jsPDF } from "jspdf"
import autoTable from 'jspdf-autotable'
import html2canvas from 'html2canvas'
import * as XLSX from 'xlsx'
import { getCampaignAnalyticsSummary, getAllClientMetrics } from "../lib/api" // Adjust this path if your api.js is elsewhere

// --- Import ALL Recharts components needed for the charts ---
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ScatterChart, Scatter, PieChart, Pie, Cell, RadarChart, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, Radar, FunnelChart, Funnel, LabelList
} from 'recharts';

// --- Data processing logic to mirror AnalyticsContent.jsx ---
const processAnalyticsData = (campaignSummary, allMetrics, campaigns) => {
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
    const channelRevenueByChannel = Array.from(channelMap.values()).map(ch => ({name: ch.name, value: ch.revenue}));
    const top5ChannelsForRadar = [...channelComparisonData].sort((a, b) => b.revenue - a.revenue).slice(0, 5);
    const radarData = ['Revenue', 'Spend', 'ROI', 'CTR'].map(metric => {
        const entry = { metric };
        top5ChannelsForRadar.forEach(ch => { entry[ch.name] = Math.round(ch[metric.toLowerCase()] ?? 0); });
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
        channelRevenueByChannel, selectedCampaignMultiMetric, funnelData, costMetricsData
    };
};

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];


export function GenerateReportContent({ clientCampaigns }) {
  const [selectedCampaignId, setSelectedCampaignId] = useState("")
  const [dateRange, setDateRange] = useState("30d")
  const [reportFormat, setReportFormat] = useState("")
  const [isGenerating, setIsGenerating] = useState(false)
  const [reportData, setReportData] = useState(null);

  const dateRanges = [
    { value: "7d", label: "Last 7 days" },
    { value: "30d", label: "Last 30 days" },
    { value: "90d", label: "Last 90 days" },
  ]

  const reportFormats = [
    { value: "pdf", label: "PDF Document", icon: FileText },
    { value: "excel", label: "Excel Spreadsheet", icon: Table },
  ]

  const isFormValid = selectedCampaignId && dateRange && reportFormat

  const generateExcelReport = (data, info) => {
    // Excel generation remains the same, focused on raw data
    const wb = XLSX.utils.book_new();
    const kpiSummaryData = [
      ["Metric", "Value"],
      ["Total Spend", data.kpiData.spend.toLocaleString('en-US', { style: 'currency', currency: 'USD' })],
      ["Total Revenue", data.kpiData.revenue.toLocaleString('en-US', { style: 'currency', currency: 'USD' })],
      ["Return on Investment (ROI)", `${data.kpiData.roi.toFixed(2)}%`],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(kpiSummaryData), "KPI Summary");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.selectedCampaignMultiMetric), "Channel Metrics (Selected)");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.channelComparisonData), "All Channels Comparison");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.campaignComparisonData), "All Campaigns Comparison");
    XLSX.writeFile(wb, `${info.name}_Report_${info.date}.xlsx`);
  }

  const generatePdfReport = async (data, info) => {
    const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
    let yPos = 20;
    const pageMargin = 15;
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const contentWidth = pageWidth - (pageMargin * 2);

    const addSectionHeader = (title) => {
      if (yPos > pageHeight - 30) {
          doc.addPage();
          yPos = 20;
      }
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text(title, pageMargin, yPos);
      yPos += 8;
      doc.setDrawColor(180, 180, 180);
      doc.line(pageMargin, yPos, pageWidth - pageMargin, yPos);
      yPos += 10;
    }

    // --- Title ---
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text(`Analytics Report`, pageWidth / 2, yPos, { align: 'center' });
    yPos += 10;
    doc.setFontSize(14);
    doc.setFont('helvetica', 'normal');
    doc.text(`Campaign: ${info.name}`, pageWidth / 2, yPos, { align: 'center' });
    yPos += 8;
    doc.setFontSize(12);
    doc.setTextColor(150);
    doc.text(`Generated on: ${info.date}`, pageWidth / 2, yPos, { align: 'center' });
    yPos += 20;

    // --- KPI Summary Table ---
    addSectionHeader(`KPI Summary (for ${info.name})`);
    autoTable(doc, {
        startY: yPos,
        head: [['Metric', 'Value']],
        body: [
            ["Total Spend", data.kpiData.spend.toLocaleString('en-US', { style: 'currency', currency: 'USD' })],
            ["Total Revenue", data.kpiData.revenue.toLocaleString('en-US', { style: 'currency', currency: 'USD' })],
            ["ROI", `${data.kpiData.roi.toFixed(2)}%`],
            ["Impressions", data.kpiData.impressions.toLocaleString()],
            ["Clicks", data.kpiData.clicks.toLocaleString()],
            ["CTR", `${data.kpiData.ctr.toFixed(2)}%`],
            ["Conversions", data.kpiData.conversions.toLocaleString()],
            ["Avg. CPC", data.kpiData.cpc.toLocaleString('en-US', { style: 'currency', currency: 'USD' })],
            ["Avg. CPA", data.kpiData.cpa.toLocaleString('en-US', { style: 'currency', currency: 'USD' })],
        ],
        theme: 'striped',
        headStyles: { fillColor: [22, 160, 133] },
        margin: { left: pageMargin, right: pageMargin }
    });
    yPos = doc.lastAutoTable.finalY + 15;

    // --- Function to add a chart to the PDF ---
    const addChartToPdf = async (elementId, title) => {
        const chartElement = document.getElementById(elementId);
        if (!chartElement) {
            console.warn(`Chart element not found: ${elementId}`);
            return;
        }

        const canvas = await html2canvas(chartElement, { scale: 2, backgroundColor: null });
        const imgData = canvas.toDataURL('image/png');
        const imgProps = doc.getImageProperties(imgData);
        const imgHeight = (imgProps.height * contentWidth) / imgProps.width;

        if (yPos + imgHeight + 20 > pageHeight) {
            doc.addPage();
            yPos = 20;
        }

        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text(title, pageMargin, yPos);
        yPos += 6;
        doc.addImage(imgData, 'PNG', pageMargin, yPos, contentWidth, imgHeight, '', 'FAST');
        yPos += imgHeight + 15;
    };
    
    // --- Section 1: High-Level Performance (All Campaigns) ---
    doc.addPage();
    yPos = 20;
    addSectionHeader("High-Level Performance (All Campaigns)");
    await addChartToPdf('pdf-chart-top-roi', 'Top 10 Campaigns by ROI');
    await addChartToPdf('pdf-chart-spend-revenue-all', 'Campaign Spend vs. Revenue');
    
    // --- Section 2: Channel Analysis (All Campaigns) ---
    addSectionHeader("Channel Analysis (All Campaigns)");
    await addChartToPdf('pdf-chart-channel-roi', 'Channel ROI Comparison');
    await addChartToPdf('pdf-chart-channel-revenue-pie', 'Total Revenue by Channel');
    await addChartToPdf('pdf-chart-channel-radar', 'Top 5 Channels Performance Radar');
    
    // --- Section 3: Detailed Breakdown for Selected Campaign ---
    doc.addPage();
    yPos = 20;
    addSectionHeader(`Detailed Breakdown for: ${info.name}`);
    await addChartToPdf('pdf-chart-selected-metrics', 'Key Metrics by Channel (CTR, Conv. Rate, ROI)');
    await addChartToPdf('pdf-chart-selected-costs', 'Cost Per Click (CPC) vs. CPA by Channel');
    await addChartToPdf('pdf-chart-selected-funnel', 'Clicks to Conversions Funnel');
    
    doc.save(`${info.name}_Report_${info.date}.pdf`);
  };

  const handleGenerateReport = async () => {
    if (!isFormValid) return;
    setIsGenerating(true);
    setReportData(null); 

    try {
        const [summaryRes, allMetricsRes] = await Promise.all([
            getCampaignAnalyticsSummary(selectedCampaignId),
            getAllClientMetrics(),
        ]);

        const processedData = processAnalyticsData(summaryRes.data, allMetricsRes.data, clientCampaigns);
        setReportData(processedData);

        const campaignInfo = {
            name: clientCampaigns.find(c => c.campaignId === selectedCampaignId)?.campaignName || "Report",
            date: new Date().toLocaleDateString('en-CA')
        };

        if (reportFormat === 'pdf') {
            setTimeout(() => { // Timeout allows hidden charts to render
                generatePdfReport(processedData, campaignInfo)
                    .then(() => alert("PDF report generated successfully!"))
                    .catch(err => {
                        console.error("PDF generation failed:", err);
                        alert("Error generating PDF report. See console for details.");
                    })
                    .finally(() => {
                        setReportData(null);
                        setIsGenerating(false);
                    });
            }, 500);
        } else if (reportFormat === 'excel') {
            generateExcelReport(processedData, campaignInfo);
            alert("Excel report generated successfully!");
            setReportData(null);
            setIsGenerating(false);
        }

    } catch (error) {
        console.error("Failed to fetch data for report:", error);
        alert("Error fetching data for the report. Please try again.");
        setIsGenerating(false);
        setReportData(null);
    }
  };

  return (
    <>
      <div className="space-y-6 p-4 md:p-6">
        {/* --- UI Form (Unchanged) --- */}
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold">Generate Report</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Create comprehensive reports for your campaign performance and analytics.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Report Configuration</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                 {/* Campaign Select */}
                <div className="space-y-2">
                  <Label htmlFor="campaign">Select Campaign</Label>
                  <Select value={selectedCampaignId} onValueChange={setSelectedCampaignId}>
                    <SelectTrigger id="campaign"><SelectValue placeholder="Select a campaign..." /></SelectTrigger>
                    <SelectContent>{clientCampaigns.map((campaign) => (<SelectItem key={campaign.campaignId} value={campaign.campaignId}>{campaign.campaignName}</SelectItem>))}</SelectContent>
                  </Select>
                </div>
                {/* Date Range Select */}
                <div className="space-y-2">
                  <Label htmlFor="date-range">Date Range</Label>
                  <Select value={dateRange} onValueChange={setDateRange}>
                    <SelectTrigger id="date-range"><SelectValue placeholder="Select date range..." /></SelectTrigger>
                    <SelectContent>{dateRanges.map((range) => (<SelectItem key={range.value} value={range.value}>{range.label}</SelectItem>))}</SelectContent>
                  </Select>
                </div>
                {/* Report Format Select */}
                <div className="space-y-2">
                  <Label htmlFor="report-format">Report Format</Label>
                  <Select value={reportFormat} onValueChange={setReportFormat}>
                    <SelectTrigger id="report-format"><SelectValue placeholder="Select format..." /></SelectTrigger>
                    <SelectContent>{reportFormats.map((format) => (<SelectItem key={format.value} value={format.value}><div className="flex items-center gap-2">{format.icon && <format.icon className="h-4 w-4" />}{format.label}</div></SelectItem>))}</SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          </div>
           {/* Report Preview & Generate Button */}
          <div className="space-y-6">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><FileOutput className="h-5 w-5" />Report Preview</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Campaign:</span><span className="font-medium text-right">{selectedCampaignId ? clientCampaigns.find(c => c.campaignId === selectedCampaignId)?.campaignName : "Not selected"}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Date Range:</span><span className="font-medium">{dateRange ? dateRanges.find((d) => d.value === dateRange)?.label : "Not selected"}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Format:</span><span className="font-medium">{reportFormat ? (<div className="flex items-center gap-1">{(() => {const FormatIcon = reportFormats.find((f) => f.value === reportFormat)?.icon; return FormatIcon ? <FormatIcon className="h-4 w-4" /> : null})()}{reportFormats.find((f) => f.value === reportFormat)?.label}</div>) : ("Not selected")}</span></div>
                </div>
                <Button onClick={handleGenerateReport} disabled={!isFormValid || isGenerating} className="w-full">{isGenerating ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" />Generating...</>) : (<><Download className="mr-2 h-4 w-4" />Generate & Download Report</>)}</Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      
      {/* --- EXPANDED Hidden container for rendering ALL charts for PDF generation --- */}
      {reportData && (
        <div style={{ position: 'absolute', left: '-9999px', top: 0, width: '800px', padding: '10px', background: 'white' }}>
          {/* Section 1 Charts */}
          <div id="pdf-chart-top-roi">{reportData.top10CampaignsByRoi?.length > 0 && <BarChart width={780} height={400} data={reportData.top10CampaignsByRoi} layout="vertical" margin={{ top: 5, right: 30, left: 100, bottom: 5 }}><CartesianGrid strokeDasharray="3 3" /><XAxis type="number" unit="%" /><YAxis dataKey="name" type="category" width={120} interval={0} /><Tooltip formatter={(v) => `${v.toFixed(2)}%`} /><Bar dataKey="roi" fill="#00C49F" name="ROI" /></BarChart>}</div>
          <div id="pdf-chart-spend-revenue-all">{reportData.campaignComparisonData?.length > 0 && <BarChart width={780} height={400} data={reportData.campaignComparisonData} margin={{ top: 20, right: 30, left: 20, bottom: 80 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" angle={-45} textAnchor="end" interval={0} /><YAxis unit="$" /><Tooltip formatter={(v) => `$${v.toLocaleString()}`} /><Legend verticalAlign="top" /><Bar dataKey="spend" fill="#FF8042" name="Spend" /><Bar dataKey="revenue" fill="#82ca9d" name="Revenue" /></BarChart>}</div>

          {/* Section 2 Charts */}
          <div id="pdf-chart-channel-roi">{reportData.channelComparisonData?.length > 0 && <BarChart width={780} height={400} data={reportData.channelComparisonData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis unit="%" /><Tooltip formatter={(v) => `${v.toFixed(2)}%`} /><Bar dataKey="roi" name="ROI" fill="#00C49F" /></BarChart>}</div>
          <div id="pdf-chart-channel-revenue-pie">{reportData.channelRevenueByChannel?.filter(d => d.value > 0).length > 0 && <PieChart width={780} height={400}><Pie data={reportData.channelRevenueByChannel} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={140} label>{reportData.channelRevenueByChannel.map((e, i) => <Cell key={`cell-${i}`} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip formatter={(v) => `$${v.toLocaleString()}`} /><Legend /></PieChart>}</div>
          <div id="pdf-chart-channel-radar">{reportData.top5ChannelsForRadar?.length > 0 && <RadarChart width={780} height={400} cx="50%" cy="50%" outerRadius="80%" data={reportData.radarData}><PolarGrid /><PolarAngleAxis dataKey="metric" /><PolarRadiusAxis /><Tooltip /><Legend />{reportData.top5ChannelsForRadar.map((ch, i) => <Radar key={ch.name} name={ch.name} dataKey={ch.name} stroke={COLORS[i % COLORS.length]} fill={COLORS[i % COLORS.length]} fillOpacity={0.2} />)}</RadarChart>}</div>
          
          {/* Section 3 Charts */}
          <div id="pdf-chart-selected-metrics">{reportData.selectedCampaignMultiMetric?.length > 0 && <BarChart width={780} height={400} data={reportData.selectedCampaignMultiMetric}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis unit="%" /><Tooltip formatter={(v) => `${v.toFixed(2)}%`} /><Legend /><Bar dataKey="CTR" fill="#8884d8" /><Bar dataKey="ConversionRate" fill="#82ca9d" /><Bar dataKey="ROI" fill="#ffc658" /></BarChart>}</div>
          <div id="pdf-chart-selected-costs">{reportData.costMetricsData?.length > 0 && <BarChart width={780} height={400} data={reportData.costMetricsData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis unit="$" /><Tooltip formatter={(v) => `$${v.toFixed(2)}`} /><Legend /><Bar dataKey="CPC" fill="#FF8042" /><Bar dataKey="CPA" fill="#0088FE" /></BarChart>}</div>
          <div id="pdf-chart-selected-funnel">{reportData.funnelData?.length > 0 && <FunnelChart width={780} height={400}><Tooltip /><Funnel data={reportData.funnelData} dataKey="value" nameKey="name"><LabelList position="right" fill="#000" stroke="none" dataKey="value" formatter={(v) => v.toLocaleString()} /><LabelList position="center" fill="#fff" stroke="none" dataKey="name" /></Funnel></FunnelChart>}</div>
        </div>
      )}
    </>
  )
}