import jsPDF from "jspdf"
import html2canvas from "html2canvas"
import * as XLSX from "xlsx"
import spendTrendData from "../assets/spendTrendData.json"

// Converts Excel date serial to YYYY-MM-DD format
export function excelDateToJSDate(serial) {
  const utc_days = Math.floor(serial - 25569)
  const utc_value = utc_days * 86400
  const date_info = new Date(utc_value * 1000)
  return date_info.toISOString().slice(0, 10)
}

const CHART_IDS = [
  "spend-by-channel",
  "channel-performance",
  "channel-metrics",
  "cost-distribution",
  "revenue-spend-channel",
  "revenue-spend-campaign",
  "spend-trend-time",
  "roi-campaign",
]

export const downloadPdfReport = async () => {
  const doc = new jsPDF({ orientation: "landscape" })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()

  const chartWidth = pageWidth * 0.8
  const chartHeight = pageHeight * 0.4
  const marginX = (pageWidth - chartWidth) / 2
  let yPosition = 40

  for (let i = 0; i < CHART_IDS.length; i++) {
    const chartElement = document.getElementById(CHART_IDS[i])
    if (chartElement) {
      const title = chartElement.getAttribute("data-title") || `Chart ${i + 1}`
      doc.setFontSize(16)
      const titleWidth = doc.getTextWidth(title)
      doc.text(title, (pageWidth - titleWidth) / 2, yPosition - 10)

      await new Promise((resolve) => setTimeout(resolve, 100))
      const canvas = await html2canvas(chartElement, { backgroundColor: "#ffffff", scale: 2 })
      const imgData = canvas.toDataURL("image/png")

      if (yPosition + chartHeight > pageHeight - 20) {
        doc.addPage()
        yPosition = 40
        doc.setFontSize(16)
        const newPageTitleWidth = doc.getTextWidth(title)
        doc.text(title, (pageWidth - newPageTitleWidth) / 2, yPosition - 10)
      }

      doc.addImage(imgData, "PNG", marginX, yPosition, chartWidth, chartHeight)
      yPosition += chartHeight + 30
    } else {
      if (yPosition + 20 > pageHeight - 20) {
        doc.addPage()
        yPosition = 40
      }
      doc.setFontSize(12)
      doc.text(`Chart element with ID '${CHART_IDS[i]}' not found.`, marginX, yPosition)
      yPosition += 20
    }
  }

  doc.save("dashboard_report.pdf")
}

export const downloadExcelReport = () => {
  const channelSpend = spendTrendData.reduce((acc, curr) => {
    const channel = curr["Channel"]
    acc[channel] = (acc[channel] || 0) + (curr["Spend"] || 0)
    return acc
  }, {})
  const chartData = Object.entries(channelSpend).map(([channel, spend]) => ({ channel, spend }))

  const channelPerformance = spendTrendData.reduce((acc, curr) => {
    const channel = curr["Channel"]
    if (!acc[channel]) acc[channel] = { channel, Clicks: 0, Conversions: 0, Revenue: 0 }
    acc[channel].Clicks += curr["Clicks"] || 0
    acc[channel].Conversions += curr["Conversions"] || 0
    acc[channel].Revenue += curr["Revenue"] || 0
    return acc
  }, {})
  const channelPerformanceData = Object.values(channelPerformance)

  const channelMetrics = spendTrendData.reduce((acc, curr) => {
    const channel = curr["Channel"]
    if (!acc[channel]) acc[channel] = { channel, CTR: 0, CPC: 0, CPA: 0, count: 0 }
    acc[channel].CTR += curr["CTR"] || 0
    acc[channel].CPC += curr["CPC"] || 0
    acc[channel].CPA += curr["CPA"] || 0
    acc[channel].count += 1
    return acc
  }, {})
  const channelMetricsData = Object.values(channelMetrics).map((item) => ({
    channel: item.channel,
    CTR: +(item.CTR / item.count).toFixed(4),
    CPC: +(item.CPC / item.count).toFixed(2),
    CPA: +(item.CPA / item.count).toFixed(2),
  }))

  const totalSpend = Object.values(channelSpend).reduce((sum, spend) => sum + spend, 0)
  const costDistributionData = Object.entries(channelSpend).map(([channel, spend]) => ({
    channel,
    value: +((spend / totalSpend) * 100).toFixed(2),
  }))

  const revenueSpendByChannel = spendTrendData.reduce((acc, curr) => {
    const channel = curr["Channel"]
    if (!acc[channel]) acc[channel] = { channel, Revenue: 0, Spend: 0 }
    acc[channel].Revenue += curr["Revenue"] || 0
    acc[channel].Spend += curr["Spend"] || 0
    return acc
  }, {})
  const revenueSpendData = Object.values(revenueSpendByChannel)

  const revenueSpendByCampaign = spendTrendData.reduce((acc, curr) => {
    const campaign = curr["Campaign ID"]
    if (!acc[campaign]) acc[campaign] = { campaign, Revenue: 0, Spend: 0 }
    acc[campaign].Revenue += curr["Revenue"] || 0
    acc[campaign].Spend += curr["Spend"] || 0
    return acc
  }, {})
  const revenueSpendCampaignData = Object.values(revenueSpendByCampaign)

  const spendByDate = spendTrendData.reduce((acc, curr) => {
    let date = curr["Start Date"]
    if (typeof date === "number") date = excelDateToJSDate(date)
    if (!acc[date]) acc[date] = 0
    acc[date] += curr["Spend"] || 0
    return acc
  }, {})
  const spendTrendDataByDate = Object.entries(spendByDate)
    .map(([date, spend]) => ({ date, spend }))
    .sort((a, b) => new Date(a.date) - new Date(b.date))

  const roiByCampaign = spendTrendData.reduce((acc, curr) => {
    const campaign = curr["Campaign ID"]
    if (!acc[campaign]) acc[campaign] = { campaign, ROI: 0, Spend: 0, count: 0 }
    acc[campaign].ROI += curr["ROI"] || 0
    acc[campaign].Spend += curr["Spend"] || 0
    acc[campaign].count += 1
    return acc
  }, {})
  const roiByCampaignData = Object.values(roiByCampaign).map((item) => ({
    campaign: item.campaign,
    ROI: +(item.ROI / item.count).toFixed(2),
    Spend: +item.Spend.toFixed(2),
  }))

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(chartData), "Spend by Channel")
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(channelPerformanceData), "Channel Performance")
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(channelMetricsData), "Channel Metrics")
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(costDistributionData), "Cost Distribution")
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(revenueSpendData), "Revenue vs Spend Channel")
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(revenueSpendCampaignData), "Revenue vs Spend Campaign")
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(spendTrendDataByDate), "Spend Trend Over Time")
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(roiByCampaignData), "ROI by Campaign")
  XLSX.writeFile(wb, "dashboard_report.xlsx")
}
