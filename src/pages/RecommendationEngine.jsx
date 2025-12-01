import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  TrendingUp, Eye, MousePointer, ShoppingCart, Target, 
  Newspaper, Package, GraduationCap, Briefcase, ArrowUpCircle, ArrowDownCircle, ChevronDown, ChevronUp, Settings
} from "lucide-react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell } from "recharts";
import WeightsConfigurator from "../components/recommendation/WeightsConfigurator";

export default function RecommendationEngine() {
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [impressions, setImpressions] = useState([]);
  const [clicks, setClicks] = useState([]);
  const [metrics, setMetrics] = useState({
    global: {},
    news: {},
    ecommerce: {},
    course: {},
    job: {}
  });
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [courses, setCourses] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [articles, setArticles] = useState([]);
  const [showDrilldown, setShowDrilldown] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      if (user.role !== 'admin') {
        alert("Access denied. Admin only.");
        window.location.href = "/";
        return;
      }

      const [impressionsData, clicksData, ordersData, productsData, coursesData, jobsData, articlesData] = await Promise.all([
        base44.entities.RecommendationImpression.list(),
        base44.entities.RecommendationClick.list(),
        base44.entities.Order.list(),
        base44.entities.Product.list(),
        base44.entities.Course.list(),
        base44.entities.Job.list(),
        base44.entities.Article.list()
      ]);

      setImpressions(impressionsData);
      setClicks(clicksData);
      setOrders(ordersData);
      setProducts(productsData);
      setCourses(coursesData);
      setJobs(jobsData);
      setArticles(articlesData);
      calculateMetrics(impressionsData, clicksData, ordersData, coursesData, jobsData);
    } catch (error) {
      console.error("Error loading data:", error);
    }
    setIsLoading(false);
  };

  const calculateMetrics = (impressionsData, clicksData, ordersData, coursesData, jobsData) => {
    const metrics = {
      global: calculateMetricsForType(impressionsData, clicksData, ordersData, coursesData, jobsData, null),
      news: calculateMetricsForType(impressionsData, clicksData, ordersData, coursesData, jobsData, 'article'),
      ecommerce: calculateMetricsForType(impressionsData, clicksData, ordersData, coursesData, jobsData, 'product'),
      course: calculateMetricsForType(impressionsData, clicksData, ordersData, coursesData, jobsData, 'course'),
      job: calculateMetricsForType(impressionsData, clicksData, ordersData, coursesData, jobsData, 'job')
    };
    setMetrics(metrics);
  };

  const calculateMetricsForType = (impressionsData, clicksData, ordersData, coursesData, jobsData, itemType) => {
    const filteredImpressions = itemType 
      ? impressionsData.filter(i => i.item_type === itemType)
      : impressionsData;
    
    const filteredClicks = itemType
      ? clicksData.filter(c => c.item_type === itemType)
      : clicksData;

    const totalImpressions = filteredImpressions.length;
    const totalClicks = filteredClicks.length;
    const ctr = totalImpressions > 0 ? (totalClicks / totalImpressions * 100) : 0;
    
    // Calculate real conversions
    let conversions = 0;
    if (itemType === 'product' || itemType === 'course' || itemType === 'job') {
      conversions = ordersData.filter(o => o.item_type === itemType).length;
    } else if (itemType === 'article') {
      // For articles, conversion = reading an article (click = read)
      conversions = filteredClicks.length;
    } else if (!itemType) {
      // Global conversions = all orders + article reads
      conversions = ordersData.length + clicks.filter(c => c.item_type === 'article').length;
    }

    const conversionRate = totalClicks > 0 ? (conversions / totalClicks * 100) : 0;
    const uniqueItems = new Set(filteredImpressions.map(i => i.item_id)).size;

    // Calculate total items for coverage
    let totalItems = 0;
    if (itemType === 'article') totalItems = articles.length;
    else if (itemType === 'product') totalItems = products.length;
    else if (itemType === 'course') totalItems = courses.length;
    else if (itemType === 'job') totalItems = jobs.length;
    else totalItems = articles.length + products.length + courses.length + jobs.length;

    const coverage = totalItems > 0 ? (uniqueItems / totalItems * 100) : 0;

    return {
      totalImpressions,
      totalClicks,
      ctr: ctr.toFixed(2),
      conversions,
      conversionRate: conversionRate.toFixed(2),
      uniqueItems,
      totalItems,
      coverage: coverage.toFixed(1)
    };
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50 to-purple-50 p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  const KPICard = ({ icon: Icon, label, value, color, subtitle }) => (
    <Card className="border-0 shadow-lg">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-2">
          <Icon className={`w-8 h-8 ${color}`} />
          <Badge variant="outline">{subtitle}</Badge>
        </div>
        <p className="text-3xl font-bold text-slate-900">{value}</p>
        <p className="text-sm text-slate-600 mt-1">{label}</p>
      </CardContent>
    </Card>
  );

  const generateChartData = (type) => {
    // Map type to actual item_type values
    const typeMap = {
      'news': 'article',
      'ecommerce': 'product',
      'courses': 'course',
      'jobs': 'job',
      'global': null
    };
    const actualType = typeMap[type] || type;
    
    const filteredImpressions = actualType && actualType !== 'global'
      ? impressions.filter(i => i.item_type === actualType)
      : impressions;
    const filteredClicks = actualType && actualType !== 'global'
      ? clicks.filter(c => c.item_type === actualType)
      : clicks;

    // Calculate conversions based on item type (matching calculateMetricsForType logic)
    let conversionsCount = 0;
    if (actualType === 'product' || actualType === 'course' || actualType === 'job') {
      conversionsCount = orders.filter(o => o.item_type === actualType).length;
    } else if (actualType === 'article') {
      // For articles, conversion = reading an article (click = read)
      conversionsCount = filteredClicks.length;
    } else {
      // Global conversions = all orders + article reads
      conversionsCount = orders.length + clicks.filter(c => c.item_type === 'article').length;
    }

    // Funnel data
    const funnel = [
      { stage: 'Impressions', count: filteredImpressions.length },
      { stage: 'Clicks', count: filteredClicks.length },
      { stage: 'Conversions', count: conversionsCount }
    ];

    // Trend data (last 7 days)
    const trend = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      const dayImpressions = filteredImpressions.filter(imp => 
        imp.created_date && imp.created_date.startsWith(dateStr)
      ).length;
      const dayClicks = filteredClicks.filter(clk => 
        clk.created_date && clk.created_date.startsWith(dateStr)
      ).length;
      
      const ctr = dayImpressions > 0 ? ((dayClicks / dayImpressions) * 100).toFixed(1) : 0;
      
      trend.push({
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        ctr: parseFloat(ctr)
      });
    }

    return { funnel, trend };
  };

  const getTopPerformingItems = (type) => {
    // Map type to actual item_type values
    const typeMap = {
      'news': 'article',
      'ecommerce': 'product',
      'courses': 'course',
      'jobs': 'job',
      'global': null
    };
    const actualType = typeMap[type] || type;
    
    const filteredImpressions = actualType && actualType !== 'global'
      ? impressions.filter(i => i.item_type === actualType)
      : impressions;
    const filteredClicks = actualType && actualType !== 'global'
      ? clicks.filter(c => c.item_type === actualType)
      : clicks;

    // Group by item_id
    const itemStats = {};
    filteredImpressions.forEach(imp => {
      if (!itemStats[imp.item_id]) {
        itemStats[imp.item_id] = {
          id: imp.item_id,
          title: imp.item_title || 'Untitled',
          impressions: 0,
          clicks: 0,
          conversions: 0
        };
      }
      itemStats[imp.item_id].impressions++;
    });

    filteredClicks.forEach(clk => {
      if (itemStats[clk.item_id]) {
        itemStats[clk.item_id].clicks++;
        if (clk.converted) itemStats[clk.item_id].conversions++;
      }
    });

    // Calculate CTR and sort
    return Object.values(itemStats)
      .map(item => ({
        ...item,
        ctr: item.impressions > 0 ? ((item.clicks / item.impressions) * 100).toFixed(1) : 0
      }))
      .sort((a, b) => parseFloat(b.ctr) - parseFloat(a.ctr))
      .slice(0, 10);
  };

  const getAlgorithmStats = (type) => {
    // Map type to actual item_type values
    const typeMap = {
      'news': 'article',
      'ecommerce': 'product',
      'courses': 'course',
      'jobs': 'job',
      'global': null
    };
    const actualType = typeMap[type] || type;
    
    const filteredImpressions = actualType && actualType !== 'global'
      ? impressions.filter(i => i.item_type === actualType)
      : impressions;
    const filteredClicks = actualType && actualType !== 'global'
      ? clicks.filter(c => c.item_type === actualType)
      : clicks;

    const algorithms = {};
    
    filteredImpressions.forEach(imp => {
      const algo = imp.algorithm_used || 'activity_based';
      if (!algorithms[algo]) {
        algorithms[algo] = { impressions: 0, clicks: 0 };
      }
      algorithms[algo].impressions++;
    });

    filteredClicks.forEach(clk => {
      const matchingImp = filteredImpressions.find(i => i.item_id === clk.item_id);
      if (matchingImp) {
        const algo = matchingImp.algorithm_used || 'activity_based';
        if (algorithms[algo]) {
          algorithms[algo].clicks++;
        }
      }
    });

    return Object.entries(algorithms).map(([name, stats]) => ({
      algorithm: name.replace('_', ' '),
      impressions: stats.impressions,
      clicks: stats.clicks,
      ctr: stats.impressions > 0 ? ((stats.clicks / stats.impressions) * 100).toFixed(1) : 0
    })).sort((a, b) => parseFloat(b.ctr) - parseFloat(a.ctr));
  };

  const MetricsSection = ({ data, type }) => {
    const chartData = generateChartData(type);
    const topItems = getTopPerformingItems(type);

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <KPICard
            icon={Eye}
            label="Total Impressions"
            value={data.totalImpressions?.toLocaleString() || 0}
            color="text-blue-600"
            subtitle="Shown"
          />
          <KPICard
            icon={MousePointer}
            label="Total Clicks"
            value={data.totalClicks?.toLocaleString() || 0}
            color="text-green-600"
            subtitle="Engaged"
          />
          <KPICard
            icon={TrendingUp}
            label="Click-Through Rate"
            value={`${data.ctr || 0}%`}
            color="text-purple-600"
            subtitle="CTR"
          />
          <KPICard
            icon={Target}
            label="Conversions"
            value={data.conversions?.toLocaleString() || 0}
            color="text-orange-600"
            subtitle="Actions"
          />
          <KPICard
            icon={ShoppingCart}
            label="Conversion Rate"
            value={`${data.conversionRate || 0}%`}
            color="text-pink-600"
            subtitle="CR"
          />
          <KPICard
            icon={Package}
            label="Catalog Coverage"
            value={`${data.coverage || 0}%`}
            color="text-cyan-600"
            subtitle={`${data.uniqueItems}/${data.totalItems}`}
          />
        </div>

        {data.totalImpressions > 0 && (
          <>
            {/* Performance Funnel */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle>Recommendation Funnel</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData.funnel}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="stage" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="#6366f1" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* CTR Trend & Algorithm Performance */}
            <div className="grid lg:grid-cols-2 gap-6">
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle>CTR Trend (Last 7 Days)</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={chartData.trend}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="ctr" stroke="#8b5cf6" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle>Algorithm Performance</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {getAlgorithmStats(type).map((stat, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                        <div>
                          <p className="font-semibold text-sm">{stat.algorithm}</p>
                          <p className="text-xs text-slate-600">{stat.impressions} impressions</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg text-indigo-600">{stat.ctr}%</p>
                          <p className="text-xs text-slate-600">CTR</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Top Performing Items */}
            <Card className="border-0 shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Top Performing Items</CardTitle>
                <button
                  onClick={() => setShowDrilldown(showDrilldown === type ? null : type)}
                  className="text-sm text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                >
                  {showDrilldown === type ? (
                    <>Hide Details <ChevronUp className="w-4 h-4" /></>
                  ) : (
                    <>Show Details <ChevronDown className="w-4 h-4" /></>
                  )}
                </button>
              </CardHeader>
              <CardContent>
                {showDrilldown === type ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 border-b">
                        <tr>
                          <th className="text-left p-3 font-semibold">Item</th>
                          <th className="text-center p-3 font-semibold">Impressions</th>
                          <th className="text-center p-3 font-semibold">Clicks</th>
                          <th className="text-center p-3 font-semibold">CTR</th>
                          <th className="text-center p-3 font-semibold">Conversions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {topItems.map((item, idx) => (
                          <tr key={idx} className="border-b hover:bg-slate-50">
                            <td className="p-3 font-medium">{item.title}</td>
                            <td className="p-3 text-center">{item.impressions}</td>
                            <td className="p-3 text-center">{item.clicks}</td>
                            <td className="p-3 text-center">
                              <Badge variant={item.ctr > 5 ? 'default' : 'outline'}>
                                {item.ctr}%
                              </Badge>
                            </td>
                            <td className="p-3 text-center">{item.conversions}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="grid gap-2">
                    {topItems.slice(0, 5).map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                        <span className="font-medium text-sm truncate flex-1">{item.title}</span>
                        <div className="flex items-center gap-3 text-sm">
                          <span className="text-slate-600">{item.impressions} views</span>
                          <Badge variant="outline">{item.ctr}% CTR</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {data.totalImpressions === 0 && (
          <Card className="border-0 shadow-lg">
            <CardContent className="p-12 text-center">
              <Eye className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600 font-medium mb-2">No recommendation data yet</p>
              <p className="text-slate-500 text-sm">Start using the app to generate insights</p>
            </CardContent>
          </Card>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50 to-purple-50 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-12 h-12 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-900">Recommendation Engine</h1>
              <p className="text-slate-600 mt-1">Track performance and optimize content recommendations</p>
            </div>
          </div>
        </div>

        <Tabs defaultValue="global" className="space-y-6">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="global">
              <TrendingUp className="w-4 h-4 mr-2" />
              Global
            </TabsTrigger>
            <TabsTrigger value="news">
              <Newspaper className="w-4 h-4 mr-2" />
              News
            </TabsTrigger>
            <TabsTrigger value="ecommerce">
              <Package className="w-4 h-4 mr-2" />
              E-commerce
            </TabsTrigger>
            <TabsTrigger value="courses">
              <GraduationCap className="w-4 h-4 mr-2" />
              Courses
            </TabsTrigger>
            <TabsTrigger value="jobs">
              <Briefcase className="w-4 h-4 mr-2" />
              Jobs
            </TabsTrigger>
            <TabsTrigger value="settings">
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="global">
            <MetricsSection data={metrics.global} type="global" />
          </TabsContent>

          <TabsContent value="news">
            <MetricsSection data={metrics.news} type="news" />
          </TabsContent>

          <TabsContent value="ecommerce">
            <MetricsSection data={metrics.ecommerce} type="ecommerce" />
          </TabsContent>

          <TabsContent value="courses">
            <MetricsSection data={metrics.course} type="course" />
          </TabsContent>

          <TabsContent value="jobs">
            <MetricsSection data={metrics.job} type="job" />
          </TabsContent>

          <TabsContent value="settings">
            <WeightsConfigurator />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}