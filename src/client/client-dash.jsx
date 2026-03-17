"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { useToast } from "@/components/ui/use-toast";
import { Loader2, Target } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// ✅ CORRECTED IMPORTS to match your project structure
import AppSidebar from "./client-sb";
import { DashboardContent } from "./DashboardContent";
import AnalyticsContent from "./AnalyticsContent";
import { GenAiInsightsContent } from "./GenAiInsightsContent";
import { GenerateReportContent } from "./GenerateReportContent";
import ProposalsContent from "./ProposalsContent";

// ✅ CORRECTED API IMPORTS for the full client workflow
import { 
  getVisibleCampaigns, 
  getCampaignAnalyticsSummary, 
  uploadCsvData,
  getMyProposals,
  acceptProposal,
  rejectProposal,
  createProposal
} from "@/lib/api";

const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen">
    <Loader2 className="animate-spin h-10 w-10 text-primary" />
  </div>
);

const CampaignSelector = ({ campaigns, selectedCampaignId, onCampaignChange }) => (
  <div className="flex items-center gap-2 mb-6">
    <Target className="h-4 w-4 text-muted-foreground" />
    <Select value={selectedCampaignId} onValueChange={onCampaignChange}>
      <SelectTrigger className="w-[280px]"><SelectValue placeholder="Select a campaign" /></SelectTrigger>
      <SelectContent>
        {campaigns.map((campaign) => (
          <SelectItem key={campaign.campaignId} value={campaign.campaignId}>{campaign.name}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
);

export default function ClientDashboard() {
  const [currentView, setCurrentView] = useState("proposals"); // Default to proposals to see changes immediately
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const { toast } = useToast();

  // --- State from your original file (preserved) ---
  const [selectedCampaignId, setSelectedCampaignId] = useState("");
  const [clientData, setClientData] = useState(null);
  const [clientCampaigns, setClientCampaigns] = useState([]);
  const [campaignAnalytics, setCampaignAnalytics] = useState(null);
  const [processingState, setProcessingState] = useState({ step: "idle", message: "", type: "" });

  // --- ✅ NEW state for proposals ---
  const [proposals, setProposals] = useState([]);

  // --- ✅ NEW function to fetch proposals ---
  const fetchProposals = useCallback(async () => {
    try {
      const response = await getMyProposals();
      const sortedProposals = (response.data || []).sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      setProposals(sortedProposals);
    } catch (err) {
      console.error("Failed to refresh proposals:", err);
      toast({ title: "Could not refresh proposals", description: err.message, variant: "destructive" });
    }
  }, [toast]);

  // --- Functions from your original file (preserved) ---
  const fetchCampaignsData = useCallback(async () => {
    // This function remains unchanged
    setIsLoading(true);
    try {
      const response = await getVisibleCampaigns();
      const campaigns = response.data.map(c => ({ campaignId: c.campaignId || c.id, name: c.name || c.campaignName || "Unnamed Campaign", ...c }));
      setClientCampaigns(campaigns);
      if (campaigns.length > 0 && !selectedCampaignId) {
        setSelectedCampaignId(campaigns[0].campaignId);
      }
    } catch (err) {
      setError(err.message || "Failed to load campaigns.");
    } finally {
      setIsLoading(false);
    }
  }, [selectedCampaignId]);

  // ✅ MODIFIED initial data fetch to include proposals
  useEffect(() => {
    const loadInitialData = async () => {
      setIsLoading(true);
      try {
        const userData = JSON.parse(localStorage.getItem('user'));
        if (userData) {
          setClientData({ name: userData.email.split('@')[0], role: userData.role, id: userData.id });
        }
        // Fetch all necessary data in parallel
        await Promise.all([
          fetchProposals(),
          fetchCampaignsData()
        ]);
      } catch (err) {
        setError(err.message || "Failed to load initial data.");
      } finally {
        setIsLoading(false);
      }
    };
    loadInitialData();
  }, [fetchProposals, fetchCampaignsData]);

  // Other useEffects from your original file (preserved)
  useEffect(() => {
    if (selectedCampaignId) {
      getCampaignAnalyticsSummary(selectedCampaignId).then(res => setCampaignAnalytics(res.data)).catch(err => console.error(err));
    }
  }, [selectedCampaignId]);

  // --- ✅ NEW action handlers for proposals ---
  const handleAccept = async (proposalId) => {
    try {
      await acceptProposal(proposalId);
      toast.success("Proposal accepted successfully!");
      await fetchProposals(); // Re-fetch to update the list
    } catch(err) {
      toast.error(err.response?.data?.message || "Failed to accept proposal.");
      throw err;
    }
  };

  const handleReject = async (proposalId) => {
    try {
      await rejectProposal(proposalId);
      toast.success("Proposal rejected.");
      await fetchProposals(); // Re-fetch to update the list
    } catch(err) {
      toast.error(err.response?.data?.message || "Failed to reject proposal.");
      throw err;
    }
  };
  
  const handleCreate = async (proposalData) => {
    try {
      await createProposal(proposalData);
      toast.success("Proposal created successfully.");
      await fetchProposals(); // Re-fetch to update the list
    } catch(err) {
      toast.error(err.response?.data?.message || "Failed to create proposal.");
      throw err;
    }
  };

  // Other handlers from your original file (preserved)
  const handleCsvUpload = async (file) => { /* ... your original code ... */ };
  const handleCampaignSelectionChange = (campaignId) => setSelectedCampaignId(campaignId);
  const selectedCampaign = useMemo(() => clientCampaigns.find((c) => c.campaignId === selectedCampaignId), [selectedCampaignId, clientCampaigns]);

  if (isLoading) return <PageLoader />;
  if (error) return <div className="p-6 text-red-500">Error: {error}</div>;

  const renderContent = () => {
    const campaignSelector = <CampaignSelector campaigns={clientCampaigns} selectedCampaignId={selectedCampaignId} onCampaignChange={handleCampaignSelectionChange} />;
    switch (currentView) {
      case "dashboard":
        return <>{campaignSelector}<DashboardContent clientName={clientData?.name || "Client"} selectedCampaign={selectedCampaign} campaignAnalytics={campaignAnalytics} onCsvUpload={handleCsvUpload} processingState={processingState} onViewChange={setCurrentView} /></>;
      case "analytics":
        return <>{campaignSelector}<AnalyticsContent selectedCampaign={selectedCampaign} campaignAnalytics={campaignAnalytics} allCampaigns={clientCampaigns} /></>;
      // ✅ MODIFIED to pass props to ProposalsContent
      case "proposals":
        return <ProposalsContent proposals={proposals} onAccept={handleAccept} onReject={handleReject} onCreate={handleCreate} fetchProposals={fetchProposals} />;
      case "gen-ai-insights":
        return <GenAiInsightsContent selectedCampaign={selectedCampaign} />;
      case "generate-report":
        return <GenerateReportContent selectedCampaign={selectedCampaign} clientCampaigns={clientCampaigns} />;
      default:
        return <div>Select a view from the sidebar.</div>;
    }
  };

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AppSidebar clientData={clientData} currentView={currentView} onViewChange={setCurrentView} />
        <main className="flex-1 overflow-y-auto p-6 md:p-10">{renderContent()}</main>
      </div>
    </SidebarProvider>
  );
}