"use client"

import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Users, FileText, Gavel, Trophy } from "lucide-react"
import { useState, useEffect } from "react"

export default function AdminDashboard() {
  const [dashboardData, setDashboardData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000"
        const token = typeof window !== "undefined" ? localStorage.getItem("token") : null
        const res = await fetch(`${baseUrl}/api/dashboard/admin`, {
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          }
        })
        if (!res.ok) {
          throw new Error("Failed to fetch dashboard data")
        }
        const data = await res.json()
        setDashboardData(data.data)
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  if (loading) {
    return (
      <DashboardLayout userRole="admin" userName="Admin User" userEmail="admin@tms.com">
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
        </div>
      </DashboardLayout>
    )
  }

  if (error || !dashboardData) {
    return (
      <DashboardLayout userRole="admin" userName="Admin User" userEmail="admin@tms.com">
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-red-600 text-lg font-semibold">{error || "No data"}</div>
        </div>
      </DashboardLayout>
    )
  }

  // Map API data to UI
  const stats = {
    totalUsers: dashboardData.totalUsers,
    totalTenders: dashboardData.totalTenders,
    activeBids: dashboardData.activeBids,
    awardedTenders: dashboardData.awardedTenders,
  }

  // Tender status color mapping
  const statusColor: Record<string, string> = {
    draft: "bg-gray-500",
    published: "bg-blue-500",
    closed: "bg-orange-500",
    awarded: "bg-green-500",
  }

  const tendersByStatus = (dashboardData.tenderStatusBreakdown || []).map((item: any) => ({
    status: item.status.charAt(0).toUpperCase() + item.status.slice(1),
    count: item.count,
    color: statusColor[item.status] || "bg-gray-400",
  }))

  // For progress calculation, use totalTenders or fallback to 1 to avoid division by zero
  const totalTenders = stats.totalTenders || 1

  // You may want to format recentActivity for your UI if needed
  // Here, just show date as time for demo
  const recentActivity = (dashboardData.recentActivity || []).map((item: any, idx: number) => ({
    id: idx + 1,
    type: "activity",
    message: `Tenders created: ${item.count}`,
    time: new Date(item.date).toLocaleDateString(),
    user: "System",
  }))

  return (
    <DashboardLayout userRole="admin" userName="Admin User" userEmail="admin@tms.com">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Admin Dashboard</h1>
            <p className="text-muted-foreground">Welcome back! Here's what's happening with your tenders.</p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
               {/* <pre>{JSON.stringify(dashboardData, null, 2)}</pre> */}
              <div className="text-2xl font-bold">{dashboardData.totals.users}</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-green-600">{dashboardData.usersChange || ""}</span>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Tenders</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{dashboardData.totals.tenders}</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-green-600">{dashboardData.tendersChange || ""}</span>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Bids</CardTitle>
              <Gavel className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{dashboardData.totals.bids}</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-blue-600">{dashboardData.bidsChange || ""}</span>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Awarded Tenders</CardTitle>
              <Trophy className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{dashboardData.totals.awardedTenders}</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-green-600">{dashboardData.awardedChange || ""}</span>
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Tender Status Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>Tender Status Breakdown</CardTitle>
              <CardDescription>Current status distribution of all tenders</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {dashboardData.tendersByStatus?.map((item) => (
                <div key={item.status} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${item.color}`} />
                    <span className="text-sm font-medium">{item.status}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">{item.count}</span>
                    <Progress value={(item.count / totalTenders) * 100} className="w-20" />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Latest updates from your tender management system</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-2 h-2 bg-blue-600 rounded-full mt-2" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{activity.message}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-muted-foreground">{activity.user}</span>
                        <span className="text-xs text-muted-foreground">•</span>
                        <span className="text-xs text-muted-foreground">{activity.time}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  )
}
