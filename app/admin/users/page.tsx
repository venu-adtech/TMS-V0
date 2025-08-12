"use client"

import { useState, useEffect } from "react"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus, Search, Edit, Trash2, Mail, Key } from "lucide-react"
import { useNotifications } from "@/hooks/use-notifications"

interface User {
  id: string // UUID
  name: string
  email: string
  role: "vendor" | "tender-creator"
  status: "active" | "inactive"
  createdAt: string
}

export default function UserManagement() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [isAddUserOpen, setIsAddUserOpen] = useState(false)
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    role: "" as "vendor" | "tender-creator" | "",
  })

  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [isEditUserOpen, setIsEditUserOpen] = useState(false)
  const [editUserData, setEditUserData] = useState({
    name: "",
    email: "",
    role: "" as "vendor" | "tender-creator" | "",
    status: "" as "active" | "inactive" | "",
  })

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000"
        const token = typeof window !== "undefined" ? localStorage.getItem("token") : null
        const res = await fetch(`${baseUrl}/api/users`, {
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        })
        if (!res.ok) throw new Error("Failed to fetch users")
        const data = await res.json()
        // Map API response to User[] (id is uuid)
        const apiUsers = (data.data || []).map((u: any) => ({
          id: u.id, // UUID from DB
          name: `${u.first_name} ${u.last_name}`,
          email: u.email,
          role: u.role,
          status: u.is_active ? "active" : "inactive",
          createdAt: u.created_at ? u.created_at.split("T")[0] : "",
        }))
        setUsers(apiUsers)
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    fetchUsers()
  }, [])

  const filteredUsers = users.filter(
    (user) =>
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const generateRandomPassword = () => {
    return Math.random().toString(36).slice(-8)
  }

  const { sendNotification } = useNotifications("admin")

  const handleAddUser = async () => {
    if (newUser.name && newUser.email && newUser.role) {
      try {
        const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000"
        const token = typeof window !== "undefined" ? localStorage.getItem("token") : null
        const [first_name, ...rest] = newUser.name.trim().split(" ")
        const last_name = rest.join(" ") || ""
        const password = generateRandomPassword()
        const res = await fetch(`${baseUrl}/api/auth/register`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            email: newUser.email,
            password,
            first_name,
            last_name,
            role: newUser.role,
            company_name: "",
            phone: "",
          }),
        })
        if (!res.ok) throw new Error("Failed to create user")
        const data = await res.json()
        const u = data.data?.user
        if (u) {
          const user: User = {
            id: u.id, // UUID from DB
            name: `${u.first_name} ${u.last_name}`,
            email: u.email,
            role: u.role,
            status: "active",
            createdAt: u.created_at ? u.created_at.split("T")[0] : new Date().toISOString().split("T")[0],
          }
          setUsers([...users, user])
          // Send notification about new user registration
          await sendNotification("user_registered", {
            userName: user.name,
            role: user.role,
          })
          setNewUser({ name: "", email: "", role: "" })
          setIsAddUserOpen(false)
          // TODO: Send email with credentials
          console.log(`Email sent to ${user.email} with password: ${password}`)
        }
      } catch (err: any) {
        setError(err.message)
      }
    }
  }

  const handleEditUser = (user: User) => {
    setEditingUser(user)
    setEditUserData({
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
    })
    setIsEditUserOpen(true)
  }

  const handleUpdateUser = async () => {
    if (editingUser && editUserData.name && editUserData.email && editUserData.role) {
      try {
        const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000"
        const token = typeof window !== "undefined" ? localStorage.getItem("token") : null
        const [first_name, ...rest] = editUserData.name.trim().split(" ")
        const last_name = rest.join(" ") || ""
        const res = await fetch(`${baseUrl}/api/users/${editingUser.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            email: editUserData.email,
            first_name,
            last_name,
            role: editUserData.role,
            status: editUserData.status,
          }),
        })
        if (!res.ok) throw new Error("Failed to update user")
        const data = await res.json()
        const u = data.data
        if (u) {
          const updatedUser: User = {
            id: u.id, // UUID from DB
            name: `${u.first_name} ${u.last_name}`,
            email: u.email,
            role: u.role,
            status: u.is_active ? "active" : "inactive",
            createdAt: u.created_at ? u.created_at.split("T")[0] : editingUser.createdAt,
          }
          setUsers(users.map((user) => (user.id === editingUser.id ? updatedUser : user)))
          setIsEditUserOpen(false)
          setEditingUser(null)
          console.log(`User ${updatedUser.name} updated successfully`)
        }
      } catch (err: any) {
        setError(err.message)
      }
    }
  }

  const handleDeleteUser = (userId: string) => {
    setUsers(users.filter((user) => user.id !== userId))
  }

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "vendor":
        return "bg-blue-100 text-blue-800"
      case "tender-creator":
        return "bg-green-100 text-green-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getStatusBadgeColor = (status: string) => {
    return status === "active" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
  }

  // Replace the loading and error UI as needed
  if (loading) {
    return (
      <DashboardLayout userRole="admin" userName="Admin User" userEmail="admin@tms.com">
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
        </div>
      </DashboardLayout>
    )
  }
  if (error) {
    return (
      <DashboardLayout userRole="admin" userName="Admin User" userEmail="admin@tms.com">
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-red-600 text-lg font-semibold">{error}</div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout userRole="admin" userName="Admin User" userEmail="admin@tms.com">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">User Management</h1>
            <p className="text-muted-foreground">Manage vendors and tender creators in your system</p>
          </div>

          <Dialog open={isAddUserOpen} onOpenChange={setIsAddUserOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add New User
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Add New User</DialogTitle>
                <DialogDescription>
                  Create a new user account. They will receive login credentials via email.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    value={newUser.name}
                    onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                    placeholder="Enter full name"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    value={newUser.email}
                    onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                    placeholder="Enter email address"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="role">User Role</Label>
                  <Select
                    value={newUser.role}
                    onValueChange={(value: "vendor" | "tender-creator") => setNewUser({ ...newUser, role: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select user role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="vendor">Vendor</SelectItem>
                      <SelectItem value="tender-creator">Tender Creator</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="bg-blue-50 p-3 rounded-lg">
                  <div className="flex items-center gap-2 text-sm text-blue-800">
                    <Key className="h-4 w-4" />
                    <span>A random password will be generated and sent via email</span>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddUserOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleAddUser}>
                  <Mail className="mr-2 h-4 w-4" />
                  Create User & Send Email
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Edit User Dialog */}
          <Dialog open={isEditUserOpen} onOpenChange={setIsEditUserOpen}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Edit User</DialogTitle>
                <DialogDescription>Update user information and settings.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-name">Full Name</Label>
                  <Input
                    id="edit-name"
                    value={editUserData.name}
                    onChange={(e) => setEditUserData({ ...editUserData, name: e.target.value })}
                    placeholder="Enter full name"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-email">Email Address</Label>
                  <Input
                    id="edit-email"
                    type="email"
                    value={editUserData.email}
                    onChange={(e) => setEditUserData({ ...editUserData, email: e.target.value })}
                    placeholder="Enter email address"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-role">User Role</Label>
                  <Select
                    value={editUserData.role}
                    onValueChange={(value: "vendor" | "tender-creator") =>
                      setEditUserData({ ...editUserData, role: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select user role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="vendor">Vendor</SelectItem>
                      <SelectItem value="tender-creator">Tender Creator</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-status">Status</Label>
                  <Select
                    value={editUserData.status}
                    onValueChange={(value: "active" | "inactive") =>
                      setEditUserData({ ...editUserData, status: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsEditUserOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleUpdateUser}>Update User</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{users.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Vendors</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{users.filter((u) => u.role === "vendor").length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Tender Creators</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{users.filter((u) => u.role === "tender-creator").length}</div>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <Card>
          <CardHeader>
            <CardTitle>User List</CardTitle>
            <CardDescription>Manage all users in your system</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 mb-4">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search users by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-sm"
              />
            </div>

            {/* Users Table */}
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <Badge className={getRoleBadgeColor(user.role)}>{user.role.replace("-", " ")}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusBadgeColor(user.status)}>{user.status}</Badge>
                      </TableCell>
                      <TableCell>{user.createdAt}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="sm" onClick={() => handleEditUser(user)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteUser(user.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
