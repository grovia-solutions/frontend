"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  DialogTrigger,
} from "@/components/ui/dialog"
import { CheckCircle, DollarSign, Calendar, Info, Loader2, Plus, Check, X, FileText, Send, Eye, AlertTriangle } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { getMyProposals, createProposal, acceptProposal, rejectProposal } from "@/lib/api"
import { jwtDecode } from "jwt-decode"; // You may need to install this: npm install jwt-decode

// Helper to get the primary role from the JWT token in localStorage
const getRole = () => {
    try {
        const token = localStorage.getItem('authToken');
        if (!token) return null;
        const decodedToken = jwtDecode(token);
        // The 'roles' claim is an array like ["ROLE_CLIENT"]
        const roles = decodedToken.roles || [];
        if (roles.includes("ROLE_ADMIN")) return "ADMIN";
        if (roles.includes("ROLE_MANAGER")) return "MANAGER";
        if (roles.includes("ROLE_CLIENT")) return "CLIENT";
        return null;
    } catch (error) {
        console.error("Error decoding token or getting role:", error);
        return null;
    }
};


// ✅ 1. STATUS HANDLING IS NOW CENTRALIZED AND MATCHES THE BACKEND
const getStatusStyles = (status) => {
  switch (status) {
    case "ACTIVE":
      return {
        badgeClassName: "bg-green-100 text-green-700 border-green-300 dark:bg-green-900/50 dark:text-green-300 dark:border-green-700",
        icon: <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />,
        text: "Active",
        cardBorderClassName: "border-l-4 border-green-500",
      }
    case "APPROVED_BY_CLIENT":
      return {
        badgeClassName: "bg-sky-100 text-sky-700 border-sky-300 dark:bg-sky-900/50 dark:text-sky-300 dark:border-sky-700",
        icon: <Check className="h-4 w-4 text-sky-600 dark:text-sky-400" />,
        text: "Approved",
        cardBorderClassName: "border-l-4 border-sky-500",
      }
    case "REJECTED_BY_CLIENT":
      return {
        badgeClassName: "bg-red-100 text-red-700 border-red-300 dark:bg-red-900/50 dark:text-red-300 dark:border-red-700",
        icon: <X className="h-4 w-4 text-red-600 dark:text-red-400" />,
        text: "Rejected",
        cardBorderClassName: "border-l-4 border-red-500",
      }
    case "PENDING_CLIENT_APPROVAL":
      return {
        badgeClassName: "bg-yellow-100 text-yellow-700 border-yellow-300 dark:bg-yellow-900/50 dark:text-yellow-300 dark:border-yellow-700",
        icon: <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />,
        text: "Action Required",
        cardBorderClassName: "border-l-4 border-yellow-500",
      }
    case "PROPOSAL":
    default:
      return {
        badgeClassName: "bg-gray-100 text-gray-700 border-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600",
        icon: <FileText className="h-4 w-4 text-gray-600 dark:text-gray-400" />,
        text: "Pending Review",
        cardBorderClassName: "border-l-4 border-gray-400",
      }
  }
}

