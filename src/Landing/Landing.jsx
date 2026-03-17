import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { BarChart3, Clock, Layers, LineChart, Lock, Zap, Check, Users, Target, Shield } from "lucide-react"
import { Link } from "react-router-dom"
import { ChartContainer } from "@/components/ui/chart"
import { LineChart as RechartsLineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend } from "recharts"

export default function Home() {
  const scrollToSection = (sectionId) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      {/* Navigation */}
      <header className="border-b bg-white">
        <div className="w-full max-w-7xl px-4 md:px-6 mx-auto flex h-16 items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center">
              <span className="text-lg font-bold">BudgetPulse</span>
            </Link>
            <nav className="hidden md:flex gap-6">
              <button 
                onClick={() => scrollToSection('features')} 
                className="text-sm font-medium text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Features
              </button>
              <button 
                onClick={() => scrollToSection('pricing')} 
                className="text-sm font-medium text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Pricing
              </button>
              <button 
                onClick={() => scrollToSection('about')} 
                className="text-sm font-medium text-muted-foreground hover:text-foreground cursor-pointer"
              >
                About
              </button>
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/login">
              <Button size="sm" className="rounded-md bg-zinc-900 text-white">
                Log in
              </Button>
            </Link>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-sm font-medium hover:underline cursor-pointer">Sign up</span>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Kindly contact admin at admin@material.io</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-12 md:py-16 lg:py-20">
        <div className="w-full max-w-7xl px-4 md:px-6 mx-auto">
          <div className="grid gap-6 lg:grid-cols-2 lg:gap-12 items-center">
            <div className="space-y-4">
              <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
                Transform Your Marketing Analytics
              </h1>
              <p className="text-muted-foreground md:text-lg">
                Unified platform for managing multi-channel marketing campaigns with AI-powered insights and automated
                reporting.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <Link to="/login">
                  <Button className="bg-zinc-900 text-white px-4 py-2 rounded-md flex items-center hover:bg-zinc-800">
                    Get Started
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="ml-2 h-4 w-4"
                    >
                      <path d="M5 12h14" />
                      <path d="m12 5 7 7-7 7" />
                    </svg>
                  </Button>
                </Link>
                <Button variant="outline">Book a Demo</Button>
              </div>
            </div>
            <div className="mx-auto lg:ml-auto">
            <img
                src="./dashboard_img.png"
                alt="Marketing Analytics Dashboard"
                width={600}
                height={400}
                className="rounded-lg border shadow-lg"
                />
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="bg-zinc-50 py-16 md:py-24">
        <div className="w-full max-w-7xl px-4 md:px-6 mx-auto">
          <div className="flex flex-col items-center justify-center space-y-4 text-center">
            <h2 className="text-3xl font-bold tracking-tighter md:text-4xl">Powerful Features for Marketing Teams</h2>
            <p className="max-w-[700px] text-muted-foreground md:text-lg">
              Everything you need to manage and optimize your marketing campaigns across multiple platforms.
            </p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: <BarChart3 className="h-5 w-5" />,
                title: "Multi-Channel Analytics",
                text: "Track performance across Google, Meta, and Amazon ads in real-time",
              },
              {
                icon: <Clock className="h-5 w-5" />,
                title: "Automated Reporting",
                text: "Generate comprehensive reports with just a few clicks",
              },
              {
                icon: <LineChart className="h-5 w-5" />,
                title: "AI-Powered Insights",
                text: "Get actionable recommendations to optimize your campaigns",
              },
              {
                icon: <Layers className="h-5 w-5" />,
                title: "Multi-Tenant Platform",
                text: "Manage multiple clients with secure data isolation",
              },
              {
                icon: <Zap className="h-5 w-5" />,
                title: "Real-Time Data",
                text: "Access up-to-the-minute performance metrics",
              },
              {
                icon: <Lock className="h-5 w-5" />,
                title: "Enterprise Security",
                text: "Bank-grade security with role-based access control",
              },
            ].map(({ icon, title, text }, i) => (
              <div key={i} className="bg-white p-6 rounded-lg shadow-sm">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100">{icon}</div>
                <h3 className="text-lg font-medium">{title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-16 md:py-24">
        <div className="w-full max-w-7xl px-4 md:px-6 mx-auto">
          <div className="flex flex-col items-center justify-center space-y-4 text-center">
            <h2 className="text-3xl font-bold tracking-tighter md:text-4xl">Simple, Transparent Pricing</h2>
            <p className="max-w-[700px] text-muted-foreground md:text-lg">
              Choose the perfect plan for your marketing team's needs
            </p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                name: "Starter",
                price: "$49",
                period: "/month",
                description: "Perfect for small marketing teams",
                features: [
                  "Up to 3 clients",
                  "Basic analytics dashboard",
                  "Email reports",
                  "Standard support"
                ],
                popular: false
              },
              {
                name: "Professional",
                price: "$149",
                period: "/month",
                description: "For growing marketing agencies",
                features: [
                  "Up to 15 clients",
                  "Advanced analytics & AI insights",
                  "Custom reports & automation",
                  "Priority support",
                  "API access"
                ],
                popular: true
              },
              {
                name: "Enterprise",
                price: "Custom",
                period: "",
                description: "For large organizations",
                features: [
                  "Unlimited clients",
                  "White-label solution",
                  "Dedicated account manager",
                  "Custom integrations",
                  "SLA guarantee"
                ],
                popular: false
              }
            ].map((plan, i) => (
              <div key={i} className={`bg-white p-6 rounded-lg border ${plan.popular ? 'ring-2 ring-zinc-900 relative' : 'shadow-sm'}`}>
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <span className="bg-zinc-900 text-white px-3 py-1 text-xs font-medium rounded-full">Most Popular</span>
                  </div>
                )}
                <div className="text-center">
                  <h3 className="text-lg font-medium">{plan.name}</h3>
                  <div className="mt-4 flex items-baseline justify-center">
                    <span className="text-3xl font-bold">{plan.price}</span>
                    <span className="text-muted-foreground ml-1">{plan.period}</span>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{plan.description}</p>
                </div>
                <ul className="mt-6 space-y-3">
                  {plan.features.map((feature, j) => (
                    <li key={j} className="flex items-center text-sm">
                      <Check className="h-4 w-4 text-green-600 mr-3 flex-shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Button className={`w-full mt-6 ${plan.popular ? 'bg-zinc-900 text-white' : 'bg-white border border-zinc-200 text-zinc-900 hover:bg-zinc-50'}`}
                  as={plan.name !== "Enterprise" ? Link : undefined}
                  to={plan.name !== "Enterprise" ? "/login" : undefined}
                >
                  {plan.name === "Enterprise" ? "Contact Sales" : "Get Started"}
                </Button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="bg-zinc-50 py-16 md:py-24">
        <div className="w-full max-w-7xl px-4 md:px-6 mx-auto">
          <div className="grid gap-12 lg:grid-cols-2 items-center">
            <div className="space-y-6">
              <h2 className="text-3xl font-bold tracking-tighter md:text-4xl">About BudgetPulse</h2>
              <p className="text-muted-foreground text-lg">
                BudgetPulse is a comprehensive multi-client digital marketing spend analyzer designed to revolutionize how marketing teams manage and optimize their campaigns across multiple platforms.
              </p>
              <p className="text-muted-foreground">
                Our platform provides a unified solution for analyzing daily marketing spend across Google Ads, Meta Ads, and Amazon Ads, with advanced AI-powered insights and automated reporting capabilities. Built with enterprise-grade security and multi-tenant architecture, BudgetPulse ensures strict data isolation while delivering powerful analytics.
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex items-start space-x-3">
                  <Users className="h-5 w-5 text-zinc-600 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="font-medium">Multi-Tenant Access</h4>
                    <p className="text-sm text-muted-foreground">Support for Marketing Managers and Client Budget Approvers with role-based permissions</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <Target className="h-5 w-5 text-zinc-600 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="font-medium">Campaign Optimization</h4>
                    <p className="text-sm text-muted-foreground">AI-driven recommendations for budget allocation and performance improvements</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <BarChart3 className="h-5 w-5 text-zinc-600 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="font-medium">Advanced Analytics</h4>
                    <p className="text-sm text-muted-foreground">Deep dive into campaign performance with segment-wise and geographic breakdowns</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <Shield className="h-5 w-5 text-zinc-600 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="font-medium">Enterprise Security</h4>
                    <p className="text-sm text-muted-foreground">Secure data storage with encryption and comprehensive audit trails</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <h3 className="text-lg font-medium mb-4">Key Capabilities</h3>
                <ul className="space-y-3 text-sm">
                  <li className="flex items-center">
                    <Check className="h-4 w-4 text-green-600 mr-3 flex-shrink-0" />
                    Daily data ingestion from Meta, Google, and Amazon APIs
                  </li>
                  <li className="flex items-center">
                    <Check className="h-4 w-4 text-green-600 mr-3 flex-shrink-0" />
                    Real-time budget tracking with threshold alerts
                  </li>
                  <li className="flex items-center">
                    <Check className="h-4 w-4 text-green-600 mr-3 flex-shrink-0" />
                    GenAI-powered daily summary reports
                  </li>
                  <li className="flex items-center">
                    <Check className="h-4 w-4 text-green-600 mr-3 flex-shrink-0" />
                    Downloadable reports in PDF and Excel formats
                  </li>
                  <li className="flex items-center">
                    <Check className="h-4 w-4 text-green-600 mr-3 flex-shrink-0" />
                    Budget approval workflow with notifications
                  </li>
                </ul>
                <div className="flex justify-center mt-6">
                  <ChartContainer config={{}} style={{ width: 300, height: 180 }}>
                    <RechartsLineChart width={300} height={180} data={[
                      { name: 'Mon', value: Math.floor(Math.random()*1000) },
                      { name: 'Tue', value: Math.floor(Math.random()*1000) },
                      { name: 'Wed', value: Math.floor(Math.random()*1000) },
                      { name: 'Thu', value: Math.floor(Math.random()*1000) },
                      { name: 'Fri', value: Math.floor(Math.random()*1000) },
                      { name: 'Sat', value: Math.floor(Math.random()*1000) },
                      { name: 'Sun', value: Math.floor(Math.random()*1000) },
                    ]}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <RechartsTooltip />
                      <Legend />
                      <Line type="monotone" dataKey="value" stroke="#8884d8" activeDot={{ r: 8 }} />
                    </RechartsLineChart>
                  </ChartContainer>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-16 md:py-24">
        <div className="w-full max-w-7xl px-4 md:px-6 mx-auto">
          <div className="flex flex-col items-center justify-center space-y-4 text-center">
            <h2 className="text-3xl font-bold tracking-tighter md:text-4xl">Trusted by Leading Brands</h2>
            <p className="max-w-[700px] text-muted-foreground md:text-lg">
              Join thousands of marketing teams who trust BudgetPulse
            </p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                quote:
                  "BudgetPulse has transformed how we manage our marketing campaigns. The AI insights are game-changing.",
                name: "Sarah Johnson",
                title: "Marketing Director, TechCorp",
              },
              {
                quote:
                  "The automated reporting saves us hours every week. It's become an essential part of our toolkit.",
                name: "Michael Chen",
                title: "Digital Marketing Manager, Growth Labs",
              },
              {
                quote:
                  "Managing multiple client accounts has never been easier. The platform is intuitive and powerful.",
                name: "Emily Rodriguez",
                title: "Agency Owner, Digital Edge",
              },
            ].map(({ quote, name, title }, i) => (
              <div key={i} className="bg-white p-6 rounded-lg border">
                <blockquote className="space-y-2">
                  <p className="text-muted-foreground">"{quote}"</p>
                  <footer className="pt-4">
                    <div className="font-medium">{name}</div>
                    <div className="text-sm text-muted-foreground">{title}</div>
                  </footer>
                </blockquote>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-zinc-900 text-white py-16 md:py-24">
        <div className="w-full max-w-7xl px-4 md:px-6 mx-auto">
          <div className="flex flex-col items-center justify-center space-y-4 text-center">
            <h2 className="text-3xl font-bold tracking-tighter md:text-4xl">
              Ready to Transform Your Marketing Analytics?
            </h2>
            <p className="max-w-[700px] text-zinc-300 md:text-lg">
              Join thousands of marketing teams who use BudgetPulse to optimize their campaigns
            </p>
            <Link to="/login" className="mt-6 bg-white text-zinc-900 hover:bg-zinc-100 px-6 py-3 rounded-md flex items-center">
              Get Started Now
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="ml-2 h-4 w-4"
              >
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-white">
        <div className="w-full max-w-7xl px-4 py-12 md:px-6 mx-auto">
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="text-lg font-bold">BudgetPulse</div>
              <p className="mt-2 text-sm text-muted-foreground">
                Transform your marketing analytics with AI-powered insights and automated reporting.
              </p>
            </div>
            {[
              {
                title: "Product",
                links: ["Features", "Pricing", "Security"],
              },
              {
                title: "Company",
                links: ["About", "Blog", "Careers"],
              },
              {
                title: "Support",
                links: ["Help Center", "Documentation", "Contact"],
              },
            ].map((section, i) => (
              <div key={i}>
                <h3 className="text-sm font-medium">{section.title}</h3>
                <ul className="mt-2 space-y-2 text-sm">
                  {section.links.map((link, j) => (
                    <li key={j}>
                      <Link href="#" className="text-muted-foreground hover:text-foreground">
                        {link}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t pt-8 md:flex-row">
            <p className="text-xs text-muted-foreground">© 2025 BudgetPulse. All rights reserved.</p>
            <div className="flex gap-4">
              <Link href="#" className="text-xs text-muted-foreground hover:text-foreground">
                Privacy Policy
              </Link>
              <Link href="#" className="text-xs text-muted-foreground hover:text-foreground">
                Terms of Service
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}