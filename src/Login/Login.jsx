"use client"
 
import { useState } from "react";
// ✅ 1. Import the useNavigate hook from React Router
import { useNavigate } from "react-router-dom";
import { jwtDecode } from 'jwt-decode';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Eye, EyeOff, Users, DollarSign, TrendingUp, TrendingDown } from "lucide-react";
import SpendOverviewChart from "../components/ui/spend-overview-chart";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { login } from "@/lib/api"; // Assuming your api functions are here
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
 
 
// Helper function to format numbers (this part is fine)
const formatNumber = (num, isCurrency = false, isRate = false) => {
  if (isCurrency) {
    return `$${num.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  }
  if (isRate) {
    return `${num.toFixed(1)}%`;
  }
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1)}M`;
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`;
  }
  return num.toString();
};
 
const generateRandomStats = () => ({
  todaySpend: Math.floor(Math.random() * 20000) + 5000,
  impressions: Math.floor(Math.random() * 1000000) + 200000,
  conversions: Math.floor(Math.random() * 2000) + 500,
  todaySpendChange: (Math.random() * 20 - 10).toFixed(1), // Allow negative change
  impressionsChange: (Math.random() * 10 + 1).toFixed(1),
  conversionsChange: (Math.random() * 10 - 5).toFixed(1), // Allow negative change
  budgetUtilization: Math.floor(Math.random() * 25) + 70,
  campaignPerformance: Math.floor(Math.random() * 25) + 70,
});
 
export default function LoginPage() {
  const [email, setEmail] = useState("alice@nike.com"); // Pre-filled for easier testing
  const [password, setPassword] = useState("password123"); // Pre-filled for easier testing
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState("client"); // Keep role state for the form submission
  const [stats, setStats] = useState(generateRandomStats());
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
 
  // ✅ 2. Initialize the navigate hook
  const navigate = useNavigate();
 
    const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    if (!email || !password || !role) {
      setError("Please fill in all fields.");
      setIsLoading(false);
      return;
    }

    try {
      const response = await login({ email, password, role: role.toUpperCase() });

      if (!response.data || !response.data.token) {
        throw new Error("Login response was invalid or did not contain a token.");
      }
      
      const token = response.data.token;
      console.log('Received token from server.');

      localStorage.setItem('authToken', token);
      console.log('Token saved to localStorage.');
      
      const decodedToken = jwtDecode(token);
      console.log('Decoded Token Payload:', decodedToken);
      
      // ✅ FIX #1: Read from `decodedToken.roles` (plural array)
      const user = {
        id: decodedToken.userId,
        clientId: decodedToken.clientId,
        email: decodedToken.sub,
        roles: decodedToken.roles // <-- Save the entire roles array
      };
      
      localStorage.setItem('user', JSON.stringify(user));
      console.log('User data saved to localStorage.');

      // ✅ FIX #2: Check the first role in the `user.roles` array.
      // Your backend sends roles like "ROLE_ADMIN", "ROLE_MANAGER".
      // We will check for these directly.
      if (!user.roles || user.roles.length === 0) {
        throw new Error("Login succeeded but token contains no roles.");
      }

      // Check for roles in order of priority (Admin > Manager > Client)
      if (user.roles.includes("ROLE_ADMIN")) {
        console.log("Redirecting to /admin");
        navigate("/admin");
      } else if (user.roles.includes("ROLE_MANAGER")) {
        console.log(`Redirecting to /manager/${decodedToken.userId}`);
        navigate(`/manager/${decodedToken.userId}`);
      } else if (user.roles.includes("ROLE_CLIENT")) {
        console.log(`Redirecting to /client/${decodedToken.userId}`);
        navigate(`/client/${decodedToken.userId}`);
      } else {
        throw new Error(`Login succeeded but received an invalid role: ${user.roles[0]}`);
      }

    } catch (err) {
      console.error("Full login error object:", err);
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');

      let errorMessage = "An unknown error occurred. Please try again.";
      if (err.response) {
        switch (err.response.status) {
          case 401:
          case 403:
            errorMessage = "Invalid credentials or role mismatch.";
            break;
          default:
            errorMessage = "An unexpected server error occurred.";
        }
      } else if (err.request) {
        errorMessage = "Cannot connect to the server. Please check your network.";
      } else {
        errorMessage = err.message;
      }
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };
 
  const renderStatChange = (change, positiveIsGood = true) => {
    const value = Number.parseFloat(change);
    const isPositive = value >= 0;
    const trendIcon = isPositive ? <TrendingUp className="h-3 w-3 mr-1" /> : <TrendingDown className="h-3 w-3 mr-1" />;
    let textColor = (isPositive === positiveIsGood) ? "text-green-600" : "text-red-600";
    return (
      <span className={`text-xs ${textColor} flex items-center`}>
        {trendIcon}
        {isPositive ? "+" : ""}
        {value.toFixed(1)}% from yesterday
      </span>
    );
  };
 
  return (
    <div className="flex min-h-screen flex-col items-center bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-4xl space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900">BudgetPulse</h1>
          <p className="text-sm text-gray-500">Marketing Budget Management Platform</p>
        </div>
        <div className="w-full max-w-md mx-auto">
          <Card>
            <CardHeader className="text-center pb-4">
              <CardTitle className="text-xl font-semibold">Welcome back</CardTitle>
              <CardDescription className="text-sm">Enter your credentials to access your account</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@company.com"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                {/* The role dropdown is necessary based on your backend design */}
                <div className="space-y-1.5">
                </div>
                {error && (
                  <div className="text-sm font-medium text-red-600 p-3 bg-red-50 rounded-md">
                    {error}
                  </div>
                )}
                <Button
                  type="submit"
                  className="w-full bg-gray-800 text-white hover:bg-gray-700"
                  disabled={isLoading}
                >
                  {isLoading ? "Signing in..." : "Sign In"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
        {/* Dashboard Preview Elements */}
        <div className="space-y-6 pt-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center text-xs text-gray-500">
                  <DollarSign className="h-3.5 w-3.5 mr-1.5" /> Today's Spend
                </CardDescription>
                <CardTitle className="text-2xl font-bold">{formatNumber(stats.todaySpend, true)}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">{renderStatChange(stats.todaySpendChange, false)}</CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center text-xs text-gray-500">
                  <Eye className="h-3.5 w-3.5 mr-1.5" /> Impressions
                </CardDescription>
                <CardTitle className="text-2xl font-bold">{formatNumber(stats.impressions)}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">{renderStatChange(stats.impressionsChange)}</CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center text-xs text-gray-500">
                  <Users className="h-3.5 w-3.5 mr-1.5" /> Conversions
                </CardDescription>
                <CardTitle className="text-2xl font-bold">{formatNumber(stats.conversions)}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">{renderStatChange(stats.conversionsChange)}</CardContent>
            </Card>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="text-base font-semibold">Key Metrics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500">Budget Utilization</span>
                    <span className="font-semibold">{stats.budgetUtilization}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500">Campaign Performance</span>
                    <span className="font-semibold">{stats.campaignPerformance}%</span>
                  </div>
                </div>
                {/* Small horizontal bar chart */}
                <div className="h-24 w-full pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={[
                      { name: 'Utilization', value: stats.budgetUtilization },
                      { name: 'Efficiency', value: stats.campaignPerformance },
                    ]} layout="vertical" margin={{ left: 10, right: 10, top: 5, bottom: 5 }}>
                      <XAxis type="number" hide domain={[0, 100]} />
                      <YAxis type="category" dataKey="name" width={80} tickLine={false} axisLine={false} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 4, 4]} barSize={12} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base font-semibold">Spend Overview</CardTitle>
              </CardHeader>
              <CardContent className="h-[250px] p-2">
                <SpendOverviewChart />
              </CardContent>
            </Card>
          </div>
        </div>
        <p className="pt-8 text-center text-xs text-gray-500">
          © {new Date().getFullYear()} BudgetPulse. All rights reserved.
        </p>
      </div>
    </div>
  );
}