function ProposalCard({ proposal, onSelect, onAccept, onReject, isProcessing, userRole }) {
  const { text, badgeClassName, icon, cardBorderClassName } = getStatusStyles(proposal.status);
  const proposalName = proposal.name || "Untitled Proposal"
  const proposalBudget = proposal.budget || 0

  return (
    <Card
      className={cn(
        "flex flex-col h-full group transition-all duration-200 ease-in-out hover:shadow-lg",
        cardBorderClassName,
      )}
      onClick={onSelect}
    >
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start gap-2 mb-1">
          <CardTitle className="text-lg font-semibold group-hover:text-primary transition-colors cursor-pointer">
            {proposalName}
          </CardTitle>
          <Badge className={cn("whitespace-nowrap text-xs py-1 px-2 flex items-center gap-1.5", badgeClassName)}>
            {icon}
            <span>{text}</span>
          </Badge>
        </div>
        <CardDescription className="text-xs line-clamp-2 h-[2.25rem] cursor-pointer">
          {proposal.details || "No details provided."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-grow space-y-2 pt-0 pb-3 cursor-pointer">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <DollarSign className="w-4 h-4" />
          <span>{`$${Number(proposalBudget).toLocaleString()}`}</span>
        </div>
        {proposal.managerComment && (
          <div className="p-2 bg-yellow-50 border-l-2 border-yellow-400 text-yellow-800 text-xs rounded dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-600">
            <p className="font-semibold">Manager's Note:</p>
            <p>{proposal.managerComment}</p>
          </div>
        )}
      </CardContent>
      <CardFooter className="bg-slate-50 dark:bg-slate-800/30 p-3 flex flex-wrap gap-2 justify-end items-center border-t">
        {/* ✅ 2. ROLE-BASED BUTTON RENDERING */}
        {userRole === 'CLIENT' && proposal.status === 'PENDING_CLIENT_APPROVAL' && (
          <>
            <Button
              size="sm"
              className="bg-green-600 hover:bg-green-700 text-white"
              disabled={isProcessing}
              onClick={(e) => { e.stopPropagation(); onAccept(proposal.id); }}
            >
              {isProcessing ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : <Check className="mr-2 h-3.5 w-3.5" />}
              Approve
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={isProcessing}
              onClick={(e) => { e.stopPropagation(); onReject(proposal.id); }}
            >
              {isProcessing ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : <X className="mr-2 h-3.5 w-3.5" />}
              Reject
            </Button>
          </>
        )}
        {/* For all other cases, or for non-client roles, show a simple view button */}
        {!(userRole === 'CLIENT' && proposal.status === 'PENDING_CLIENT_APPROVAL') && (
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-primary"
            onClick={(e) => { e.stopPropagation(); onSelect(); }}
          >
            <Eye className="mr-2 h-3.5 w-3.5" /> View Details
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}

function ProposalDetailsDialog({ proposal, onOpenChange, onAccept, onReject, isProcessing, userRole }) {
  if (!proposal) return null

  const { text, badgeClassName, icon } = getStatusStyles(proposal.status)
  const proposalName = proposal.name || "Untitled Proposal"
  const proposalBudget = proposal.budget || 0

  return (
    <Dialog open={!!proposal} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl">{proposalName}</DialogTitle>
          <div className="flex items-center gap-2 pt-1">
            <Badge className={cn("text-xs py-1 px-2 flex items-center gap-1.5", badgeClassName)}>
              {icon}
              <span>{text}</span>
            </Badge>
          </div>
          <DialogDescription>
            {proposal.details || "No details provided."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-4">
          <div>
            <span className="text-sm font-medium text-muted-foreground">Budget: </span>
            <span className="font-semibold">${Number(proposalBudget).toLocaleString()}</span>
          </div>
          {proposal.managerComment && (
            <div className="p-3 bg-yellow-50 border-l-4 border-yellow-400 text-yellow-800 text-sm rounded dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-600">
              <p className="font-bold">Manager's Note:</p>
              <p className="mt-1">{proposal.managerComment}</p>
            </div>
          )}
        </div>
        <DialogFooter className="flex-wrap gap-2 sm:justify-between">
          {userRole === 'CLIENT' && proposal.status === 'PENDING_CLIENT_APPROVAL' && (
            <div className="flex gap-2">
              <Button 
                className="bg-green-600 hover:bg-green-700 text-white" 
                disabled={isProcessing}
                onClick={() => onAccept(proposal.id)}
              >
                {isProcessing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                Approve
              </Button>
              <Button 
                variant="destructive" 
                disabled={isProcessing}
                onClick={() => onReject(proposal.id)}
              >
                {isProcessing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <X className="mr-2 h-4 w-4" />}
                Reject
              </Button>
            </div>
          )}
          <DialogClose asChild>
            <Button variant="outline" className="bg-background hover:bg-accent">
              Close
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function ProposalsContent() {
  const [proposals, setProposals] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [processingProposalId, setProcessingProposalId] = useState(null)
  const [error, setError] = useState(null)
  const [selectedProposal, setSelectedProposal] = useState(null)
  const [isCreateProposalDialogOpen, setIsCreateProposalDialogOpen] = useState(false)
  const [newProposalTitle, setNewProposalTitle] = useState("")
  const [newProposalDetails, setNewProposalDetails] = useState("")
  const [newProposalBudget, setNewProposalBudget] = useState("")
  const [userRole, setUserRole] = useState(null); // ✅ 3. State for the user's role

  const fetchProposals = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await getMyProposals()
      const sortedProposals = response.data.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      setProposals(sortedProposals)
    } catch (err) {
      console.error("Failed to fetch proposals:", err)
      const errorMessage = err.response?.data?.message || "Could not load proposal data. Please try again."
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    // ✅ 4. Get the role on component mount
    setUserRole(getRole());
    fetchProposals()
  }, [])

  const handleCreateProposal = async () => {
    if (!newProposalTitle || !newProposalBudget) {
      toast.error("Please provide a title and budget for the new proposal.")
      return
    }
    setIsSubmitting(true)
    try {
      const response = await createProposal({
        name: newProposalTitle,
        details: newProposalDetails,
        budget: Number(newProposalBudget),
      })
      setProposals(prev => [response.data, ...prev]);
      toast.success(`Proposal "${newProposalTitle}" created successfully.`);
      setIsCreateProposalDialogOpen(false);
      setNewProposalTitle("");
      setNewProposalDetails("");
      setNewProposalBudget("");
    } catch (err) {
      console.error("Failed to create proposal:", err);
      toast.error(err.response?.data?.message || "Could not create proposal.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const handleUpdateProposalState = (proposalId, updatedProposal) => {
      setProposals(proposals.map((p) => (p.id === proposalId ? updatedProposal : p)));
      if (selectedProposal?.id === proposalId) {
          setSelectedProposal(null); // Close the dialog on action
      }
  }
  
  const handleAcceptProposal = async (proposalId) => {
      setProcessingProposalId(proposalId);
      try {
          const response = await acceptProposal(proposalId);
          handleUpdateProposalState(proposalId, response.data);
          toast.success("Proposal approved successfully");
      } catch (err) {
          console.error("Failed to accept proposal:", err);
          toast.error(err.response?.data?.message || "Could not accept proposal.");
      } finally {
          setProcessingProposalId(null);
      }
  }

  const handleRejectProposal = async (proposalId) => {
      setProcessingProposalId(proposalId);
      try {
          const response = await rejectProposal(proposalId);
          handleUpdateProposalState(proposalId, response.data);
          toast.success("Proposal rejected successfully");
      } catch (err) {
          console.error("Failed to reject proposal:", err);
          toast.error(err.response?.data?.message || "Could not reject proposal.");
      } finally {
          setProcessingProposalId(null);
      }
  }

  return (
    <div className="container mx-auto p-4 md:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Campaign Proposals</h1>
          <p className="text-muted-foreground mt-2">Review, manage, and create proposals for your campaigns.</p>
        </div>
        {userRole === 'CLIENT' && ( // Only clients can create proposals
          <Dialog open={isCreateProposalDialogOpen} onOpenChange={setIsCreateProposalDialogOpen}>
            <DialogTrigger asChild>
              <Button size="lg">
                <Plus className="mr-2 h-5 w-5" />
                New Proposal
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle className="text-2xl">Create New Proposal</DialogTitle>
                <DialogDescription>Fill out the details below to add a new proposal.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-6">
                <div className="space-y-1.5">
                  <Label htmlFor="new-title">Title</Label>
                  <Input id="new-title" value={newProposalTitle} onChange={(e) => setNewProposalTitle(e.target.value)} placeholder="E.g., Q1 Marketing Strategy" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="new-details">Details</Label>
                  <Textarea id="new-details" value={newProposalDetails} onChange={(e) => setNewProposalDetails(e.target.value)} placeholder="Describe the proposal..." className="min-h-[100px]" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="new-budget">Budget ($)</Label>
                  <Input id="new-budget" type="number" value={newProposalBudget} onChange={(e) => setNewProposalBudget(e.target.value)} placeholder="E.g., 10000" />
                </div>
              </div>
              <DialogFooter>
                <DialogClose asChild><Button variant="outline" disabled={isSubmitting}>Cancel</Button></DialogClose>
                <Button disabled={isSubmitting} onClick={handleCreateProposal}>
                  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {isSubmitting ? "Submitting..." : "Submit Proposal"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {isLoading ? (
        <div className="flex flex-col justify-center items-center h-64 text-muted-foreground">
          <Loader2 className="animate-spin h-10 w-10 mb-4" />
          <p>Loading proposals...</p>
        </div>
      ) : error ? (
        <div className="bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-700 p-4 rounded-lg text-center">
          <h3 className="font-semibold mb-2">Error Loading Proposals</h3>
          <p>{error}</p>
          <Button variant="outline" size="sm" onClick={fetchProposals} className="mt-4">
            Try Again
          </Button>
        </div>
      ) : proposals.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-20 border-2 border-dashed rounded-xl">
          <FileText className="h-16 w-16 text-muted-foreground" />
          <h2 className="mt-6 text-2xl font-semibold">No Proposals Yet</h2>
          <p className="mt-2 text-muted-foreground">Get started by creating your first campaign proposal.</p>
          {userRole === 'CLIENT' && (
            <Button className="mt-6" onClick={() => setIsCreateProposalDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Create New Proposal
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {proposals.map((proposal) => (
            <ProposalCard
              key={proposal.id}
              proposal={proposal}
              userRole={userRole} // ✅ Pass the role down
              onSelect={() => setSelectedProposal(proposal)}
              onAccept={handleAcceptProposal}
              onReject={handleRejectProposal}
              isProcessing={processingProposalId === proposal.id}
            />
          ))}
        </div>
      )}

      <ProposalDetailsDialog
        proposal={selectedProposal}
        userRole={userRole} // ✅ Pass the role down
        onOpenChange={(open) => !open && setSelectedProposal(null)}
        onAccept={handleAcceptProposal}
        onReject={handleRejectProposal}
        isProcessing={processingProposalId === selectedProposal?.id}
      />
    </div>
  )
}