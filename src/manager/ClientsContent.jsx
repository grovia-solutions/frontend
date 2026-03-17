// src/app/manager/ClientsContent.jsx

"use client";

import { useState } from "react";
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { FileText, Mail, Phone, Building, Calendar, CheckCircle, Clock, Search, ChevronRight, Briefcase } from "lucide-react";

export default function ClientsContent({ clients = [], selectedClientId, onClientSelect, onProposalSelect, proposals = [] }) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredClients = clients.filter(client =>
    (client.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (client.industry || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedClient = clients.find(client => client.id === selectedClientId);
  const clientProposals = selectedClient ? proposals.filter(p => p.clientId === selectedClient.id) : [];

  const handleBack = () => onClientSelect(null);

  return (
    <SidebarInset>
      <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild><a href="#" onClick={() => onClientSelect(null)}>Clients</a></BreadcrumbLink>
            </BreadcrumbItem>
            {selectedClient && (
              <>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>{selectedClient.name}</BreadcrumbPage>
                </BreadcrumbItem>
              </>
            )}
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex flex-1 flex-col gap-6 p-6">
        {!selectedClient ? (
          // List View
          <>
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-semibold">All Clients</h1>
                <p className="text-sm text-muted-foreground mt-1">View and manage your assigned clients.</p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search clients..." className="pl-9" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredClients.length > 0 ? (
                filteredClients.map((client) => (
                  <Card key={client.id} className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => onClientSelect(client.id)}>
                    <CardHeader>
                      <CardTitle>{client.name}</CardTitle>
                      <CardDescription>{client.industry}</CardDescription>
                    </CardHeader>
                    <CardContent>
                       <p className="text-sm text-muted-foreground">
                          {proposals.filter(p => p.clientId === client.id).length} proposals submitted
                       </p>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <p className="col-span-full text-center py-10 text-muted-foreground">No clients found.</p>
              )}
            </div>
          </>
        ) : (
          // Detail View
          <div className="space-y-6">
            <Button variant="outline" onClick={handleBack}>← Back to All Clients</Button>
            <Card>
              <CardHeader>
                <CardTitle>{selectedClient.name}</CardTitle>
                <CardDescription>{selectedClient.industry}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                 <p><Mail className="inline mr-2 h-4 w-4" /> {selectedClient.email}</p>
                 <p><Phone className="inline mr-2 h-4 w-4" /> {selectedClient.phone || 'N/A'}</p>
                 <p><Building className="inline mr-2 h-4 w-4" /> {selectedClient.company || 'N/A'}</p>
              </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle>Proposals from {selectedClient.name}</CardTitle>
                </CardHeader>
                <CardContent>
                    {clientProposals.length > 0 ? (
                        <div className="space-y-4">
                            {clientProposals.map(proposal => (
                                <div key={proposal.id} className="flex items-center justify-between p-3 border rounded-md hover:bg-muted/50">
                                    <div>
                                        <p className="font-medium">{proposal.title}</p>
                                        <p className="text-xs text-muted-foreground">Submitted: {new Date(proposal.dateSubmitted).toLocaleDateString()}</p>
                                    </div>
                                    <Button variant="outline" size="sm" onClick={() => onProposalSelect(proposal.id)}>
                                        View Proposal <ChevronRight className="ml-1 h-4 w-4"/>
                                    </Button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-center text-muted-foreground py-4">No proposals found for this client.</p>
                    )}
                </CardContent>
            </Card>
          </div>
        )}
      </div>
    </SidebarInset>
  );
}