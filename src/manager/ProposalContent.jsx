"use client";

import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { CheckCircle, DollarSign, FileText, Loader2, Eye, AlertTriangle, Check, X, Rocket, MessageSquare, Briefcase } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// This is the same reusable function from the client component. No changes needed.
const getStatusStyles = (status) => {
  switch (status) {
    case "ACTIVE":
      return {
        badgeClassName: "bg-green-100 text-green-700 border-green-300 dark:bg-green-900/50 dark:text-green-300 dark:border-green-700",
        icon: <Rocket className="h-4 w-4 text-green-600 dark:text-green-400" />,
        text: "Active",
        cardBorderClassName: "border-l-4 border-green-500",
      };
    case "APPROVED_BY_CLIENT":
      return {
        badgeClassName: "bg-sky-100 text-sky-700 border-sky-300 dark:bg-sky-900/50 dark:text-sky-300 dark:border-sky-700",
        icon: <CheckCircle className="h-4 w-4 text-sky-600 dark:text-sky-400" />,
        text: "Approved",
        cardBorderClassName: "border-l-4 border-sky-500",
      };
    case "REJECTED_BY_CLIENT":
      return {
        badgeClassName: "bg-red-100 text-red-700 border-red-300 dark:bg-red-900/50 dark:text-red-300 dark:border-red-700",
        icon: <X className="h-4 w-4 text-red-600 dark:text-red-400" />,
        text: "Rejected",
        cardBorderClassName: "border-l-4 border-red-500",
      };
    case "PENDING_CLIENT_APPROVAL":
      return {
        badgeClassName: "bg-yellow-100 text-yellow-700 border-yellow-300 dark:bg-yellow-900/50 dark:text-yellow-300 dark:border-yellow-700",
        icon: <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />,
        text: "Pending Client",
        cardBorderClassName: "border-l-4 border-yellow-500",
      };
    case "PROPOSAL":
    default:
      return {
        badgeClassName: "bg-gray-100 text-gray-700 border-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600",
        icon: <FileText className="h-4 w-4 text-gray-600 dark:text-gray-400" />,
        text: "Needs Review",
        cardBorderClassName: "border-l-4 border-gray-400",
      };
  }
};

