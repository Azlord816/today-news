import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { User } from "@/api/entities";
import { Product } from "@/api/entities";
import { Course } from "@/api/entities";
import { Job } from "@/api/entities";
import { Affiliate } from "@/api/entities";
import { Users, TrendingUp, Target, Search, Star, Globe, MessageSquare, Eye, Award } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function InfluencerMatchmaking() {
  const [currentUser, setCurrentUser] = useState(null);
  const [affiliates, setAffiliates] = useState([]);
  const [myItems, setMyItems] = useState([]);
  const [matches, setMatches] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      setCurrentUser(user);

      // Check if user is a seller
      if (user.user_type !== 'seller' || !user.seller_approved) {
        toast({
          title: "Access Denied",
          description: "Only approved sellers can access influencer matchmaking",
          variant: "destructive"
        });
        return;
      }

      const [allUsers, productsData, coursesData, jobsData, affiliatesData] = await Promise.all([
        User.list(),
        Product.list(),
        Course.list(),
        Job.list(),
        Affiliate.list()
      ]);

      // Get seller's items with affiliate programs
      const sellerProducts = productsData.filter(p => 
        p.created_by === user.email && p.affiliate_enabled
      );
      const sellerCourses = coursesData.filter(c => 
        c.created_by === user.email && c.affiliate_enabled
      );
      const sellerJobs = jobsData.filter(j => 
        j.created_by === user.email && j.affiliate_enabled
      );

      const allItems = [
        ...sellerProducts.map(p => ({...p, type: 'product'})),
        ...sellerCourses.map(c => ({...c, type: 'course'})),
        ...sellerJobs.map(j => ({...j, type: 'job'}))
      ];

      setMyItems(allItems);

      // Get registered affiliates
      const registeredAffiliates = allUsers.filter(u => u.affiliate_registered && u.affiliate_profile);
      setAffiliates(registeredAffiliates);

      // Calculate matches
      calculateMatches(allItems, registeredAffiliates);

    } catch (error) {
      console.error("Error loading data:", error);
    }
    setIsLoading(false);
  };

  const calculateMatches = (items, influencers) => {
    const matchList = [];

    items.forEach(item => {
      influencers.forEach(influencer => {
        const profile = influencer.affiliate_profile || {};
        const categories = profile.preferred_categories || [];
        const itemCategory = item.category;

        // Calculate match score
        let score = 0;

        // Category match (50 points)
        if (categories.includes(itemCategory)) {
          score += 50;
        }

        // Audience size bonus (20 points max)
        const audienceSize = profile.audience_size || 0;
        if (audienceSize > 100000) score += 20;
        else if (audienceSize > 50000) score += 15;
        else if (audienceSize > 10000) score += 10;
        else if (audienceSize > 1000) score += 5;

        // Experience level (15 points)
        if (profile.experience_level === 'expert') score += 15;
        else if (profile.experience_level === 'intermediate') score += 10;
        else score += 5;

        // Social media presence (15 points)
        const socialMedia = profile.social_media || {};
        const socialCount = Object.values(socialMedia).filter(v => v).length;
        score += socialCount * 2.5;

        if (score >= 30) { // Only show if score is decent
          matchList.push({
            item,
            influencer,
            score: Math.min(100, score)
          });
        }
      });
    });

    // Sort by score
    matchList.sort((a, b) => b.score - a.score);
    setMatches(matchList);
  };

  const handleInvite = async (match) => {
    try {
      // Create a pending invitation
      toast({
        title: "Invitation Sent!",
        description: `${match.influencer.full_name} has been invited to promote your ${match.item.type}`
      });

      // In a real app, you'd send an email/notification here
    } catch (error) {
      console.error("Invite error:", error);
    }
  };

  const filteredMatches = matches.filter(m => 
    !searchQuery ||
    m.influencer.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.item.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.item.title?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return <div className="p-8 text-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-rose-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-pink-600 rounded-2xl flex items-center justify-center shadow-lg">
              <Users className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-900 to-pink-800 bg-clip-text text-transparent">
                Influencer Matchmaking Hub
              </h1>
              <p className="text-slate-600 mt-1">Find the perfect affiliates for your products</p>
            </div>
          </div>
        </motion.div>

        {/* Stats */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          {[
            { label: "Your Programs", value: myItems.length, icon: Target, color: "from-purple-500 to-purple-600" },
            { label: "Available Influencers", value: affiliates.length, icon: Users, color: "from-pink-500 to-pink-600" },
            { label: "Top Matches", value: matches.filter(m => m.score >= 70).length, icon: Star, color: "from-rose-500 to-rose-600" },
            { label: "Match Rate", value: myItems.length > 0 ? `${Math.round((matches.length / (myItems.length * affiliates.length)) * 100)}%` : "0%", icon: TrendingUp, color: "from-orange-500 to-orange-600" }
          ].map((stat, idx) => (
            <Card key={idx} className="border-0 shadow-lg">
              <CardContent className="p-6">
                <div className={`w-12 h-12 bg-gradient-to-br ${stat.color} rounded-xl flex items-center justify-center mb-3`}>
                  <stat.icon className="w-6 h-6 text-white" />
                </div>
                <p className="text-3xl font-bold text-slate-900">{stat.value}</p>
                <p className="text-sm text-slate-600">{stat.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Search */}
        <Card className="border-0 shadow-lg mb-8">
          <CardContent className="p-6">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search influencers or your items..."
                className="pl-12 h-14 text-lg rounded-xl border-2"
              />
            </div>
          </CardContent>
        </Card>

        {/* Matches */}
        <Tabs defaultValue="all" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="all">All Matches ({filteredMatches.length})</TabsTrigger>
            <TabsTrigger value="top">Top Matches ({filteredMatches.filter(m => m.score >= 70).length})</TabsTrigger>
            <TabsTrigger value="invited">Invited (0)</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-4">
            {filteredMatches.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-600">No matches found. Make sure you have affiliate programs enabled!</p>
                </CardContent>
              </Card>
            ) : (
              filteredMatches.map((match, idx) => (
                <Card key={idx} className="border-2 hover:shadow-xl transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-6">
                      <div className="flex gap-6 flex-1">
                        {/* Influencer Info */}
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-3">
                            <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center">
                              {match.influencer.profile_image_url ? (
                                <img src={match.influencer.profile_image_url} className="w-full h-full rounded-xl object-cover" />
                              ) : (
                                <span className="text-white font-bold text-xl">
                                  {match.influencer.full_name?.charAt(0)}
                                </span>
                              )}
                            </div>
                            <div>
                              <h3 className="font-bold text-lg text-slate-900">{match.influencer.full_name}</h3>
                              <p className="text-sm text-slate-600">{match.influencer.email}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="outline" className="text-xs">
                                  {match.influencer.affiliate_profile?.experience_level}
                                </Badge>
                                {match.influencer.affiliate_profile?.audience_size && (
                                  <Badge variant="outline" className="text-xs flex items-center gap-1">
                                    <Eye className="w-3 h-3" />
                                    {match.influencer.affiliate_profile.audience_size.toLocaleString()} followers
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>

                          {match.influencer.affiliate_profile?.bio && (
                            <p className="text-sm text-slate-700 mb-3">
                              {match.influencer.affiliate_profile.bio.substring(0, 150)}...
                            </p>
                          )}

                          {/* Social Media */}
                          {match.influencer.affiliate_profile?.social_media && (
                            <div className="flex gap-2 flex-wrap">
                              {Object.entries(match.influencer.affiliate_profile.social_media).map(([platform, handle]) => (
                                handle && (
                                  <Badge key={platform} variant="outline" className="text-xs">
                                    {platform}: @{handle}
                                  </Badge>
                                )
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Item Info */}
                        <div className="flex-1 border-l-2 pl-6">
                          <Badge className="mb-2 capitalize">{match.item.type}</Badge>
                          <h4 className="font-bold text-slate-900 mb-2">
                            {match.item.name || match.item.title}
                          </h4>
                          <p className="text-sm text-slate-600 mb-3">
                            Commission: {match.item.affiliate_commission_rate}%
                          </p>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{match.item.category}</Badge>
                            <Badge variant="outline">
                              ${match.item.price || match.item.budget}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      {/* Match Score & Actions */}
                      <div className="text-center">
                        <div className="w-20 h-20 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-2xl flex flex-col items-center justify-center mb-3">
                          <span className="text-2xl font-bold text-emerald-700">
                            {Math.round(match.score)}
                          </span>
                          <span className="text-xs text-emerald-600">Match</span>
                        </div>
                        <Button
                          onClick={() => handleInvite(match)}
                          className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                        >
                          <MessageSquare className="w-4 h-4 mr-2" />
                          Invite
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="top" className="space-y-4">
            {filteredMatches.filter(m => m.score >= 70).map((match, idx) => (
              <Card key={idx} className="border-2 border-emerald-200 hover:shadow-xl transition-shadow">
                <CardContent className="p-6">
                  {/* Same content as above */}
                  <div className="flex items-center gap-2 mb-4">
                    <Award className="w-5 h-5 text-emerald-600" />
                    <span className="font-semibold text-emerald-700">Top Match - {Math.round(match.score)}% compatibility</span>
                  </div>
                  {/* Rest of match card */}
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="invited">
            <Card>
              <CardContent className="p-12 text-center">
                <MessageSquare className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">No invitations sent yet</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}