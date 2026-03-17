// src/app/manager/ManagerPage.jsx

"use client";

import { useState, useEffect, useCallback } from "react";
import { Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { 
  getManagerData, 
  getAssignedClients, 
  getProposalsForManagerReview, 
  getVisibleCampaigns,
  addManagerSuggestion,
  startCampaign
} from "@/lib/api";
import ManagerSidebar from "./ManagerSidebar";
import DashboardContent from "./DashboardContent";
import ClientsContent from "./ClientsContent";
import ProposalContent from "./ProposalContent";
import AnalyticsContent from "./AnalyticsContent";
import ReportsContent from "./ReportsContent";
import { SidebarProvider } from "@/components/ui/sidebar";

export default function ManagerPage() {
  const [view, setView] = useState("dashboard");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const { toast } = useToast();

  const [managerData, setManagerData] = useState(null);
  const [clients, setClients] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  
  const [selectedProposal, setSelectedProposal] = useState(null);
  const [selectedClientId, setSelectedClientId] = useState(null);

  const fetchManagerProposals = useCallback(async () => {
    try {
        const proposalsRes = await getProposalsForManagerReview();
        const sortedProposals = (proposalsRes.data || []).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setProposals(sortedProposals);
    } catch (err) {
        console.error("Failed to refresh proposals:", err);
        toast({ title: "Could not refresh proposals", description: err.message, variant: "destructive" });
    }
  }, [toast]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const [managerRes, clientsRes, campaignsRes] = await Promise.all([
          getManagerData(),
          getAssignedClients(),
          getVisibleCampaigns()
        ]);
        setManagerData(managerRes.data);
        setClients(clientsRes.data || []);
        setCampaigns(campaignsRes.data || []);
        await fetchManagerProposals();
      } catch (err) {
        console.error("Failed to fetch manager dashboard data:", err);
        setError(err.message || "An error occurred while loading data.");
        toast({ title: "Error Loading Data", description: err.message, variant: "destructive" });
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [toast, fetchManagerProposals]);
  
  const handleViewChange = (newView) => {
    setView(newView);
    setSelectedClientId(null);
    setSelectedProposal(null);
  };

  const handleSelectClient = (clientId) => {
    setSelectedClientId(clientId);
    setView("clients");
  };

  const handleSelectProposal = (proposal) => {
    setSelectedProposal(proposal);
    if (proposal) {
      setView("proposals");
    }
  };

  // ✅ THIS IS THE FINAL FIX
  const handleAddSuggestion = async (proposalId, suggestionText) => { // Renamed 'comment' to 'suggestionText' for clarity
    if (!suggestionText.trim()) {
      toast({ title: "Suggestion cannot be empty", variant: "destructive" });
      return;
    }
    try {
      // Pass the raw string directly to the api.js function.
      // api.js is responsible for wrapping it in the { comment: ... } object.
      await addManagerSuggestion(proposalId, suggestionText);
      
      toast({ title: "Suggestion Added Successfully", description: "The client will be notified." });
      
      await fetchManagerProposals();
      setSelectedProposal(null); // Go back to the list view after success
      
    } catch (err) {
      toast({ title: "Error Adding Suggestion", description: err.response?.data?.message || err.message, variant: "destructive" });
      throw err;
    }
  };

  const handleStartCampaign = async (proposalId) => {
    try {
      await startCampaign(proposalId);
      toast({ title: "Campaign Started", description: "The campaign is now active." });
      await fetchManagerProposals();
      setSelectedProposal(null);
    } catch (err) {
        toast({ title: "Error Starting Campaign", description: err.response?.data?.message || err.message, variant: "destructive" });
        throw err;
    }
  };

  if (isLoading || !managerData) {
    return <div className="flex h-screen w-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  if (error) {
    return <div className="flex h-screen w-full items-center justify-center text-red-500">Error: {error}</div>;
  }

  const renderContent = () => {
    const actionableProposals = proposals.filter(p => p.status === 'PROPOSAL' || p.status === 'APPROVED_BY_CLIENT');
    switch (view) {
      case "dashboard":
        return <DashboardContent manager={managerData} clients={clients} proposals={actionableProposals} onClientSelect={handleSelectClient} onProposalSelect={handleSelectProposal} onViewChange={handleViewChange} />;
      case "clients":
        return <ClientsContent clients={clients} proposals={proposals} selectedClientId={selectedClientId} onClientSelect={setSelectedClientId} onProposalSelect={handleSelectProposal} />;
      case "proposals":
        return <ProposalContent clients={clients} allProposals={proposals} selectedProposal={selectedProposal} onProposalSelect={handleSelectProposal} onAddSuggestion={handleAddSuggestion} onStartCampaign={handleStartCampaign} />;
      case "analytics":
        return <AnalyticsContent clients={clients} campaigns={campaigns} />;
      case "reports":
        return <ReportsContent clients={clients} campaigns={campaigns} />;
      default:
        return <div>Select a view</div>;
    }
  };

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <ManagerSidebar managerData={managerData} currentView={view} onViewChange={handleViewChange} pendingProposalsCount={proposals.filter(p => p.status === 'PROPOSAL').length} />
        <main className="flex-1">{renderContent()}</main>
      </div>
    </SidebarProvider>
  );
}