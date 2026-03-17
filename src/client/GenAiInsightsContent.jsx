"use client"

import { useState } from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

import { Button } from "@/components/ui/button"

import { Textarea } from "@/components/ui/textarea"

import { Sparkles, Send, Loader2 } from "lucide-react"

import { getGenAIRecommendations } from "@/lib/api" // This function is now simpler
 
export function GenAiInsightsContent({ selectedCampaign }) {

  const [prompt, setPrompt] = useState("")

  const [response, setResponse] = useState("")

  const [isLoading, setIsLoading] = useState(false)

  const handleGenerateInsights = async () => {

    // Basic validation to ensure a prompt is entered and a campaign is selected for context

    if (!prompt.trim() || !selectedCampaign) {

      if (!selectedCampaign) {

        setResponse("Please select a campaign first to provide context for your question.")

      } else {

        setResponse("Please enter a question or prompt.")

      }

      return

    }

    setIsLoading(true)

    setResponse("")

    try {

      // ✅ The API call is now much simpler.

      // It only needs to send the user's prompt. The backend will fetch all necessary data.

      const aiResponse = await getGenAIRecommendations(prompt);

      // The backend returns a string directly in the 'data' field of the Axios response.

      setResponse(aiResponse.data || "No insights could be generated for this query.");

    } catch (error) {

      console.error("Error generating insights:", error)

      const errorMessage = error.response?.data?.message || "Sorry, I couldn't generate insights at this time. Please try again later.";

      setResponse(errorMessage);

    } finally {

      setIsLoading(false)

    }

  }

  return (
<div className="space-y-6">
<div>
<h1 className="text-2xl md:text-3xl font-semibold text-gray-800 dark:text-gray-100">Gen AI Insights</h1>
<p className="text-sm text-gray-600 dark:text-gray-300 mt-1">

          Ask a question about your campaigns to get AI-powered insights and recommendations.
</p>

        {/* The selectedCampaign is now just for user context, not sent to the API */}

        {selectedCampaign && (
<p className="text-sm text-gray-500 dark:text-gray-400 mt-1">

            Current campaign context: <span className="font-medium">{selectedCampaign.name || selectedCampaign.campaignName}</span>
</p>

        )}
</div>
<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
<Card>
<CardHeader>
<CardTitle className="flex items-center gap-2">
<Sparkles className="h-5 w-5 text-purple-500" />

              Your Question
</CardTitle>
</CardHeader>
<CardContent className="space-y-4">
<Textarea

              placeholder="e.g., Which of my campaigns has the worst CPC? or Suggest new ad copy for my lowest performing campaign."

              value={prompt}

              onChange={(e) => setPrompt(e.target.value)}

              className="min-h-[120px] resize-none"

            />
<Button 

              onClick={handleGenerateInsights} 

              disabled={!prompt.trim() || isLoading || !selectedCampaign} 

              className="w-full"
>

              {isLoading ? (
<>
<Loader2 className="mr-2 h-4 w-4 animate-spin" />

                  Generating...
</>

              ) : (
<>
<Send className="mr-2 h-4 w-4" />

                  Ask AI
</>

              )}
</Button>
</CardContent>
</Card>
<Card>
<CardHeader>
<CardTitle>AI Response</CardTitle>
</CardHeader>
<CardContent>

            {isLoading ? (
<div className="flex flex-col items-center justify-center h-[200px] text-center text-gray-500 dark:text-gray-400">
<Loader2 className="h-10 w-10 animate-spin text-purple-500" />
<p className="mt-4 font-medium">Thinking...</p>
<p className="text-xs mt-1">Analyzing all your campaign data.</p>
</div>

            ) : response ? (
<div className="prose prose-sm max-w-none dark:prose-invert">
<div className="whitespace-pre-wrap text-sm leading-relaxed">{response}</div>
</div>

            ) : (
<div className="flex flex-col items-center justify-center h-[200px] text-center text-gray-500 dark:text-gray-400">
<Sparkles className="h-12 w-12 mb-4 opacity-50" />
<p>AI-generated insights will appear here.</p>
<p className="text-xs mt-1">Use the sample prompts or ask your own question.</p>
</div>

            )}
</CardContent>
</Card>
</div>
<Card>
<CardHeader>
<CardTitle>Sample Prompts</CardTitle>
</CardHeader>
<CardContent>
<div className="grid grid-cols-1 md:grid-cols-2 gap-3">

            {[

              "Analyze my overall campaign performance and suggest the single biggest improvement.",

              "Which audience segments should I target for better ROI?",

              "How can I optimize my budget allocation across all active channels?",

              "Write new ad copy for my lowest performing campaign.",

              "What are the three best-performing campaigns and why?",

              "Which campaign has the worst Cost Per Acquisition (CPA) and how can I fix it?",

            ].map((samplePrompt, index) => (
<Button

                key={index}

                variant="outline"

                size="sm"

                onClick={() => setPrompt(samplePrompt)}

                className="text-left justify-start h-auto py-2 px-3 whitespace-normal"
>

                {samplePrompt}
</Button>

            ))}
</div>
</CardContent>
</Card>
</div>

  )

}
 