// ✅ The Details Dialog is now tailored for manager actions
function ProposalDetailsDialog({ proposal, onOpenChange, onAddSuggestion, onStartCampaign, clientName }) {
  const [suggestion, setSuggestion] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!proposal) return null;

  const { text, badgeClassName, icon } = getStatusStyles(proposal.status);
  const proposalName = proposal.name || "Untitled Proposal";
  const proposalBudget = proposal.budget || 0;

  const handleSuggestionSubmit = async () => {
    if (!suggestion.trim()) {
        toast.error("Suggestion comment cannot be empty.");
        return;
    }
    setIsSubmitting(true);
    try {
        // ✅ FIX: This now correctly passes the raw suggestion string (e.g., "My comment")
        // to the onAddSuggestion function from the parent page.
        await onAddSuggestion(proposal.id, suggestion);
        
        setSuggestion("");
        onOpenChange(false); // Close dialog on success
    } catch (err) {
        // The parent (ManagerPage) will show the error toast.
    } finally {
        setIsSubmitting(false);
    }
  };

  const handleStartCampaignSubmit = async () => {
    setIsSubmitting(true);
    try {
        await onStartCampaign(proposal.id);
        toast.success("Campaign has been started successfully!");
        onOpenChange(false); // Close dialog on success
    } catch(err) {
        // Error toast is handled in the parent component
    } finally {
        setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={!!proposal} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl">{proposalName}</DialogTitle>
          <div className="flex items-center gap-4 pt-1">
            <Badge className={cn("text-xs py-1 px-2 flex items-center gap-1.5", badgeClassName)}>
              {icon}
              <span>{text}</span>
            </Badge>
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Briefcase className="h-4 w-4" />
                <span>{clientName}</span>
            </div>
          </div>
          <DialogDescription className="pt-2">{proposal.details || "No details provided."}</DialogDescription>
        </DialogHeader>
        
        <div className="space-y-3 py-4">
          <div>
            <span className="text-sm font-medium text-muted-foreground">Proposed Budget: </span>
            <span className="font-semibold">${Number(proposalBudget).toLocaleString()}</span>
          </div>
        </div>

        {/* ✅ Conditional action section for the manager */}
        {proposal.status === 'PROPOSAL' && (
          <div className="space-y-2 pt-4 border-t">
            <Label htmlFor="suggestion" className="font-semibold">Add Suggestion or Comment</Label>
            <Textarea
              id="suggestion"
              placeholder="e.g., 'Recommend increasing budget for social media channels by 15%...'"
              value={suggestion}
              onChange={(e) => setSuggestion(e.target.value)}
              className="min-h-[100px]"
            />
            <Button onClick={handleSuggestionSubmit} disabled={isSubmitting} className="w-full">
              {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <MessageSquare className="mr-2 h-4 w-4" />}
              Submit to Client for Approval
            </Button>
          </div>
        )}

        <DialogFooter className="pt-4">
          {proposal.status === 'APPROVED_BY_CLIENT' && (
             <Button onClick={handleStartCampaignSubmit} disabled={isSubmitting} className="w-full bg-green-600 hover:bg-green-700">
                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Rocket className="mr-2 h-4 w-4" />}
                Start Campaign
            </Button>
          )}
          <DialogClose asChild>
            <Button variant="outline" className="w-full">Close</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ✅ Main component for the manager's view
export default function ProposalContent({
  allProposals = [],
  clients = [],
  selectedProposal,
  onProposalSelect,
  onAddSuggestion,
  onStartCampaign,
}) {

  // Create a memoized map for quick client name lookups
  const clientNameMap = useMemo(() => {
    return clients.reduce((acc, client) => {
      acc[client.id] = client.name;
      return acc;
    }, {});
  }, [clients]);

  return (
    <div className="container mx-auto p-4 md:p-6 lg:p-8">
      <div className="mb-8">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Proposal Review</h1>
        <p className="text-muted-foreground mt-2">Review, comment on, and manage proposals submitted by your clients.</p>
      </div>

      {allProposals.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-20 border-2 border-dashed rounded-xl">
          <FileText className="h-16 w-16 text-muted-foreground" />
          <h2 className="mt-6 text-2xl font-semibold">No Proposals Found</h2>
          <p className="mt-2 text-muted-foreground">There are currently no proposals awaiting your review.</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {allProposals.map((proposal) => {
            const { text, badgeClassName, icon, cardBorderClassName } = getStatusStyles(proposal.status);
            const proposalName = proposal.name || "Untitled Proposal";
            const proposalBudget = proposal.budget || 0;

            return (
              <Card
                key={proposal.id}
                className={cn(
                  "flex flex-col h-full group transition-all duration-200 ease-in-out hover:shadow-lg cursor-pointer",
                  cardBorderClassName
                )}
                onClick={() => onProposalSelect(proposal)}
              >
                <CardHeader className="pb-3">
                    <div className="flex justify-between items-start gap-2 mb-1">
                        <CardTitle className="text-lg font-semibold group-hover:text-primary transition-colors">{proposalName}</CardTitle>
                        <Badge className={cn("whitespace-nowrap text-xs py-1 px-2 flex items-center gap-1.5", badgeClassName)}>
                            {icon}
                            <span>{text}</span>
                        </Badge>
                    </div>
                    <CardDescription className="flex items-center gap-1.5 text-xs">
                        <Briefcase className="h-3 w-3" />
                        <span>Client: {clientNameMap[proposal.clientId] || "Unknown"}</span>
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex-grow space-y-2 pt-0 pb-3">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <DollarSign className="w-4 h-4" />
                        <span>{`$${Number(proposalBudget).toLocaleString()}`}</span>
                    </div>
                    <p className="text-xs line-clamp-2 h-[2.25rem] text-muted-foreground">
                        {proposal.details || "No details provided."}
                    </p>
                </CardContent>
                <CardFooter className="bg-slate-50 dark:bg-slate-800/30 p-3 flex justify-end border-t">
                    <Button variant="outline" size="sm" className="bg-background hover:bg-accent">
                        <Eye className="mr-2 h-4 w-4" />
                        {proposal.status === 'PROPOSAL' ? 'Review' : 'View Details'}
                    </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      {/* The Details Dialog is rendered when a proposal is selected */}
      <ProposalDetailsDialog
        proposal={selectedProposal}
        onOpenChange={(open) => !open && onProposalSelect(null)}
        onAddSuggestion={onAddSuggestion}
        onStartCampaign={onStartCampaign}
        clientName={selectedProposal ? clientNameMap[selectedProposal.clientId] : ""}
      />
    </div>
  );
}