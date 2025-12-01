import React, { useState } from "react";
import { motion } from "framer-motion";
import { Wand2, Sparkles, Briefcase } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { base44 } from "@/api/base44Client";

export default function AIJobAssistant({ onAssist, isProcessing }) {
  const [jobType, setJobType] = useState("freelance");
  const [requirements, setRequirements] = useState("");
  const [category, setCategory] = useState("web_development");

  const handleGenerate = async () => {
    if (!requirements.trim()) {
      alert("Please describe the job requirements");
      return;
    }

    try {
      let jobPrompt = "";
      let responseSchema = {};
      
      if (jobType === "freelance") {
        jobPrompt = `Create a comprehensive FREELANCE job posting from these requirements:

${requirements}

Category: ${category}

Provide structured data that will populate each field of a freelance job form.`;

        responseSchema = {
          type: "object",
          properties: {
            title: { type: "string" },
            description: { type: "string" },
            budget: { type: "number" },
            payment_type: { type: "string" },
            estimated_hours: { type: "number" },
            deadline: { type: "string" },
            experience_level: { type: "string" },
            skills_required: { type: "array", items: { type: "string" } },
            location_type: { type: "string" },
            job_location: { type: "string" },
            ai_generated_questions: { type: "array", items: { type: "string" } }
          }
        };
      } else {
        // Full-time, part-time, contract, internship
        jobPrompt = `Create a comprehensive ${jobType.toUpperCase().replace('_', ' ')} job posting from these requirements:

${requirements}

Category: ${category}

Provide structured data that will populate each field of a full-time/employment job form.`;

        responseSchema = {
          type: "object",
          properties: {
            title: { type: "string" },
            description: { type: "string" },
            company_name: { type: "string" },
            salary_range: {
              type: "object",
              properties: {
                min: { type: "number" },
                max: { type: "number" },
                period: { type: "string" }
              }
            },
            employment_benefits: { type: "array", items: { type: "string" } },
            work_schedule: { type: "string" },
            experience_level: { type: "string" },
            skills_required: { type: "array", items: { type: "string" } },
            qualifications: { type: "array", items: { type: "string" } },
            responsibilities: { type: "array", items: { type: "string" } },
            location_type: { type: "string" },
            job_location: { type: "string" },
            ai_generated_questions: { type: "array", items: { type: "string" } }
          }
        };
      }

      const response = await base44.integrations.Core.InvokeLLM({
        prompt: jobPrompt,
        response_json_schema: responseSchema
      });

      const jobData = {
        job_type: jobType,
        title: response.title,
        description: response.description,
        category: category,
        experience_level: response.experience_level,
        skills_required: response.skills_required || [],
        location_type: response.location_type || "remote",
        job_location: response.job_location || "Remote",
        ai_generated_questions: response.ai_generated_questions || [],
        currency: "USD",
        currency_symbol: "$"
      };

      if (jobType === "freelance") {
        jobData.budget = response.budget || 1000;
        jobData.payment_type = response.payment_type || "fixed";
        jobData.estimated_hours = response.estimated_hours || 40;
        jobData.deadline = response.deadline || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      } else {
        jobData.company_name = response.company_name || "TechCorp";
        jobData.salary_range = response.salary_range || {
          min: 50000,
          max: 80000,
          currency: "USD",
          period: "yearly"
        };
        jobData.employment_benefits = response.employment_benefits || ["Health Insurance", "401(k)"];
        jobData.work_schedule = response.work_schedule || "Monday-Friday, 9AM-5PM";
        jobData.qualifications = response.qualifications || [];
        jobData.responsibilities = response.responsibilities || [];
        jobData.application_method = "internal";
      }

      onAssist(jobData);
    } catch (error) {
      console.error("Error generating job:", error);
      alert("Failed to generate job posting. Please try again.");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <Card className="border-0 shadow-2xl bg-white/90 backdrop-blur-sm">
        <CardContent className="p-8">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-gradient-to-br from-purple-100 to-indigo-100 rounded-3xl flex items-center justify-center mx-auto mb-4">
              <Wand2 className="w-10 h-10 text-purple-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">
              AI Job Posting Assistant
            </h2>
            <p className="text-slate-600">
              Describe your needs and let AI create structured job data
            </p>
          </div>

          <div className="space-y-6">
            {/* Job Type Selection */}
            <div>
              <Label className="text-base font-semibold mb-3 block">Job Type</Label>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {[
                  { value: "freelance", label: "Freelance", icon: "💼", color: "from-green-500 to-emerald-600" },
                  { value: "full_time", label: "Full-time", icon: "🏢", color: "from-blue-500 to-cyan-600" },
                  { value: "part_time", label: "Part-time", icon: "⏰", color: "from-amber-500 to-orange-600" },
                  { value: "contract", label: "Contract", icon: "📝", color: "from-purple-500 to-fuchsia-600" },
                  { value: "internship", label: "Internship", icon: "🎓", color: "from-rose-500 to-pink-600" }
                ].map((type) => (
                  <button
                    key={type.value}
                    onClick={() => setJobType(type.value)}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      jobType === type.value
                        ? `bg-gradient-to-br ${type.color} text-white border-transparent shadow-lg scale-105`
                        : "border-slate-200 hover:border-indigo-300 bg-white"
                    }`}
                  >
                    <div className="text-2xl mb-1">{type.icon}</div>
                    <div className={`text-sm font-semibold ${
                      jobType === type.value ? "text-white" : "text-slate-700"
                    }`}>
                      {type.label}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Category */}
            <div>
              <Label className="text-base font-semibold mb-2 block">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="h-12 text-base">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="web_development">Web Development</SelectItem>
                  <SelectItem value="mobile_development">Mobile Development</SelectItem>
                  <SelectItem value="design">Design</SelectItem>
                  <SelectItem value="writing">Writing</SelectItem>
                  <SelectItem value="marketing">Marketing</SelectItem>
                  <SelectItem value="video_editing">Video Editing</SelectItem>
                  <SelectItem value="data_entry">Data Entry</SelectItem>
                  <SelectItem value="consulting">Consulting</SelectItem>
                  <SelectItem value="engineering">Engineering</SelectItem>
                  <SelectItem value="sales">Sales</SelectItem>
                  <SelectItem value="customer_support">Customer Support</SelectItem>
                  <SelectItem value="hr">HR</SelectItem>
                  <SelectItem value="finance">Finance</SelectItem>
                  <SelectItem value="operations">Operations</SelectItem>
                  <SelectItem value="product">Product</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Requirements */}
            <div>
              <Label className="text-base font-semibold mb-2 block">
                {jobType === "freelance" ? "Project Requirements" : "Job Requirements"}
              </Label>
              <Textarea
                placeholder={
                  jobType === "freelance"
                    ? "Example: Need a React developer to build an e-commerce website with Stripe payment integration. Should have experience with responsive design and API integration..."
                    : "Example: Looking for a Senior Software Engineer to join our team. Must have 5+ years experience with Python, AWS, and microservices. Will lead technical architecture decisions..."
                }
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                className="min-h-[200px] text-base resize-none"
              />
              <p className="text-sm text-slate-500 mt-2">
                💡 Be specific about skills, experience level, and expectations
              </p>
            </div>

            <Button
              onClick={handleGenerate}
              disabled={isProcessing || !requirements.trim()}
              className="w-full h-14 text-lg font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50"
            >
              <Sparkles className="w-5 h-5 mr-2" />
              {isProcessing ? "Generating..." : "Generate Job Data"}
            </Button>
          </div>

          <div className="mt-6 p-4 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl border border-purple-100">
            <p className="text-sm text-slate-700">
              <strong className="text-purple-700">✨ AI-Powered:</strong> Creates structured data that populates each form field automatically, including screening questions and realistic compensation
            </p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}