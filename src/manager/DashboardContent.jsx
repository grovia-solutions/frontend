// src/app/manager/DashboardContent.jsx

"use client";

import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage } from "@/components/ui/breadcrumb";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  FileText,
  Clock,
  CheckCircle,
  ChevronRight,
  DollarSign, // ✅ Import the DollarSign icon
} from "lucide-react";

export default function DashboardContent({
  manager,
  clients = [],
  proposals = [],
  onClientSelect,
  onProposalSelect,
  onViewChange,
}) {
  const totalClients = clients.length;

  // ✅ CORRECTED LOGIC: Use the backend status 'PROPOSAL'
  const pendingProposals = proposals.filter((p) => p.status === "PROPOSAL");
  const pendingProposalsCount = pendingProposals.length;

  // ✅ NEW: Calculate the total budget of pending proposals
  const totalPendingBudget = pendingProposals.reduce((sum, p) => sum + (p.budget || 0), 0);

  const recentProposals = [...proposals]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)) // Use createdAt for sorting
    .slice(0, 5);

  const clientsWithPendingProposals = clients
    .filter((client) => proposals.some((p) => p.clientId === client.id && p.status === "PROPOSAL"))
    .slice(0, 3);

  const getClientName = (clientId) => {
      const client = clients.find(c => c.id === clientId);
      return client?.name || "Unknown Client";
  }

  return (
    <SidebarInset>
      <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>Dashboard</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>
      <div className="flex flex-1 flex-col gap-6 p-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold">Welcome back, {manager.name}</h1>
          <p className="text-sm text-muted-foreground mt-1">Here's a quick overview of your workspace.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalClients}</div>
              <p className="text-xs text-muted-foreground mt-1">Managed by you</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Proposals</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {/* ✅ Use the corrected count */}
              <div className="text-2xl font-bold">{pendingProposalsCount}</div>
              <p className="text-xs text-muted-foreground mt-1">Awaiting your review</p>
            </CardContent>
          </Card>
          
          {/* ✅ REPLACED "Client Engagement" with the new, logical card */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Budget for Review</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {`$${totalPendingBudget.toLocaleString()}`}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Across {pendingProposalsCount} proposals
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Proposals</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentProposals.length > 0 ? (
                  recentProposals.map((proposal) => (
                    <div
                      key={proposal.id}
                      className="flex items-center justify-between p-2 rounded-md hover:bg-muted/50 cursor-pointer"
                      onClick={() => onProposalSelect(proposal)} // Pass the full object
                    >
                      <div>
                        <p className="font-medium">{proposal.name}</p>
                        <p className="text-xs text-muted-foreground">{getClientName(proposal.clientId)}</p>
                      </div>
                       {proposal.status === "PROPOSAL" ? (
                        <Badge variant="outline" className="text-orange-600 border-orange-500/50 bg-orange-500/10">
                          <Clock className="mr-1 h-3 w-3" />
                          Needs Review
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-green-600 border-green-500/50 bg-green-500/10">
                          <CheckCircle className="mr-1 h-3 w-3" />
                          Reviewed
                        </Badge>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-center text-muted-foreground py-4">No recent proposals.</p>
                )}
              </div>
              <Button variant="outline" className="w-full mt-4" onClick={() => onViewChange("proposals")}>
                View All Proposals <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Clients with Pending Items</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {clientsWithPendingProposals.length > 0 ? (
                  clientsWithPendingProposals.map((client) => (
                    <div
                      key={client.id}
                      className="flex items-center justify-between p-2 rounded-md hover:bg-muted/50 cursor-pointer"
                      onClick={() => onClientSelect(client.id)}
                    >
                      <div>
                        <p className="font-medium">{client.name}</p>
                        <p className="text-xs text-muted-foreground">{client.industry}</p>
                      </div>
                      <Button variant="ghost" size="sm">View <ChevronRight className="ml-1 h-4 w-4" /></Button>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-muted-foreground py-4">No clients require immediate attention.</p>
                )}
              </div>
              <Button variant="outline" className="w-full mt-4" onClick={() => onViewChange("clients")}>
                View All Clients <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </SidebarInset>
  );
}