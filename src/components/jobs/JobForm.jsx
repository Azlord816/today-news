
import React, { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Save, X, Plus, Briefcase, Building2, MessageSquare } from "lucide-react";
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const CATEGORIES = ["web_development", "mobile_development", "design", "writing", "marketing", "video_editing", "data_entry", "consulting", "engineering", "sales", "customer_support", "hr", "finance", "operations", "product", "other"];
const EXPERIENCE_LEVELS = ["beginner", "intermediate", "expert"];
const JOB_TYPES = ["freelance", "full_time", "part_time", "contract", "internship"];
const LOCATION_TYPES = ["on_site", "remote", "hybrid"];
const COMPANY_SIZES = ["1-10", "11-50", "51-200", "201-500", "500+"];

const CURRENCIES = [
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "VND", symbol: "₫", name: "Vietnamese Dong" },
  { code: "EUR", symbol: "€", name: "Euro" }
];

const quillModules = {
  toolbar: [
    [{ 'header': [1, 2, 3, false] }],
    ['bold', 'italic', 'underline'],
    [{ 'list': 'ordered'}, { 'list': 'bullet' }],
    ['link'],
    ['clean']
  ]
};

export default function JobForm({ initialData, onSubmit, isSubmitting }) {
  const [jobData, setJobData] = useState(initialData || {
    job_type: "freelance",
    title: "",
    description: "",
    category: "web_development",
    budget: 0,
    currency: "USD",
    payment_type: "fixed",
    estimated_hours: 0,
    deadline: "",
    experience_level: "intermediate",
    skills_required: [],
    benefits: [],
    location_type: "remote",
    job_location: "",
    company_name: "",
    company_logo: "",
    company_website: "",
    company_size: "1-10",
    company_industry: "",
    salary_range: { min: 0, max: 0, currency: "USD", period: "yearly" },
    employment_benefits: [],
    work_schedule: "",
    qualifications: [],
    responsibilities: [],
    application_method: "internal",
    external_apply_url: "",
    application_email: "",
    application_deadline: "",
    is_featured: false,
    is_urgent: false,
    status: "open", // Changed from "draft" to "open" so jobs are immediately available
    ai_generated_questions: []
  });
  
  const [newSkill, setNewSkill] = useState("");
  const [newQualification, setNewQualification] = useState("");
  const [newResponsibility, setNewResponsibility] = useState("");
  const [newBenefit, setNewBenefit] = useState("");
  const [newQuestion, setNewQuestion] = useState("");

  const handleChange = (field, value) => {
    setJobData({ ...jobData, [field]: value });
  };

  const handleAddArray = (field, value, setter) => {
    if (value.trim()) {
      setJobData({
        ...jobData,
        [field]: [...(jobData[field] || []), value.trim()]
      });
      setter("");
    }
  };

  const handleRemoveArray = (field, index) => {
    setJobData({
      ...jobData,
      [field]: jobData[field].filter((_, i) => i !== index)
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(jobData);
  };

  const isFreelance = jobData.job_type === "freelance";
  const isFullTime = ["full_time", "part_time", "contract", "internship"].includes(jobData.job_type);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Job Type Selector */}
      <Card className="border-2 border-indigo-200 bg-gradient-to-br from-indigo-50 to-blue-50">
        <CardContent className="p-6">
          <Label className="text-lg font-bold text-slate-900 mb-4 block">Job Type</Label>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {JOB_TYPES.map(type => (
              <button
                key={type}
                type="button"
                onClick={() => handleChange('job_type', type)}
                className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${
                  jobData.job_type === type
                    ? 'border-indigo-600 bg-indigo-100 shadow-lg'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                {type === 'freelance' ? <Briefcase className="w-6 h-6" /> : <Building2 className="w-6 h-6" />}
                <span className="text-sm font-semibold capitalize">{type.replace('_', ' ')}</span>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Basic Info */}
      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Job Title *</Label>
              <Input
                value={jobData.title}
                onChange={(e) => handleChange('title', e.target.value)}
                placeholder={isFreelance ? "e.g., Build a Mobile App" : "e.g., Senior Software Engineer"}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={jobData.category} onValueChange={(value) => handleChange('category', value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(cat => (
                    <SelectItem key={cat} value={cat}>
                      {cat.replace('_', ' ').charAt(0).toUpperCase() + cat.replace('_', ' ').slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Description *</Label>
            <ReactQuill
              theme="snow"
              value={jobData.description}
              onChange={(value) => handleChange("description", value)}
              modules={quillModules}
              placeholder={isFreelance ? "Describe the project requirements..." : "Describe the role, responsibilities, and what you're looking for..."}
            />
          </div>

          {/* Company Info (Full-time only) */}
          {isFullTime && (
            <Tabs defaultValue="company" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="company">Company Info</TabsTrigger>
                <TabsTrigger value="role">Role Details</TabsTrigger>
              </TabsList>

              <TabsContent value="company" className="space-y-4 mt-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Company Name *</Label>
                    <Input
                      value={jobData.company_name}
                      onChange={(e) => handleChange('company_name', e.target.value)}
                      placeholder="Acme Corporation"
                      required={isFullTime}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Company Website</Label>
                    <Input
                      value={jobData.company_website}
                      onChange={(e) => handleChange('company_website', e.target.value)}
                      placeholder="https://company.com"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Company Size</Label>
                    <Select value={jobData.company_size} onValueChange={(value) => handleChange('company_size', value)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {COMPANY_SIZES.map(size => (
                          <SelectItem key={size} value={size}>{size} employees</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Industry</Label>
                    <Input
                      value={jobData.company_industry}
                      onChange={(e) => handleChange('company_industry', e.target.value)}
                      placeholder="Technology, Finance, etc."
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="role" className="space-y-4 mt-4">
                {/* Qualifications */}
                <div className="space-y-2">
                  <Label>Qualifications</Label>
                  <div className="flex gap-2">
                    <Input
                      value={newQualification}
                      onChange={(e) => setNewQualification(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddArray('qualifications', newQualification, setNewQualification))}
                      placeholder="Add a qualification..."
                    />
                    <Button type="button" onClick={() => handleAddArray('qualifications', newQualification, setNewQualification)} size="sm">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                  {jobData.qualifications?.length > 0 && (
                    <div className="space-y-1">
                      {jobData.qualifications.map((q, idx) => (
                        <div key={idx} className="flex items-center gap-2 p-2 bg-blue-50 rounded">
                          <span className="flex-1 text-sm">{q}</span>
                          <button type="button" onClick={() => handleRemoveArray('qualifications', idx)} className="text-red-600">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Responsibilities */}
                <div className="space-y-2">
                  <Label>Responsibilities</Label>
                  <div className="flex gap-2">
                    <Input
                      value={newResponsibility}
                      onChange={(e) => setNewResponsibility(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddArray('responsibilities', newResponsibility, setNewResponsibility))}
                      placeholder="Add a responsibility..."
                    />
                    <Button type="button" onClick={() => handleAddArray('responsibilities', newResponsibility, setNewResponsibility)} size="sm">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                  {jobData.responsibilities?.length > 0 && (
                    <div className="space-y-1">
                      {jobData.responsibilities.map((r, idx) => (
                        <div key={idx} className="flex items-center gap-2 p-2 bg-purple-50 rounded">
                          <span className="flex-1 text-sm">{r}</span>
                          <button type="button" onClick={() => handleRemoveArray('responsibilities', idx)} className="text-red-600">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          )}

          {/* Compensation */}
          <div className="border-t pt-4">
            <h3 className="font-bold mb-4">Compensation</h3>
            {isFreelance ? (
              <div className="grid md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Budget *</Label>
                  <Input
                    type="number"
                    value={jobData.budget}
                    onChange={(e) => handleChange('budget', parseFloat(e.target.value) || 0)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Currency</Label>
                  <Select value={jobData.currency} onValueChange={(value) => handleChange('currency', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRENCIES.map(curr => (
                        <SelectItem key={curr.code} value={curr.code}>{curr.symbol} {curr.code}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Payment Type</Label>
                  <Select value={jobData.payment_type} onValueChange={(value) => handleChange('payment_type', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fixed">Fixed Price</SelectItem>
                      <SelectItem value="hourly">Hourly Rate</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            ) : (
              <div className="grid md:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label>Min Salary</Label>
                  <Input
                    type="number"
                    value={jobData.salary_range?.min || 0}
                    onChange={(e) => handleChange('salary_range', {...jobData.salary_range, min: parseFloat(e.target.value) || 0})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Max Salary</Label>
                  <Input
                    type="number"
                    value={jobData.salary_range?.max || 0}
                    onChange={(e) => handleChange('salary_range', {...jobData.salary_range, max: parseFloat(e.target.value) || 0})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Currency</Label>
                  <Select 
                    value={jobData.salary_range?.currency || "USD"} 
                    onValueChange={(value) => handleChange('salary_range', {...jobData.salary_range, currency: value})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRENCIES.map(curr => (
                        <SelectItem key={curr.code} value={curr.code}>{curr.code}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Period</Label>
                  <Select 
                    value={jobData.salary_range?.period || "yearly"} 
                    onValueChange={(value) => handleChange('salary_range', {...jobData.salary_range, period: value})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hourly">Per Hour</SelectItem>
                      <SelectItem value="monthly">Per Month</SelectItem>
                      <SelectItem value="yearly">Per Year</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div >
            )}
          </div>

          {/* Location */}
          <div className="border-t pt-4">
            <h3 className="font-bold mb-4">Location</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Location Type</Label>
                <Select value={jobData.location_type} onValueChange={(value) => handleChange('location_type', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LOCATION_TYPES.map(type => (
                      <SelectItem key={type} value={type}>{type.replace('_', ' ').charAt(0).toUpperCase() + type.replace('_', ' ').slice(1)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Location {jobData.location_type !== 'remote' && '*'}</Label>
                <Input
                  value={jobData.job_location}
                  onChange={(e) => handleChange('job_location', e.target.value)}
                  placeholder="San Francisco, CA or Worldwide"
                  required={jobData.location_type !== 'remote'}
                />
              </div>
            </div>
          </div>

          {/* Skills */}
          <div className="border-t pt-4">
            <Label>Required Skills</Label>
            <div className="flex gap-2 mt-2">
              <Input
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddArray('skills_required', newSkill, setNewSkill))}
                placeholder="Add a skill..."
              />
              <Button type="button" onClick={() => handleAddArray('skills_required', newSkill, setNewSkill)} size="sm">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            {jobData.skills_required?.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {jobData.skills_required.map((skill, idx) => (
                  <Badge key={idx} className="px-3 py-1">
                    {skill}
                    <button type="button" onClick={() => handleRemoveArray('skills_required', idx)} className="ml-2">
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Benefits */}
          <div className="border-t pt-4">
            <Label>Benefits & Perks</Label>
            <div className="flex gap-2 mt-2">
              <Input
                value={newBenefit}
                onChange={(e) => setNewBenefit(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddArray(isFullTime ? 'employment_benefits' : 'benefits', newBenefit, setNewBenefit))}
                placeholder={isFullTime ? "e.g., Health Insurance, 401k" : "Add a benefit..."}
              />
              <Button type="button" onClick={() => handleAddArray(isFullTime ? 'employment_benefits' : 'benefits', newBenefit, setNewBenefit)} size="sm">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            {(isFullTime ? jobData.employment_benefits : jobData.benefits)?.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {(isFullTime ? jobData.employment_benefits : jobData.benefits).map((benefit, idx) => (
                  <Badge key={idx} variant="outline" className="px-3 py-1">
                    {benefit}
                    <button type="button" onClick={() => handleRemoveArray(isFullTime ? 'employment_benefits' : 'benefits', idx)} className="ml-2">
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="grid md:grid-cols-2 gap-4 border-t pt-4">
            <div className="space-y-2">
              <Label>Experience Level</Label>
              <Select value={jobData.experience_level} onValueChange={(value) => handleChange('experience_level', value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EXPERIENCE_LEVELS.map(level => (
                    <SelectItem key={level} value={level}>{level.charAt(0).toUpperCase() + level.slice(1)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {isFreelance && (
              <div className="space-y-2">
                <Label>Deadline</Label>
                <Input
                  type="date"
                  value={jobData.deadline ? jobData.deadline.split('T')[0] : ''}
                  onChange={(e) => handleChange('deadline', e.target.value ? new Date(e.target.value).toISOString() : '')}
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Screening Questions Section - NEW */}
      <Card className="border-2 border-amber-200 bg-amber-50/30">
        <CardContent className="p-6">
          <div className="mb-4">
            <h3 className="font-bold text-lg text-slate-900 mb-2 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-amber-600" />
              Screening Questions
            </h3>
            <p className="text-sm text-slate-600">
              Add questions to help you screen candidates before interview
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex gap-2">
              <Input
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddArray('ai_generated_questions', newQuestion, setNewQuestion))}
                placeholder="e.g., What experience do you have with React?"
              />
              <Button 
                type="button" 
                onClick={() => handleAddArray('ai_generated_questions', newQuestion, setNewQuestion)} 
                size="sm"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>

            {jobData.ai_generated_questions && jobData.ai_generated_questions.length > 0 && (
              <div className="space-y-2">
                {jobData.ai_generated_questions.map((question, idx) => (
                  <div key={idx} className="flex items-start gap-2 p-3 bg-white rounded-lg border border-amber-200">
                    <span className="font-semibold text-amber-600 text-sm mt-0.5">Q{idx + 1}:</span>
                    <span className="flex-1 text-sm text-slate-700">{question}</span>
                    <button 
                      type="button" 
                      onClick={() => handleRemoveArray('ai_generated_questions', idx)} 
                      className="text-red-600 hover:text-red-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {(!jobData.ai_generated_questions || jobData.ai_generated_questions.length === 0) && (
              <div className="text-center py-8 text-slate-500">
                <MessageSquare className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No screening questions added yet</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Submit Button */}
      <Button
        type="submit"
        disabled={isSubmitting}
        className="w-full h-14 text-lg font-semibold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 rounded-xl shadow-lg"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
            Saving...
          </>
        ) : (
          <>
            <Save className="w-5 h-5 mr-2" />
            Save Job
          </>
        )}
      </Button>
    </form>
  );
}
