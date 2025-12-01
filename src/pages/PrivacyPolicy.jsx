import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield, Eye, Database, Share2, Lock, Settings, Mail } from "lucide-react";

export default function PrivacyPolicy() {
  const sections = [
    {
      icon: Database,
      title: "1. Information We Collect",
      content: `We collect information you provide directly:
• Account information (name, email, phone number)
• Profile data (bio, profile picture, address)
• Payment information (processed by secure third-party providers)
• Content you create (products, courses, articles, job postings)

We automatically collect:
• Device and browser information
• IP address and location data
• Usage patterns and activity logs
• Cookies and similar tracking technologies`
    },
    {
      icon: Eye,
      title: "2. How We Use Your Information",
      content: `We use your information to:
• Provide and improve our services
• Process transactions and payments
• Send order confirmations and updates
• Personalize your experience with recommendations
• Communicate about new features and promotions
• Ensure platform security and prevent fraud
• Comply with legal obligations`
    },
    {
      icon: Share2,
      title: "3. Information Sharing",
      content: `We may share your information with:
• Other users (as necessary for transactions)
• Payment processors (for transaction processing)
• Service providers (hosting, analytics, email)
• Law enforcement (when legally required)

We do NOT:
• Sell your personal information to third parties
• Share your data for advertising purposes without consent`
    },
    {
      icon: Lock,
      title: "4. Data Security",
      content: `We implement security measures including:
• Encryption of sensitive data in transit and at rest
• Regular security audits and monitoring
• Access controls and authentication requirements
• Secure payment processing through certified providers

While we strive to protect your data, no system is 100% secure. Please use strong passwords and protect your account credentials.`
    },
    {
      icon: Settings,
      title: "5. Your Rights & Choices",
      content: `You have the right to:
• Access your personal data
• Correct inaccurate information
• Delete your account and data
• Export your data
• Opt-out of marketing communications
• Restrict processing of your data

To exercise these rights, visit your Profile Settings or contact our support team.`
    },
    {
      icon: Shield,
      title: "6. Cookies & Tracking",
      content: `We use cookies for:
• Essential site functionality
• Remembering your preferences
• Analytics and performance monitoring
• Security and fraud prevention

You can manage cookie preferences through your browser settings. Note that disabling cookies may affect site functionality.`
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-green-600 to-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2">Privacy Policy</h1>
          <p className="text-slate-600">Last updated: November 29, 2025</p>
        </div>

        <Card className="border-0 shadow-lg bg-gradient-to-r from-green-50 to-emerald-50 mb-6">
          <CardContent className="p-6">
            <p className="text-slate-700 leading-relaxed">
              At TodayNews, we are committed to protecting your privacy. This policy explains how we collect, use, and safeguard your personal information when you use our platform.
            </p>
          </CardContent>
        </Card>

        <div className="space-y-6">
          {sections.map((section, idx) => (
            <Card key={idx} className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-xl">
                  <div className="w-10 h-10 bg-gradient-to-br from-green-100 to-emerald-100 rounded-xl flex items-center justify-center">
                    <section.icon className="w-5 h-5 text-green-600" />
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
              <CardTitle className="flex items-center gap-3 text-xl">
                <div className="w-10 h-10 bg-gradient-to-br from-green-100 to-emerald-100 rounded-xl flex items-center justify-center">
                  <Mail className="w-5 h-5 text-green-600" />
                </div>
                7. Contact Us
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-700 leading-relaxed">
                If you have questions about this Privacy Policy or wish to exercise your data rights, please contact us through the Platform's messaging system or submit a Data Subject Request through your account settings.
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-xl">8. Policy Updates</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-700 leading-relaxed">
                We may update this Privacy Policy periodically. We will notify you of significant changes via email or platform notification. The "Last updated" date at the top indicates when this policy was last revised.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}