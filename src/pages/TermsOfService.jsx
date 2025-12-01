import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Shield, CreditCard, Users, AlertTriangle, Scale } from "lucide-react";

export default function TermsOfService() {
  const sections = [
    {
      icon: Users,
      title: "1. Acceptance of Terms",
      content: `By accessing and using TodayNews ("the Platform"), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our services.

The Platform provides a marketplace for products, courses, jobs, and articles. Users can participate as buyers, sellers, instructors, employers, or content creators.`
    },
    {
      icon: Shield,
      title: "2. User Accounts",
      content: `• You must be at least 18 years old to create an account
• You are responsible for maintaining the security of your account credentials
• You must provide accurate and complete information during registration
• One person may not maintain multiple accounts
• We reserve the right to suspend or terminate accounts that violate these terms`
    },
    {
      icon: CreditCard,
      title: "3. Payments & Transactions",
      content: `• All payments are processed through secure third-party payment providers
• Sellers receive payments after order fulfillment and buyer confirmation
• Platform fees are deducted from seller earnings as specified in your seller agreement
• Refunds are subject to our Refund Policy and seller approval
• Escrow protection is provided for eligible transactions`
    },
    {
      icon: FileText,
      title: "4. Content Guidelines",
      content: `Users agree not to post content that:
• Is illegal, harmful, or violates others' rights
• Contains false or misleading information
• Infringes on intellectual property rights
• Contains malware or harmful code
• Promotes discrimination or hate speech

All content is subject to admin approval before publication.`
    },
    {
      icon: Scale,
      title: "5. Seller & Affiliate Obligations",
      content: `Sellers must:
• Provide accurate product/service descriptions
• Fulfill orders within stated timeframes
• Respond to customer inquiries promptly
• Comply with all applicable laws and regulations

Affiliates must:
• Disclose affiliate relationships in promotions
• Not use deceptive marketing practices
• Comply with platform commission structures`
    },
    {
      icon: AlertTriangle,
      title: "6. Limitation of Liability",
      content: `• The Platform acts as an intermediary and is not responsible for the quality of products/services
• We do not guarantee the accuracy of user-generated content
• Maximum liability is limited to fees paid to the Platform
• We are not liable for indirect, incidental, or consequential damages`
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <FileText className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2">Terms of Service</h1>
          <p className="text-slate-600">Last updated: November 29, 2025</p>
        </div>

        <div className="space-y-6">
          {sections.map((section, idx) => (
            <Card key={idx} className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-xl">
                  <div className="w-10 h-10 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-xl flex items-center justify-center">
                    <section.icon className="w-5 h-5 text-indigo-600" />
                  </div>
                  {section.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-700 whitespace-pre-line leading-relaxed">
                  {section.content}
                </p>
              </CardContent>
            </Card>
          ))}

          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-xl">7. Changes to Terms</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-700 leading-relaxed">
                We reserve the right to modify these terms at any time. Users will be notified of significant changes via email or platform notification. Continued use of the Platform after changes constitutes acceptance of the new terms.
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-xl">8. Contact Information</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-700 leading-relaxed">
                For questions about these Terms of Service, please contact us through the Platform's messaging system or reach out to our support team.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}