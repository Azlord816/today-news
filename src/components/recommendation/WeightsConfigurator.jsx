import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { Save, RefreshCw, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";

export default function WeightsConfigurator() {
  const { toast } = useToast();
  const [settings, setSettings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [weights, setWeights] = useState({});

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setIsLoading(true);
    try {
      const allSettings = await base44.entities.RecommendationSettings.list();
      setSettings(allSettings);
      
      const weightValues = {};
      allSettings.forEach(s => {
        weightValues[s.setting_key] = parseFloat(s.setting_value);
      });
      setWeights(weightValues);
    } catch (error) {
      console.error("Error loading settings:", error);
    }
    setIsLoading(false);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Default weights configuration
      const defaultWeights = [
        // News weights
        { key: 'news_freshness_weight', value: '30', category: 'news', desc: 'Weight for article freshness (recency)' },
        { key: 'news_engagement_weight', value: '40', desc: 'Weight for likes, shares, views', category: 'news' },
        { key: 'news_rating_weight', value: '20', desc: 'Weight for article ratings', category: 'news' },
        { key: 'news_topic_affinity_weight', value: '10', desc: 'Weight for user topic preferences', category: 'news' },
        
        // Ecommerce weights
        { key: 'ecommerce_price_weight', value: '15', category: 'ecommerce', desc: 'Weight for price matching' },
        { key: 'ecommerce_rating_weight', value: '35', desc: 'Weight for product ratings', category: 'ecommerce' },
        { key: 'ecommerce_popularity_weight', value: '30', desc: 'Weight for views/likes/purchases', category: 'ecommerce' },
        { key: 'ecommerce_category_affinity_weight', value: '20', desc: 'Weight for user category preferences', category: 'ecommerce' },
        
        // Course weights
        { key: 'course_skill_match_weight', value: '25', category: 'course', desc: 'Weight for skill/level matching' },
        { key: 'course_rating_weight', value: '30', desc: 'Weight for course ratings', category: 'course' },
        { key: 'course_completion_weight', value: '20', desc: 'Weight for completion rates', category: 'course' },
        { key: 'course_popularity_weight', value: '25', desc: 'Weight for enrollments/reviews', category: 'course' },
        
        // Job weights
        { key: 'job_location_match_weight', value: '20', category: 'job', desc: 'Weight for location matching' },
        { key: 'job_salary_match_weight', value: '25', desc: 'Weight for salary expectations', category: 'job' },
        { key: 'job_skill_match_weight', value: '30', desc: 'Weight for skill requirements', category: 'job' },
        { key: 'job_experience_match_weight', value: '25', desc: 'Weight for experience level', category: 'job' }
      ];

      // Update existing or create new
      for (const def of defaultWeights) {
        const existing = settings.find(s => s.setting_key === def.key);
        const newValue = weights[def.key]?.toString() || def.value;
        
        if (existing) {
          if (newValue !== existing.setting_value) {
            await base44.entities.RecommendationSettings.update(existing.id, {
              setting_value: newValue
            });
          }
        } else {
          await base44.entities.RecommendationSettings.create({
            setting_key: def.key,
            setting_value: newValue,
            setting_type: 'number',
            category: def.category,
            description: def.desc,
            min_value: 0,
            max_value: 100
          });
        }
      }

      toast({
        title: "Weights Saved ✅",
        description: "Recommendation algorithm updated"
      });

      await loadSettings();
    } catch (error) {
      console.error("Error saving settings:", error);
      toast({
        title: "Error",
        description: "Failed to save settings",
        variant: "destructive"
      });
    }
    setIsSaving(false);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <p className="text-slate-600">Loading settings...</p>
        </CardContent>
      </Card>
    );
  }

  const categories = ['news', 'ecommerce', 'course', 'job'];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-pink-600 rounded-xl flex items-center justify-center">
            <TrendingUp className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-2xl font-bold text-slate-900">Algorithm Weights</h3>
            <p className="text-slate-600 mt-1">Fine-tune recommendation scoring for each content type</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={loadSettings} variant="outline">
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={handleSave} disabled={isSaving} className="bg-purple-600">
            <Save className="w-4 h-4 mr-2" />
            {isSaving ? "Saving..." : "Save Weights"}
          </Button>
        </div>
      </div>

      {categories.map(category => {
        const categorySettings = settings.filter(s => s.category === category);
        const categoryName = category === 'ecommerce' ? 'E-commerce' : category.charAt(0).toUpperCase() + category.slice(1);
        
        return (
          <Card key={category} className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="capitalize">{categoryName} Weights</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {categorySettings.map(setting => (
                <div key={setting.id} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <Label className="text-sm font-semibold">
                        {setting.description}
                      </Label>
                      <p className="text-xs text-slate-500 mt-1">
                        Key: {setting.setting_key}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Input
                        type="number"
                        min={setting.min_value || 0}
                        max={setting.max_value || 100}
                        value={weights[setting.setting_key] || 0}
                        onChange={(e) => setWeights({
                          ...weights,
                          [setting.setting_key]: parseFloat(e.target.value) || 0
                        })}
                        className="w-20 text-center"
                      />
                      <Badge variant="outline">
                        {weights[setting.setting_key] || 0}%
                      </Badge>
                    </div>
                  </div>
                  <Slider
                    value={[weights[setting.setting_key] || 0]}
                    onValueChange={([value]) => setWeights({
                      ...weights,
                      [setting.setting_key]: value
                    })}
                    min={setting.min_value || 0}
                    max={setting.max_value || 100}
                    step={5}
                    className="w-full"
                  />
                </div>
              ))}
              
              {categorySettings.length === 0 && (
                <div className="text-center py-4 text-slate-600">
                  <p className="text-sm">No weights configured yet</p>
                  <p className="text-xs text-slate-500 mt-1">Click "Save Weights" to create defaults</p>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}

      <Card className="border-0 shadow-lg bg-blue-50 border-2 border-blue-200">
        <CardContent className="p-6">
          <p className="text-sm text-blue-900">
            <strong>💡 How it works:</strong> Higher weights give more importance to that factor. 
            Total weight doesn't need to equal 100—scores are normalized automatically.
          </p>
          <p className="text-sm text-blue-800 mt-2">
            Changes take effect immediately for new recommendations.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}