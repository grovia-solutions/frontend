"use client"

import { useState, useEffect } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Building,
  Plus, // Not used, but keeping it
  Loader2,
  Search,
  User, // Not used, but keeping it
  UserPlus,
} from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { useToast } from "@/components/ui/use-toast"
import { logout } from "@/lib/api"
import { 
  createClient,
  createClientUser, 
  assignManagerToClient,
  getUsers,
  searchUsers,
  updateUserDetails,
  getClientAssignments,
  getClientUsers, // You already had this imported, which is great!
  getAllClients,
} from "@/lib/api"

export default function AdminPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const searchParams = new URLSearchParams(location.search)
  const view = searchParams.get("view") || "dashboard"
  const roleFilter = searchParams.get("role")
  const clientId = searchParams.get("clientId") // ADDED: Get clientId from URL
  const { toast } = useToast()

  const [users, setUsers] = useState([])
  const [clients, setClients] = useState([])
  const [managers, setManagers] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [clientAssignments, setClientAssignments] = useState([])

  const [showCreateClientDialog, setShowCreateClientDialog] = useState(false)
  const [showCreateUserDialog, setShowCreateUserDialog] = useState(false)
  const [showAssignManagerDialog, setShowAssignManagerDialog] = useState(false)
  const [showEditUserDialog, setShowEditUserDialog] = useState(false)
  
  const [selectedClient, setSelectedClient] = useState(null)
  const [editUser, setEditUser] = useState({ id: '', name: "", email: "", role: "" })
  const [newClient, setNewClient] = useState({ name: "", industry: "" })
  const [newUser, setNewUser] = useState({ name: "", email: "", role: "CLIENT", password: "" })
  const [selectedManager, setSelectedManager] = useState("")
  
  useEffect(() => {
    // Reset search query when view changes
    setSearchQuery("")
    fetchData()
  }, [view, roleFilter, clientId]) // ADDED: clientId dependency

  useEffect(() => {
    // This effect handles debounced searching
    const delayDebounceFn = setTimeout(() => {
      if (searchQuery) {
        handleSearch()
      } else {
        // If search is cleared, fetch the original data for the current view
        fetchData()
      }
    }, 500)
    return () => clearTimeout(delayDebounceFn)
  }, [searchQuery])

  const fetchData = async () => {
    try {
      setIsLoading(true)
      setError(null)

      // ADDED: Logic to handle fetching users for a specific client
      if (view === 'users' && clientId) {
        const clientUsersData = await getClientUsers(clientId)
        setUsers(clientUsersData.data || [])
        setIsLoading(false)
        return // Exit early after fetching client-specific users
      }
      
      // Original switch statement
      switch (view) {
        case "users":
          const usersData = await getUsers(roleFilter)
          setUsers(usersData.data)
          break
        case "clients":
          // This view is not explicitly used by a sidebar link, but let's assume it's for all CLIENT role users
          const clientsData = await getUsers("CLIENT")
          setUsers(clientsData.data)
          break
        case "managers":
          const managersData = await getUsers("MANAGER")
          setManagers(managersData.data) // Keep managers state separate for dropdowns
          setUsers(managersData.data)
          break
        case "assignment":
          // Fetch assignments and all managers for the dropdown
          const [assignmentsData, allManagers] = await Promise.all([
             getClientAssignments(),
             getUsers("MANAGER")
          ])
          setClientAssignments(assignmentsData.data || [])
          setManagers(allManagers.data || [])
          break
        default: // dashboard view
          const [allClientsData, dashboardManagers] = await Promise.all([
             getAllClients(),
             getUsers("MANAGER")
          ])
          setClients(allClientsData.data || [])
          setManagers(dashboardManagers.data || [])
      }
    } catch (err) {
      console.error("Error fetching data:", err)
      const errorMessage = err.response?.data?.message || err.message || "Failed to fetch data"
      setError(errorMessage)
      toast({ title: "Error", description: errorMessage, variant: "destructive" })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSearch = async () => {
    // Search is for all users, not client-specific ones. Clear clientId for search.
    if (clientId) {
        navigate('/admin?view=users')
    }
    try {
      setIsLoading(true)
      const searchResults = await searchUsers(searchQuery, roleFilter)
      setUsers(searchResults.data)
    } catch (err) {
      console.error("Error searching users:", err)
      toast({ title: "Error", description: "Failed to search users", variant: "destructive" })
    } finally {
      setIsLoading(false)
    }
  }
  
  const handleCreateClient = async () => {
    try {
      setIsSubmitting(true)
      await createClient(newClient)
      toast({ title: "Success", description: "Client created successfully" })
      setShowCreateClientDialog(false)
      setNewClient({ name: "", industry: "" })
      fetchData() // Refetch dashboard data
    } catch (err) {
      console.error("Error creating client:", err)
      toast({ title: "Error", description: err.response?.data?.message || "Failed to create client", variant: "destructive" })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEditUser = (user) => {
    setEditUser({ id: user.id, name: user.name, email: user.email, role: user.role })
    setShowEditUserDialog(true)
  }

  const handleUpdateUser = async () => {
    try {
      setIsSubmitting(true)
      await updateUserDetails(editUser.id, editUser)
      toast({ title: "Success", description: "User updated successfully" })
      setShowEditUserDialog(false)
      fetchData() // Refetch user list
    } catch (err) {
      console.error("Error updating user:", err)
      toast({ title: "Error", description: "Failed to update user", variant: "destructive" })
    } finally {
      setIsSubmitting(false)
    }
  }

  // This function is now correctly handled by the updated fetchData logic
  const handleClientClick = (clientId) => {
    navigate(`/admin?view=users&clientId=${clientId}`)
  }
  
  const handleCreateUser = async () => {
    // This logic can create a user for a specific client from the dashboard
    if (!selectedClient) {
      toast({ title: "Error", description: "No client selected to add user to.", variant: "destructive" })
      return
    }
    
    try {
      setIsSubmitting(true)
      // The API endpoint is correct: /clients/{clientId}/users
      await createClientUser(selectedClient.id, newUser)
      toast({ title: "Success", description: `User created successfully for ${selectedClient.name}` })
      setShowCreateUserDialog(false)
      setNewUser({ name: "", email: "", role: "CLIENT", password: "" })
      setSelectedClient(null)
      // If we are on the user view for this client, refetch, otherwise no action needed.
      if (view === 'users' && clientId === selectedClient.id) {
          fetchData()
      }
    } catch (err) {
      console.error("Error creating user:", err)
      toast({ title: "Error", description: err.response?.data?.message || "Failed to create user", variant: "destructive" })
    } finally {
      setIsSubmitting(false)
    }
  }


const handleAssignManager = async () => {
  if (!selectedClient || !selectedClient.id || !selectedManager) {
    toast({ title: "Error", description: "Please select both a client and a manager", variant: "destructive" });
    return;
  }
  try {
    setIsSubmitting(true);
    
    // 1. Call the API. We assume it works on the backend.
    await assignManagerToClient(selectedClient.id, selectedManager);

    // 2. Perform the IMMEDIATE manual UI update. This makes the UI look correct.
    const assignedManagerDetails = managers.find(m => m.id === selectedManager);

    if (assignedManagerDetails) {
        setClientAssignments(prevAssignments => 
          prevAssignments.map(assignment => {
            if (assignment.clientId === selectedClient.id) {
              // Return a new object with the correct assigned status and manager info
              return {
                ...assignment,
                isAssigned: true,
                managerId: assignedManagerDetails.id,
                managerName: assignedManagerDetails.name,
              };
            }
            // For all other clients, return them unchanged
            return assignment;
          })
        );
    }
    
    toast({ title: "Success", description: "Manager assigned successfully" });
    
    // 3. Reset the dialog state. We do NOT call fetchData() or setTimeout().
    setShowAssignManagerDialog(false);
    setSelectedManager("");
    setSelectedClient(null);

  } catch (err) {
    // The catch block remains the same to handle real errors from the API call
    console.error("Error assigning manager:", err);
    toast({
      title: "Error",
      description: err.message || "Failed to assign manager",
      variant: "destructive",
    });
  } finally {
    setIsSubmitting(false);
  }
};

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-80px)]">
        <Loader2 className="animate-spin h-10 w-10 text-primary" />
      </div>
    )
  }
  if (error) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-80px)]">
        <div className="text-red-500 p-4 border border-red-500 rounded-md">Error: {error}</div>
      </div>
    )
  }

  const renderUsersView = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold capitalize">
          {/* ADDED: Show which client's users are being viewed */}
          {clientId ? `Users for Client` : `${view} Management`}
        </h1>
        <div className="flex gap-4">
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search by name or email..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-8 w-64"/>
          </div>
        </div>
      </div>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users && users.length > 0 ? users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell><span className="capitalize">{user.role.toLowerCase()}</span></TableCell>
                  <TableCell><Button variant="outline" size="sm" onClick={() => handleEditUser(user)}>Edit</Button></TableCell>
                </TableRow>
              )) : (
                <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">No users found.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )

  const renderAssignmentView = () => (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Client Assignments</h1>
      <div className="grid gap-8 md:grid-cols-1 lg:grid-cols-2">
        {/* Card for Unassigned Clients */}
        <Card>
          <CardHeader>
            <CardTitle>Unassigned Clients</CardTitle>
            <CardDescription>These clients are waiting for a manager.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Client Name</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clientAssignments
                  .filter(client => !client.isAssigned)
                  .map(client => (
                    <TableRow key={client.clientId}>
                      <TableCell className="font-medium">{client.clientName}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => {
                            setSelectedClient({ id: client.clientId, name: client.clientName });
                            setShowAssignManagerDialog(true);
                          }}
                        >
                          Assign Manager
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
  
        {/* Card for Assigned Clients */}
        <Card>
          <CardHeader>
            <CardTitle>Assigned Clients</CardTitle>
            <CardDescription>Clients with an active manager.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Client Name</TableHead>
                  <TableHead>Assigned Manager</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clientAssignments
                  .filter(client => client.isAssigned)
                  .map(client => (
                    <TableRow key={client.clientId}>
                      <TableCell className="font-medium">{client.clientName}</TableCell>
                      <TableCell>{client.managerName}</TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  // --- JSX RENDER ---
  // The rest of your component remains the same, as the logic changes were sufficient.
  // ... (pasting the rest for completeness)
  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="flex justify-end mb-6">
        <Button size="sm" onClick={logout} variant="destructive">Sign Out</Button>
      </div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold">Admin Dashboard</h1>
        {view === 'dashboard' && (
          <Button onClick={() => setShowCreateClientDialog(true)}>
            <Building className="mr-2 h-4 w-4" /> Add New Client
          </Button>
        )}
      </div>

      {/* Conditional Rendering based on view */}
      {(view === "users" || view === "clients" || view === "managers") && renderUsersView()}
      {view === "assignment" && renderAssignmentView()}
      {view === "dashboard" && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {clients.map((client) => (
            <Card key={client.id} className="flex flex-col">
              <div className="cursor-pointer hover:bg-accent p-6 flex-grow" onClick={() => handleClientClick(client.id)}>
                <CardHeader className="p-0 mb-4">
                  <CardTitle>{client.name}</CardTitle>
                  <CardDescription>{client.industry}</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <p className="text-sm text-muted-foreground">Click to view users</p>
                </CardContent>
              </div>
              <DialogFooter className="p-4 border-t mt-auto">
                <Button 
                  size="sm" 
                  variant="ghost" 
                  className="w-full"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedClient(client);
                    setShowCreateUserDialog(true);
                  }}
                >
                  <UserPlus className="mr-2 h-4 w-4" />
                  Add User to this Client
                </Button>
              </DialogFooter>
            </Card>
          ))}
        </div>
      )}

      {/* All Dialogs remain the same */}
      <Dialog open={showCreateUserDialog} onOpenChange={setShowCreateUserDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New User for {selectedClient?.name || 'Client'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="role">Role</Label>
              <Select value={newUser.role} onValueChange={(value) => setNewUser({ ...newUser, role: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CLIENT">Client</SelectItem>
                  <SelectItem value="MANAGER">Manager</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateUserDialog(false)}>Cancel</Button>
            <Button onClick={handleCreateUser} disabled={isSubmitting}>
              {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Creating...</> : "Create User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <Dialog open={showCreateClientDialog} onOpenChange={setShowCreateClientDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Client</DialogTitle>
            <DialogDescription>Enter the details for the new client company.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="client-name">Client Name</Label>
              <Input id="client-name" placeholder="e.g., Acme Corporation" value={newClient.name} onChange={(e) => setNewClient({ ...newClient, name: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="client-industry">Industry</Label>
              <Input id="client-industry" placeholder="e.g., Technology" value={newClient.industry} onChange={(e) => setNewClient({ ...newClient, industry: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateClientDialog(false)}>Cancel</Button>
            <Button onClick={handleCreateClient} disabled={isSubmitting}>
              {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Creating...</> : "Create Client"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showEditUserDialog} onOpenChange={setShowEditUserDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-name">Name</Label>
              <Input id="edit-name" value={editUser.name} onChange={(e) => setEditUser({ ...editUser, name: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-email">Email</Label>
              <Input id="edit-email" type="email" value={editUser.email} onChange={(e) => setEditUser({ ...editUser, email: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-role">Role</Label>
              <Select value={editUser.role} onValueChange={(value) => setEditUser({ ...editUser, role: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CLIENT">Client</SelectItem>
                  <SelectItem value="MANAGER">Manager</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditUserDialog(false)}>Cancel</Button>
            <Button onClick={handleUpdateUser} disabled={isSubmitting}>
              {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Updating...</> : "Update User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showAssignManagerDialog} onOpenChange={setShowAssignManagerDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Manager to {selectedClient?.name}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="manager">Select Manager</Label>
              <Select value={selectedManager} onValueChange={setSelectedManager}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a manager" />
                </SelectTrigger>
                <SelectContent>
                  {managers.map((manager) => (
                    <SelectItem key={manager.id} value={manager.id}>
                      {manager.name} ({manager.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAssignManagerDialog(false)}>Cancel</Button>
            <Button onClick={handleAssignManager} disabled={isSubmitting}>
              {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Assigning...</> : "Assign Manager"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}