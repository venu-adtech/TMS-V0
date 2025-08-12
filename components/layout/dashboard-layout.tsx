"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Sidebar } from "./sidebar"
import { NotificationCenter } from "@/components/notifications/notification-center"
import { VendorNotificationCenter } from "@/components/notifications/vendor-notification-center"
import { useAuth } from "@/hooks/use-auth"

interface DashboardLayoutProps {
  children: React.ReactNode
  userRole: string
  userName: string
  userEmail: string
}

export function DashboardLayout({ children, userRole, userName, userEmail }: DashboardLayoutProps) {
  const { user, isAuthenticated, isLoading } = useAuth()
  const router = useRouter()

  const [dashboardData, setDashboardData] = useState<any>(null)
  const [dashboardError, setDashboardError] = useState<string | null>(null)
  const [loadingDashboard, setLoadingDashboard] = useState(true)

  // Helper to get dashboard endpoint by role
  const getDashboardEndpoint = (role: string) => {
    if (role === "admin") return "/api/dashboard/admin"
    if (role === "tender-creator") return "/api/dashboard/tender-creator"
    if (role === "vendor") return "/api/dashboard/vendor"
    return null
  }

  // Add this helper to get the full API URL
  const getApiUrl = (endpoint: string) => {
    const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000"
    return `${baseUrl}${endpoint}`
  }

  // Helper to get token from localStorage
  const getToken = () => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("token")
    }
    return null
  }

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login')
    }
  }, [isAuthenticated, isLoading, router])

  useEffect(() => {
    if (isAuthenticated && user) {
      setLoadingDashboard(true)
      setDashboardError(null)
      const endpoint = getDashboardEndpoint(user.role)
      if (!endpoint) {
        setDashboardError("Unknown user role")
        setLoadingDashboard(false)
        return
      }
      const token = getToken()
      fetch(getApiUrl(endpoint), {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      })
        .then(async (res) => {
          if (!res.ok) {
            const err = await res.json().catch(() => ({}))
            throw new Error(err.message || "Failed to fetch dashboard data")
          }
          return res.json()
        })
        .then((data) => {
          setDashboardData(data.data)
          setLoadingDashboard(false)
        })
        .catch((err) => {
          setDashboardError(err.message)
          setLoadingDashboard(false)
        })
    }
  }, [isAuthenticated, user])

  if (isLoading || loadingDashboard) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!isAuthenticated || !user) {
    return null
  }

  if (dashboardError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-red-600 text-lg font-semibold">{dashboardError}</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex h-screen">
        <Sidebar 
          userRole={user.role} 
          userName={`${user.first_name} ${user.last_name}`} 
          userEmail={user.email} 
        />
        <div className="flex-1 flex flex-col overflow-hidden">
          <header className="bg-white shadow-sm border-b px-4 sm:px-6 py-4 flex-shrink-0">
            <div className="flex items-center justify-between">
              <h1 className="text-lg sm:text-xl font-semibold text-gray-900 truncate">
                Welcome back, {user.first_name}
              </h1>
              <div className="flex items-center space-x-2 sm:space-x-4">
                {user.role === 'vendor' ? (
                  <VendorNotificationCenter />
                ) : (
                  <NotificationCenter />
                )}
              </div>
            </div>
          </header>
          <main className="flex-1 overflow-auto p-4 sm:p-6">
            {/* Pass dashboardData as prop to children if it's a function */}
            {children && typeof children === "function"
              ? (children({ dashboardData }))
              : children}
          </main>
        </div>
      </div>
    </div>
  )
}
