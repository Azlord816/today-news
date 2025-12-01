import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import {
  Share2, Twitter, Facebook, Linkedin, MessageCircle, Instagram,
  Plus, Edit, Trash2, Copy, Check, Loader2, Sparkles, Calendar,
  Package, GraduationCap, Briefcase, Newspaper, ExternalLink, Eye,
  Filter, Search, Clock, CheckCircle, AlertCircle, Settings, Link, Save
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";

const platformConfig = {
  twitter: {
    name: "Twitter/X",
    icon: Twitter,
    color: "bg-black text-white",
    maxLength: 280,
    tips: "Keep it concise. Use hashtags strategically. Include a call-to-action."
  },
  facebook: {
    name: "Facebook",
    icon: Facebook,
    color: "bg-blue-600 text-white",
    maxLength: 63206,
    tips: "Use engaging first line. Add emojis. Ask questions to boost engagement."
  },
  linkedin: {
    name: "LinkedIn",
    icon: Linkedin,
    color: "bg-blue-700 text-white",
    maxLength: 3000,
    tips: "Professional tone. Add value. Use line breaks for readability."
  },
  whatsapp: {
    name: "WhatsApp",
    icon: MessageCircle,
    color: "bg-green-500 text-white",
    maxLength: 65536,
    tips: "Keep it personal. Use emojis. Include clear link."
  },
  instagram: {
    name: "Instagram",
    icon: Instagram,
    color: "bg-gradient-to-r from-purple-500 to-pink-500 text-white",
    maxLength: 2200,
    tips: "Use up to 30 hashtags. Engaging caption. Call-to-action in bio link."
  }
};

const sourceTypeConfig = {
  product: { icon: Package, color: "text-pink-600", label: "Product" },
  course: { icon: GraduationCap, color: "text-blue-600", label: "Course" },
  job: { icon: Briefcase, color: "text-green-600", label: "Job" },
  article: { icon: Newspaper, color: "text-indigo-600", label: "Article" }
};

export default function ContentSharing() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [sharedContents, setSharedContents] = useState([]);
  const [products, setProducts] = useState([]);
  const [courses, setCourses] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [articles, setArticles] = useState([]);
  
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedContent, setSelectedContent] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const [filterPlatform, setFilterPlatform] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [platformLinks, setPlatformLinks] = useState({
    facebook_page_url: "",
    facebook_group_url: "",
    linkedin_page_url: "",
    linkedin_profile_url: "",
    whatsapp_business_url: "",
    whatsapp_group_url: "",
    instagram_profile_url: "",
    twitter_profile_url: ""
  });

  const [formData, setFormData] = useState({
    source_type: "",
    source_id: "",
    platform: "",
    formatted_content: "",
    hashtags: [],
    image_url: "",
    scheduled_at: "",
    notes: ""
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      if (user.role !== 'admin') {
        toast({ title: "Access Denied", description: "Admin only.", variant: "destructive" });
        navigate(createPageUrl("Dashboard"));
        return;
      }

      const [contents, prods, crses, jbs, arts] = await Promise.all([
        base44.entities.SharedContent.list(),
        base44.entities.Product.list(),
        base44.entities.Course.list(),
        base44.entities.Job.list(),
        base44.entities.Article.list()
      ]);

      setSharedContents(contents);
      setProducts(prods.filter(p => p.admin_approved));
      setCourses(crses.filter(c => c.admin_approved));
      setJobs(jbs.filter(j => j.admin_approved));
      setArticles(arts.filter(a => a.admin_approved));
      
      // Load saved platform links from user settings
      if (user.social_sharing_links) {
        setPlatformLinks(user.social_sharing_links);
      }
    } catch (error) {
      console.error("Error loading data:", error);
      toast({ title: "Error", description: "Failed to load data.", variant: "destructive" });
    }
    setIsLoading(false);
  };

  const getSourceItems = () => {
    switch (formData.source_type) {
      case "product": return products.map(p => ({ id: p.id, title: p.name, image: p.images?.[0] }));
      case "course": return courses.map(c => ({ id: c.id, title: c.title, image: c.thumbnail_url }));
      case "job": return jobs.map(j => ({ id: j.id, title: j.title, image: j.thumbnail_url }));
      case "article": return articles.map(a => ({ id: a.id, title: a.title, image: a.image_url }));
      default: return [];
    }
  };

  const getSourceDetails = (type, id) => {
    switch (type) {
      case "product": return products.find(p => p.id === id);
      case "course": return courses.find(c => c.id === id);
      case "job": return jobs.find(j => j.id === id);
      case "article": return articles.find(a => a.id === id);
      default: return null;
    }
  };

  const generateContent = async () => {
    if (!formData.source_type || !formData.source_id || !formData.platform) {
      toast({ title: "Missing Info", description: "Select source and platform first.", variant: "destructive" });
      return;
    }

    setIsGenerating(true);
    try {
      const source = getSourceDetails(formData.source_type, formData.source_id);
      if (!source) throw new Error("Source not found");

      const platformInfo = platformConfig[formData.platform];
      const title = source.name || source.title;
      const description = source.description || source.summary || "";
      const price = source.price ? `$${source.price}` : "";

      const prompt = `Generate a ${platformInfo.name} post for sharing this content:

Title: ${title}
Description: ${description.substring(0, 500)}
${price ? `Price: ${price}` : ""}
Type: ${formData.source_type}

Requirements:
- Platform: ${platformInfo.name}
- Max length: ${platformInfo.maxLength} characters
- Tips: ${platformInfo.tips}
- Include relevant emojis
- Make it engaging and shareable
- Include a call-to-action

Return JSON with:
{
  "content": "the formatted post content",
  "hashtags": ["relevant", "hashtags"]
}`;

      const sourceUrl = `${window.location.origin}${createPageUrl(
        formData.source_type === "product" ? "ProductDetail" :
        formData.source_type === "course" ? "CourseDetail" :
        formData.source_type === "job" ? "JobDetail" : "ArticleView"
      )}?id=${formData.source_id}`;

      const result = await base44.integrations.Core.InvokeLLM({
        prompt: prompt + `\n\nIMPORTANT: Include this link in the content: ${sourceUrl}`,
        response_json_schema: {
          type: "object",
          properties: {
            content: { type: "string" },
            hashtags: { type: "array", items: { type: "string" } }
          }
        }
      });

      setFormData(prev => ({
        ...prev,
        formatted_content: result.content,
        hashtags: result.hashtags || [],
        image_url: source.images?.[0] || source.thumbnail_url || source.image_url || ""
      }));

      toast({ title: "Content Generated", description: "AI has formatted your content!" });
    } catch (error) {
      console.error("Error generating content:", error);
      toast({ title: "Generation Failed", description: error.message, variant: "destructive" });
    }
    setIsGenerating(false);
  };

  const handleSave = async () => {
    if (!formData.source_type || !formData.source_id || !formData.platform || !formData.formatted_content) {
      toast({ title: "Missing Fields", description: "Fill in all required fields.", variant: "destructive" });
      return;
    }

    setIsSaving(true);
    try {
      const source = getSourceDetails(formData.source_type, formData.source_id);
      const sourceUrl = `${window.location.origin}${createPageUrl(
        formData.source_type === "product" ? "ProductDetail" :
        formData.source_type === "course" ? "CourseDetail" :
        formData.source_type === "job" ? "JobDetail" : "ArticleView"
      )}?id=${formData.source_id}`;

      const data = {
        ...formData,
        source_title: source?.name || source?.title,
        source_url: sourceUrl,
        status: formData.scheduled_at ? "scheduled" : "draft"
      };

      if (selectedContent) {
        await base44.entities.SharedContent.update(selectedContent.id, data);
        toast({ title: "Updated", description: "Content updated successfully." });
      } else {
        await base44.entities.SharedContent.create(data);
        toast({ title: "Created", description: "Content saved successfully." });
      }

      setShowCreateModal(false);
      setShowEditModal(false);
      resetForm();
      loadData();
    } catch (error) {
      console.error("Error saving:", error);
      toast({ title: "Error", description: "Failed to save.", variant: "destructive" });
    }
    setIsSaving(false);
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this content?")) return;
    try {
      await base44.entities.SharedContent.delete(id);
      toast({ title: "Deleted", description: "Content removed." });
      loadData();
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete.", variant: "destructive" });
    }
  };

  const handleMarkAsShared = async (content) => {
    try {
      await base44.entities.SharedContent.update(content.id, {
        status: "shared",
        shared_at: new Date().toISOString(),
        shared_by: currentUser.email
      });
      toast({ title: "Marked as Shared", description: "Content status updated." });
      loadData();
    } catch (error) {
      toast({ title: "Error", description: "Failed to update.", variant: "destructive" });
    }
  };

  const copyToClipboard = async (text) => {
    await navigator.clipboard.writeText(text);
    toast({ title: "Copied!", description: "Content copied to clipboard." });
  };

  const postToPlatform = (content) => {
    const fullContent = content.formatted_content + 
      (content.hashtags?.length ? "\n\n" + content.hashtags.map(t => "#" + t).join(" ") : "") +
      (content.source_url ? "\n\n🔗 " + content.source_url : "");
    
    const encodedContent = encodeURIComponent(fullContent);
    const encodedUrl = encodeURIComponent(content.source_url || "");
    const encodedTitle = encodeURIComponent(content.source_title || "");
    
    let postUrl = "";
    
    switch (content.platform) {
      case "twitter":
        postUrl = `https://twitter.com/intent/tweet?text=${encodedContent}`;
        break;
      case "facebook":
        // Facebook sharer with quote
        postUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedContent}`;
        break;
      case "linkedin":
        postUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;
        // Copy content first since LinkedIn doesn't support text in URL well
        navigator.clipboard.writeText(fullContent);
        toast({ title: "Content Copied", description: "Paste your content in the LinkedIn post." });
        break;
      case "whatsapp":
        postUrl = `https://wa.me/?text=${encodedContent}`;
        break;
      case "instagram":
        // Instagram doesn't have a web share API, copy content and open profile
        navigator.clipboard.writeText(fullContent);
        if (platformLinks.instagram_profile_url) {
          postUrl = platformLinks.instagram_profile_url;
        } else {
          postUrl = "https://instagram.com";
        }
        toast({ title: "Content Copied", description: "Paste your content in Instagram." });
        break;
      default:
        navigator.clipboard.writeText(fullContent);
        toast({ title: "Content Copied", description: "Paste to share." });
        return;
    }
    
    if (postUrl) {
      window.open(postUrl, "_blank", "width=600,height=600");
    }
  };

  const savePlatformLinks = async () => {
    setIsSavingSettings(true);
    try {
      await base44.auth.updateMe({
        social_sharing_links: platformLinks
      });
      toast({ title: "Settings Saved", description: "Platform links updated successfully." });
      setShowSettingsModal(false);
    } catch (error) {
      console.error("Error saving settings:", error);
      toast({ title: "Error", description: "Failed to save settings.", variant: "destructive" });
    }
    setIsSavingSettings(false);
  };

  const resetForm = () => {
    setFormData({
      source_type: "",
      source_id: "",
      platform: "",
      formatted_content: "",
      hashtags: [],
      image_url: "",
      scheduled_at: "",
      notes: ""
    });
    setSelectedContent(null);
  };

  const openEditModal = (content) => {
    setSelectedContent(content);
    setFormData({
      source_type: content.source_type,
      source_id: content.source_id,
      platform: content.platform,
      formatted_content: content.formatted_content,
      hashtags: content.hashtags || [],
      image_url: content.image_url || "",
      scheduled_at: content.scheduled_at || "",
      notes: content.notes || ""
    });
    setShowEditModal(true);
  };

  const filteredContents = sharedContents.filter(c => {
    if (filterPlatform !== "all" && c.platform !== filterPlatform) return false;
    if (filterStatus !== "all" && c.status !== filterStatus) return false;
    if (filterType !== "all" && c.source_type !== filterType) return false;
    if (searchTerm && !c.source_title?.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  });

  const statusColors = {
    draft: "bg-slate-100 text-slate-700",
    scheduled: "bg-blue-100 text-blue-700",
    shared: "bg-green-100 text-green-700",
    failed: "bg-red-100 text-red-700"
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50 p-8 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-pink-600 rounded-2xl flex items-center justify-center shadow-lg">
                <Share2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-slate-900">Content Sharing</h1>
                <p className="text-slate-600">Prepare and manage content for social platforms</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => setShowSettingsModal(true)}
                variant="outline"
                className="border-2"
              >
                <Settings className="w-5 h-5 mr-2" />
                Platform Links
              </Button>
              <Button
                onClick={() => { resetForm(); setShowCreateModal(true); }}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
              >
                <Plus className="w-5 h-5 mr-2" />
                New Content
              </Button>
            </div>
          </div>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          {Object.entries(platformConfig).map(([key, config]) => {
            const count = sharedContents.filter(c => c.platform === key).length;
            const Icon = config.icon;
            return (
              <Card key={key} className="border-0 shadow-lg">
                <CardContent className="p-4 text-center">
                  <div className={`w-10 h-10 ${config.color} rounded-xl flex items-center justify-center mx-auto mb-2`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <p className="text-2xl font-bold">{count}</p>
                  <p className="text-xs text-slate-600">{config.name}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Filters */}
        <Card className="border-0 shadow-lg mb-6">
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-4">
              <div className="flex-1 min-w-[200px]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    placeholder="Search content..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Select value={filterPlatform} onValueChange={setFilterPlatform}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Platform" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Platforms</SelectItem>
                  {Object.entries(platformConfig).map(([key, config]) => (
                    <SelectItem key={key} value={key}>{config.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="shared">Shared</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="product">Products</SelectItem>
                  <SelectItem value="course">Courses</SelectItem>
                  <SelectItem value="job">Jobs</SelectItem>
                  <SelectItem value="article">Articles</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Content List */}
        <div className="space-y-4">
          {filteredContents.length === 0 ? (
            <Card className="border-0 shadow-lg">
              <CardContent className="p-12 text-center">
                <Share2 className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600 font-medium">No content prepared yet</p>
                <p className="text-sm text-slate-500 mb-4">Create your first shareable content</p>
                <Button onClick={() => { resetForm(); setShowCreateModal(true); }}>
                  <Plus className="w-4 h-4 mr-2" />
                  Create Content
                </Button>
              </CardContent>
            </Card>
          ) : (
            filteredContents.map(content => {
              const platformInfo = platformConfig[content.platform];
              const typeInfo = sourceTypeConfig[content.source_type];
              const PlatformIcon = platformInfo?.icon || Share2;
              const TypeIcon = typeInfo?.icon || Package;

              return (
                <motion.div
                  key={content.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        {content.image_url && (
                          <img
                            src={content.image_url}
                            alt=""
                            className="w-20 h-20 object-cover rounded-lg flex-shrink-0"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            <Badge className={platformInfo?.color || "bg-slate-500"}>
                              <PlatformIcon className="w-3 h-3 mr-1" />
                              {platformInfo?.name}
                            </Badge>
                            <Badge variant="outline" className="flex items-center gap-1">
                              <TypeIcon className={`w-3 h-3 ${typeInfo?.color}`} />
                              {typeInfo?.label}
                            </Badge>
                            <Badge className={statusColors[content.status]}>
                              {content.status}
                            </Badge>
                          </div>
                          <h3 className="font-semibold text-slate-900 mb-1">{content.source_title}</h3>
                          <p className="text-sm text-slate-600 line-clamp-2 mb-2">
                            {content.formatted_content}
                          </p>
                          {content.source_url && (
                            <a
                              href={content.source_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 mb-2"
                            >
                              <ExternalLink className="w-3 h-3" />
                              {content.source_url}
                            </a>
                          )}
                          {content.hashtags?.length > 0 && (
                            <div className="flex flex-wrap gap-1 mb-2">
                              {content.hashtags.slice(0, 5).map((tag, i) => (
                                <span key={i} className="text-xs text-blue-600">#{tag}</span>
                              ))}
                            </div>
                          )}
                          <div className="flex items-center gap-4 text-xs text-slate-500">
                            {content.scheduled_at && (
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {format(new Date(content.scheduled_at), "MMM d, HH:mm")}
                              </span>
                            )}
                            {content.shared_at && (
                              <span className="flex items-center gap-1">
                                <CheckCircle className="w-3 h-3 text-green-600" />
                                Shared {format(new Date(content.shared_at), "MMM d")}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col gap-2">
                          <Button
                            size="sm"
                            className={platformInfo?.color || "bg-indigo-600"}
                            onClick={() => {
                              postToPlatform(content);
                              handleMarkAsShared(content);
                            }}
                            title={`Post to ${platformInfo?.name}`}
                          >
                            <ExternalLink className="w-4 h-4 mr-1" />
                            Post
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => copyToClipboard(
                              content.formatted_content + 
                              (content.hashtags?.length ? "\n\n" + content.hashtags.map(t => "#" + t).join(" ") : "") +
                              (content.source_url ? "\n\n🔗 " + content.source_url : "")
                            )}
                            title="Copy with link"
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => openEditModal(content)}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-600 border-red-200"
                            onClick={() => handleDelete(content.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })
          )}
        </div>
      </div>

      {/* Platform Settings Modal */}
      <Dialog open={showSettingsModal} onOpenChange={setShowSettingsModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Platform Connection Links
            </DialogTitle>
            <DialogDescription>
              Configure your social media links for future automated content pushing
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Facebook */}
            <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <Facebook className="w-4 h-4 text-white" />
                </div>
                <h3 className="font-semibold text-blue-900">Facebook</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs text-blue-700">Page URL</Label>
                  <Input
                    value={platformLinks.facebook_page_url}
                    onChange={(e) => setPlatformLinks({ ...platformLinks, facebook_page_url: e.target.value })}
                    placeholder="https://facebook.com/yourpage"
                    className="bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-blue-700">Group URL</Label>
                  <Input
                    value={platformLinks.facebook_group_url}
                    onChange={(e) => setPlatformLinks({ ...platformLinks, facebook_group_url: e.target.value })}
                    placeholder="https://facebook.com/groups/yourgroup"
                    className="bg-white"
                  />
                </div>
              </div>
            </div>

            {/* LinkedIn */}
            <div className="p-4 bg-sky-50 rounded-xl border border-sky-200">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 bg-blue-700 rounded-lg flex items-center justify-center">
                  <Linkedin className="w-4 h-4 text-white" />
                </div>
                <h3 className="font-semibold text-sky-900">LinkedIn</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs text-sky-700">Company Page URL</Label>
                  <Input
                    value={platformLinks.linkedin_page_url}
                    onChange={(e) => setPlatformLinks({ ...platformLinks, linkedin_page_url: e.target.value })}
                    placeholder="https://linkedin.com/company/yourcompany"
                    className="bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-sky-700">Profile URL</Label>
                  <Input
                    value={platformLinks.linkedin_profile_url}
                    onChange={(e) => setPlatformLinks({ ...platformLinks, linkedin_profile_url: e.target.value })}
                    placeholder="https://linkedin.com/in/yourprofile"
                    className="bg-white"
                  />
                </div>
              </div>
            </div>

            {/* WhatsApp */}
            <div className="p-4 bg-green-50 rounded-xl border border-green-200">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                  <MessageCircle className="w-4 h-4 text-white" />
                </div>
                <h3 className="font-semibold text-green-900">WhatsApp</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs text-green-700">Business URL / Phone</Label>
                  <Input
                    value={platformLinks.whatsapp_business_url}
                    onChange={(e) => setPlatformLinks({ ...platformLinks, whatsapp_business_url: e.target.value })}
                    placeholder="https://wa.me/1234567890"
                    className="bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-green-700">Group Invite Link</Label>
                  <Input
                    value={platformLinks.whatsapp_group_url}
                    onChange={(e) => setPlatformLinks({ ...platformLinks, whatsapp_group_url: e.target.value })}
                    placeholder="https://chat.whatsapp.com/..."
                    className="bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Instagram */}
            <div className="p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl border border-purple-200">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                  <Instagram className="w-4 h-4 text-white" />
                </div>
                <h3 className="font-semibold text-purple-900">Instagram</h3>
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-purple-700">Profile URL</Label>
                <Input
                  value={platformLinks.instagram_profile_url}
                  onChange={(e) => setPlatformLinks({ ...platformLinks, instagram_profile_url: e.target.value })}
                  placeholder="https://instagram.com/yourprofile"
                  className="bg-white"
                />
              </div>
            </div>

            {/* Twitter/X */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
                  <Twitter className="w-4 h-4 text-white" />
                </div>
                <h3 className="font-semibold text-slate-900">Twitter / X</h3>
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-slate-700">Profile URL</Label>
                <Input
                  value={platformLinks.twitter_profile_url}
                  onChange={(e) => setPlatformLinks({ ...platformLinks, twitter_profile_url: e.target.value })}
                  placeholder="https://twitter.com/yourprofile"
                  className="bg-white"
                />
              </div>
            </div>

            <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
              <p className="text-sm text-green-800">
                <strong>✅ Quick Post Ready:</strong> Save your links, then use the "Post" button on any content to open the platform with your content pre-filled.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSettingsModal(false)}>
              Cancel
            </Button>
            <Button onClick={savePlatformLinks} disabled={isSavingSettings}>
              {isSavingSettings ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
              Save Links
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create/Edit Modal */}
      <Dialog open={showCreateModal || showEditModal} onOpenChange={() => { setShowCreateModal(false); setShowEditModal(false); resetForm(); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedContent ? "Edit Content" : "Create Shareable Content"}</DialogTitle>
            <DialogDescription>Format content for social media platforms</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Content Type</Label>
                <Select
                  value={formData.source_type}
                  onValueChange={(v) => setFormData({ ...formData, source_type: v, source_id: "" })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="product">Product</SelectItem>
                    <SelectItem value="course">Course</SelectItem>
                    <SelectItem value="job">Job</SelectItem>
                    <SelectItem value="article">Article</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Select Item</Label>
                <Select
                  value={formData.source_id}
                  onValueChange={(v) => setFormData({ ...formData, source_id: v })}
                  disabled={!formData.source_type}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select item" />
                  </SelectTrigger>
                  <SelectContent>
                    {getSourceItems().map(item => (
                      <SelectItem key={item.id} value={item.id}>{item.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Target Platform</Label>
              <div className="grid grid-cols-5 gap-2">
                {Object.entries(platformConfig).map(([key, config]) => {
                  const Icon = config.icon;
                  const isSelected = formData.platform === key;
                  return (
                    <button
                      key={key}
                      onClick={() => setFormData({ ...formData, platform: key })}
                      className={`p-3 rounded-xl border-2 transition-all ${
                        isSelected ? "border-purple-600 bg-purple-50" : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <Icon className={`w-5 h-5 mx-auto mb-1 ${isSelected ? "text-purple-600" : "text-slate-600"}`} />
                      <p className="text-xs font-medium">{config.name.split("/")[0]}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {formData.platform && (
              <div className="p-3 bg-blue-50 rounded-lg text-sm text-blue-800">
                💡 {platformConfig[formData.platform]?.tips}
              </div>
            )}

            <div className="flex justify-end">
              <Button
                onClick={generateContent}
                disabled={!formData.source_type || !formData.source_id || !formData.platform || isGenerating}
                className="bg-gradient-to-r from-purple-600 to-pink-600"
              >
                {isGenerating ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Generating...</>
                ) : (
                  <><Sparkles className="w-4 h-4 mr-2" />Generate with AI</>
                )}
              </Button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Content</Label>
                {formData.platform && (
                  <span className="text-xs text-slate-500">
                    {formData.formatted_content?.length || 0} / {platformConfig[formData.platform]?.maxLength}
                  </span>
                )}
              </div>
              <Textarea
                value={formData.formatted_content}
                onChange={(e) => setFormData({ ...formData, formatted_content: e.target.value })}
                placeholder="Your formatted content..."
                rows={6}
              />
            </div>

            <div className="space-y-2">
              <Label>Hashtags</Label>
              <Input
                value={formData.hashtags?.join(", ")}
                onChange={(e) => setFormData({ ...formData, hashtags: e.target.value.split(",").map(t => t.trim().replace("#", "")).filter(Boolean) })}
                placeholder="tag1, tag2, tag3"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Image URL</Label>
                <Input
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  placeholder="https://..."
                />
              </div>
              <div className="space-y-2">
                <Label>Schedule (Optional)</Label>
                <Input
                  type="datetime-local"
                  value={formData.scheduled_at?.slice(0, 16) || ""}
                  onChange={(e) => setFormData({ ...formData, scheduled_at: e.target.value ? new Date(e.target.value).toISOString() : "" })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Notes</Label>
              <Input
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Internal notes..."
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowCreateModal(false); setShowEditModal(false); resetForm(); }}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              {selectedContent ? "Update" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}