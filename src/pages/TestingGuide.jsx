import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle, Circle, AlertCircle, ChevronDown, ChevronRight } from "lucide-react";
import { motion } from "framer-motion";

export default function TestingGuide() {
  const [expandedSections, setExpandedSections] = useState({});

  const toggleSection = (key) => {
    setExpandedSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const testScenarios = [
    {
      title: "🎯 PHASE 1: Affiliate System Setup & Registration",
      key: "phase1",
      priority: "critical",
      tests: [
        {
          name: "Affiliate Registration Flow",
          steps: [
            "Navigate to 'Affiliate Registration' page",
            "Fill in display name: 'NewAffiliate123'",
            "Add bio, website, and social media links",
            "Set audience size to 10000+",
            "Select niches: technology, business",
            "Set payout method to PayPal with your email",
            "Submit registration",
            "✅ Verify: Account created with 'pending' status"
          ],
          expectedResult: "New affiliate account created successfully, visible in admin panel for approval"
        },
        {
          name: "View Affiliate Programs Browser",
          steps: [
            "Go to 'Affiliate Hub' or browse programs",
            "✅ Verify: See 2 active programs (Premium Electronics, Course Creators)",
            "Check commission rates displayed correctly (8% and 25%)",
            "Click 'Apply Now' on a program"
          ],
          expectedResult: "Programs list shows all active programs with clear commission info"
        }
      ]
    },
    {
      title: "💼 PHASE 2: Seller Program Management",
      key: "phase2",
      priority: "critical",
      tests: [
        {
          name: "Add Products to Affiliate Program",
          steps: [
            "Login as seller (seller@test.com)",
            "Navigate to 'My Programs' and select 'Create Program'",
            "Create a new program or edit existing 'Premium Electronics' program",
            "Go to program editor and navigate to Items tab",
            "Add all 3 products to the program",
            "Save changes",
            "✅ Verify: Products now show affiliate badge in marketplace",
            "✅ Verify: Commission rate displays on product cards"
          ],
          expectedResult: "Products linked to program, affiliate badges visible on thumbnails"
        },
        {
          name: "Review Affiliate Applications",
          steps: [
            "Go to 'My Programs' and select Applications tab",
            "See pending application from new affiliate",
            "Click 'Approve' button",
            "Optionally set custom commission rate (e.g., 12%)",
            "Add approval note",
            "Submit approval",
            "✅ Verify: Application moves to 'Approved' section",
            "✅ Verify: Affiliate links auto-generated for all program items",
            "Check notification sent to affiliate"
          ],
          expectedResult: "Application approved, links created instantly, affiliate notified"
        },
        {
          name: "Program Status Management",
          steps: [
            "From 'My Programs', find active program",
            "Click 'Pause' button",
            "✅ Verify: Status changes to 'paused'",
            "✅ Verify: Affiliates receive pause notification",
            "Click 'Activate' to resume",
            "✅ Verify: Status back to 'active'",
            "Test 'End Program' (permanent closure)",
            "✅ Verify: Cannot reactivate after ending"
          ],
          expectedResult: "Program status changes work correctly with proper notifications"
        }
      ]
    },
    {
      title: "🔗 PHASE 3: Affiliate Link Generation & Tracking",
      key: "phase3",
      priority: "critical",
      tests: [
        {
          name: "Affiliate Link Display",
          steps: [
            "Login as affiliate (affiliate1@test.com)",
            "Navigate to 'Affiliate Hub'",
            "Go to 'My Links' section",
            "✅ Verify: See all generated links for approved programs",
            "✅ Verify: Each product/course has unique tracking code",
            "Copy an affiliate link",
            "Open link in incognito/private window"
          ],
          expectedResult: "All affiliate links generated and displayed correctly"
        },
        {
          name: "Share Button Integration",
          steps: [
            "While logged in as affiliate, go to product detail page",
            "Click 'Share & Earn X%' button",
            "✅ Verify: Modal shows AFFILIATE LINK (with ?ref=CODE)",
            "✅ Verify: Commission rate displayed prominently",
            "Copy affiliate link from share modal",
            "Click social media buttons (Twitter, Facebook, etc.)",
            "✅ Verify: Shared links include ref parameter"
          ],
          expectedResult: "Share button correctly includes affiliate tracking codes"
        },
        {
          name: "Click Tracking",
          steps: [
            "Copy affiliate link for a product",
            "Open link in new incognito window (simulate visitor)",
            "✅ Verify: AffiliateClick record created",
            "✅ Verify: Link clicks_count incremented",
            "Check 'Affiliate Hub' and navigate to Performance tab",
            "✅ Verify: Click count updated"
          ],
          expectedResult: "Clicks tracked accurately in real-time"
        }
      ]
    },
    {
      title: "🛒 PHASE 4: Purchase Flow & Commission Recording",
      key: "phase4",
      priority: "critical",
      tests: [
        {
          name: "Purchase via Affiliate Link",
          steps: [
            "Logout completely",
            "Open affiliate link: /ProductDetail?id=XXX&ref=AFFILIATE1-691B29",
            "Login as buyer (different user)",
            "Add item to cart, complete purchase",
            "✅ Verify: Order created with affiliate_email and affiliate_link_id",
            "✅ Verify: affiliate_commission_cents calculated correctly",
            "Check affiliate dashboard",
            "✅ Verify: Pending earnings increased",
            "✅ Verify: Conversion count incremented",
            "✅ Verify: AffiliateReferral record created"
          ],
          expectedResult: "Purchase tracked, commission calculated and recorded correctly"
        },
        {
          name: "Commission Calculation Accuracy",
          steps: [
            "Product price: $1199 × 8% = $95.92 commission",
            "Course price: $149 × 25% = $37.25 commission",
            "Job referral: Flat $500 or $200 commission",
            "✅ Verify: Calculations match in Order entity",
            "✅ Verify: AffiliateAccount pending_earnings updated",
            "✅ Verify: AffiliateReferral shows correct amounts"
          ],
          expectedResult: "All commission calculations are mathematically correct"
        }
      ]
    },
    {
      title: "🎨 PHASE 5: UI/UX Verification",
      key: "phase5",
      priority: "high",
      tests: [
        {
          name: "Affiliate Badges Display",
          steps: [
            "Go to E-commerce Hub",
            "✅ Verify: Products with affiliate programs show green 'Earn X%' badge",
            "Go to Courses Hub",
            "✅ Verify: Courses show affiliate badges on thumbnails",
            "Go to Jobs Board",
            "✅ Verify: Jobs show affiliate commission badges",
            "Check detail pages",
            "✅ Verify: Badges visible on detail pages too"
          ],
          expectedResult: "Affiliate badges consistently displayed across all views"
        },
        {
          name: "Rich Text Content Rendering",
          steps: [
            "View product detail page",
            "✅ Verify: HTML in description renders properly (lists, paragraphs)",
            "View course detail page",
            "✅ Verify: Course description formatting preserved",
            "View job detail page",
            "✅ Verify: Job responsibilities and requirements formatted correctly"
          ],
          expectedResult: "All HTML content renders without showing raw tags"
        },
        {
          name: "Mobile Responsiveness",
          steps: [
            "Resize browser to mobile width (375px)",
            "Navigate through all pages",
            "✅ Verify: Layouts adapt properly",
            "✅ Verify: Buttons and badges don't overflow",
            "Test share modal on mobile",
            "Test affiliate hub on mobile"
          ],
          expectedResult: "All pages fully responsive and usable on mobile"
        }
      ]
    },
    {
      title: "📊 PHASE 6: Seller Analytics & Management",
      key: "phase6",
      priority: "high",
      tests: [
        {
          name: "Seller Dashboard Metrics",
          steps: [
            "Login as seller@test.com",
            "Go to 'My Programs' page",
            "✅ Verify: Stats cards show correct totals",
            "✅ Verify: Total Clicks, Conversions, Revenue updated",
            "View individual program performance",
            "Check 'Performance' tab",
            "✅ Verify: Recent referrals list displays"
          ],
          expectedResult: "All metrics accurate and update in real-time"
        },
        {
          name: "Add New Item to Existing Program",
          steps: [
            "As seller, create new product",
            "Navigate to program editor",
            "Add newly created product to program",
            "✅ Verify: Existing affiliates auto-generate links for new item",
            "Login as affiliate1@test.com",
            "Check 'My Links' in Affiliate Hub",
            "✅ Verify: New product link appears automatically",
            "Go to new product detail page",
            "✅ Verify: Affiliate badge displayed",
            "✅ Verify: Share button includes affiliate link"
          ],
          expectedResult: "New items added to program instantly get affiliate links for all approved affiliates"
        }
      ]
    },
    {
      title: "💰 PHASE 7: Payout & Financial Flows",
      key: "phase7",
      priority: "medium",
      tests: [
        {
          name: "Affiliate Earnings Tracking",
          steps: [
            "As affiliate, go to 'Affiliate Hub'",
            "Check earnings summary card",
            "✅ Verify: Total, Pending, Paid earnings display",
            "✅ Verify: Breakdown by program shows",
            "Click 'Request Payout' button",
            "Submit payout request",
            "✅ Verify: Request created with status 'pending'"
          ],
          expectedResult: "Earnings tracked accurately across all programs"
        },
        {
          name: "Admin Payout Processing",
          steps: [
            "Login as admin",
            "Go to 'Payout Management'",
            "See pending payout requests",
            "Review affiliate earnings",
            "Approve payout",
            "✅ Verify: Payout status changes to 'completed'",
            "✅ Verify: Affiliate's paid_earnings_cents updated",
            "✅ Verify: pending_earnings_cents reduced"
          ],
          expectedResult: "Payout workflow completes with accurate balance updates"
        }
      ]
    },
    {
      title: "🔒 PHASE 8: Security & Edge Cases",
      key: "phase8",
      priority: "medium",
      tests: [
        {
          name: "Non-Affiliate Users",
          steps: [
            "Login as regular user (not affiliate)",
            "Visit product with affiliate program",
            "✅ Verify: Share button shows 'Share' (not 'Share & Earn')",
            "✅ Verify: Can see 'Become Affiliate' CTA",
            "Click 'Become Affiliate' button",
            "✅ Verify: Redirected to affiliate registration"
          ],
          expectedResult: "Non-affiliates see standard sharing without commission info"
        },
        {
          name: "Self-Referral Prevention",
          steps: [
            "As affiliate, get your own affiliate link",
            "Try to purchase product using your own link",
            "✅ Verify: Purchase works but no self-commission",
            "Or system prevents self-referral entirely"
          ],
          expectedResult: "Cannot earn commission from own purchases"
        },
        {
          name: "Expired/Invalid Links",
          steps: [
            "Seller pauses program",
            "Try using affiliate link for paused program",
            "✅ Verify: Purchase still works but no commission",
            "Seller deletes affiliate link",
            "Try using deleted link",
            "✅ Verify: Redirects to product without commission"
          ],
          expectedResult: "Graceful handling of inactive affiliate links"
        }
      ]
    },
    {
      title: "📧 PHASE 9: Notifications & Communication",
      key: "phase9",
      priority: "medium",
      tests: [
        {
          name: "Affiliate Application Notifications",
          steps: [
            "Submit new affiliate application",
            "✅ Verify: Seller receives notification",
            "Seller approves application",
            "✅ Verify: Affiliate receives approval email + in-app notification",
            "Check notification bell icon",
            "✅ Verify: Unread count updates"
          ],
          expectedResult: "All parties notified at each workflow step"
        },
        {
          name: "Order Notifications",
          steps: [
            "Complete purchase via affiliate link",
            "✅ Verify: Seller receives order notification",
            "✅ Verify: Buyer receives order confirmation",
            "✅ Verify: Affiliate receives commission notification",
            "Check email inboxes (if available)",
            "Check in-app notifications"
          ],
          expectedResult: "Comprehensive notifications for all order events"
        }
      ]
    },
    {
      title: "🚀 PHASE 10: End-to-End Complete Flow",
      key: "phase10",
      priority: "critical",
      tests: [
        {
          name: "Complete Affiliate Marketing Journey",
          steps: [
            "1️⃣ NEW AFFILIATE: Register as affiliate and get approved",
            "2️⃣ APPLY TO PROGRAM: Apply to 'Premium Electronics' program",
            "3️⃣ SELLER APPROVAL: Seller reviews and approves application",
            "4️⃣ LINK GENERATION: Verify links auto-created for all program items",
            "5️⃣ GET LINK: Affiliate copies link from Affiliate Hub",
            "6️⃣ SHARE: Affiliate shares link on social media/blog",
            "7️⃣ CUSTOMER CLICK: Customer clicks affiliate link (track in new session)",
            "8️⃣ PURCHASE: Customer completes purchase",
            "9️⃣ COMMISSION: Verify commission recorded correctly",
            "🔟 EARNINGS: Affiliate sees pending earnings in dashboard",
            "1️⃣1️⃣ PAYOUT: Affiliate requests payout (if threshold met)",
            "1️⃣2️⃣ ADMIN: Admin processes payout",
            "✅ COMPLETE: Verify entire flow success"
          ],
          expectedResult: "Complete end-to-end flow works seamlessly from registration to payout"
        }
      ]
    }
  ];

  const TestSection = ({ section }) => {
    const isExpanded = expandedSections[section.key];

    return (
      <Card className="border-2 hover:shadow-lg transition-all">
        <CardHeader
          className="cursor-pointer hover:bg-slate-50"
          onClick={() => toggleSection(section.key)}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {isExpanded ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
              <CardTitle className="text-lg">{section.title}</CardTitle>
            </div>
            <Badge className={
              section.priority === 'critical' ? 'bg-red-100 text-red-700' :
              section.priority === 'high' ? 'bg-orange-100 text-orange-700' :
              'bg-blue-100 text-blue-700'
            }>
              {section.priority}
            </Badge>
          </div>
        </CardHeader>
        {isExpanded && (
          <CardContent className="space-y-6 pt-6">
            {section.tests.map((test, idx) => (
              <div key={idx} className="p-4 bg-slate-50 rounded-lg">
                <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <Circle className="w-4 h-4 text-blue-600" />
                  {test.name}
                </h4>
                <div className="space-y-2 ml-6">
                  {test.steps.map((step, stepIdx) => (
                    <div key={stepIdx} className="flex items-start gap-2">
                      <span className="text-slate-400 text-sm mt-0.5">{stepIdx + 1}.</span>
                      <p className={`text-sm ${step.startsWith('✅') ? 'text-green-700 font-semibold' : 'text-slate-700'}`}>
                        {step}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 p-3 bg-green-50 border-l-4 border-green-500 rounded">
                  <p className="text-sm font-semibold text-green-900">
                    Expected Result: {test.expectedResult}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        )}
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-8 text-white shadow-2xl mb-8">
            <h1 className="text-4xl font-bold mb-3">🧪 Complete Testing Guide</h1>
            <p className="text-indigo-100 text-lg">
              Comprehensive test scenarios for the TodayNews Affiliate Marketing System
            </p>
            <div className="mt-6 grid grid-cols-3 gap-4">
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                <p className="text-3xl font-bold">{testScenarios.length}</p>
                <p className="text-sm text-indigo-100">Test Phases</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                <p className="text-3xl font-bold">
                  {testScenarios.reduce((sum, s) => sum + s.tests.length, 0)}
                </p>
                <p className="text-sm text-indigo-100">Test Scenarios</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                <p className="text-3xl font-bold">
                  {testScenarios.filter(s => s.priority === 'critical').length}
                </p>
                <p className="text-sm text-indigo-100">Critical Tests</p>
              </div>
            </div>
          </div>
        </motion.div>

        <Card className="border-2 border-amber-200 bg-amber-50/50 mb-6">
          <CardContent className="p-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-6 h-6 text-amber-600 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-bold text-amber-900 mb-2">Test Data Pre-loaded:</h3>
                <ul className="space-y-1 text-sm text-amber-800">
                  <li>✅ 3 Products (iPhone, MacBook, Sony Headphones) - all affiliate-enabled</li>
                  <li>✅ 2 Courses (Web Dev, Digital Marketing) - affiliate-enabled</li>
                  <li>✅ 2 Jobs (Full-Stack Dev, UI/UX Designer) - affiliate-enabled</li>
                  <li>✅ 2 Active Affiliate Programs (Electronics 8%, Courses 25%)</li>
                  <li>✅ 2 Approved Affiliate Accounts (Alex, Sarah)</li>
                  <li>✅ 5 Pre-generated Affiliate Links</li>
                </ul>
                <p className="mt-3 text-xs text-amber-700">
                  💡 Tip: Test with different user accounts (seller@test.com, affiliate1@test.com, regular user)
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          {testScenarios.map((section) => (
            <TestSection key={section.key} section={section} />
          ))}
        </div>

        <Card className="border-2 border-green-200 bg-green-50/50 mt-8">
          <CardContent className="p-6">
            <div className="flex items-start gap-3">
              <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-bold text-green-900 mb-2">Testing Success Criteria:</h3>
                <ul className="space-y-2 text-sm text-green-800">
                  <li>✅ All affiliate links generate correctly when affiliates are approved</li>
                  <li>✅ Affiliate badges display on all eligible items (products, courses, jobs)</li>
                  <li>✅ Share button includes affiliate tracking codes for affiliates</li>
                  <li>✅ Clicks tracked and recorded in real-time</li>
                  <li>✅ Purchases via affiliate links record commissions correctly</li>
                  <li>✅ Earnings calculations are mathematically accurate</li>
                  <li>✅ New items added to programs auto-generate links for existing affiliates</li>
                  <li>✅ Notifications sent at all key workflow steps</li>
                  <li>✅ Admin approval workflow functions properly</li>
                  <li>✅ Payout processing updates balances correctly</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="mt-8 p-6 bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl text-white">
          <h3 className="text-2xl font-bold mb-3">🎯 Quick Test Commands</h3>
          <div className="space-y-2 text-sm font-mono bg-black/20 p-4 rounded-lg">
            <p>// As Seller: Check if products linked to program</p>
            <p>// As Affiliate: Verify links in Affiliate Hub and My Links section</p>
            <p>// As Customer: Use affiliate link, complete purchase, check commission</p>
            <p>// As Admin: Review programs, process payouts</p>
          </div>
        </div>
      </div>
    </div>
  );
}