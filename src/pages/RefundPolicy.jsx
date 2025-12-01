import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RotateCcw, Clock, CheckCircle, XCircle, AlertTriangle, HelpCircle } from "lucide-react";

export default function RefundPolicy() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <RotateCcw className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2">Refund Policy</h1>
          <p className="text-slate-600">Last updated: November 29, 2025</p>
        </div>

        <Card className="border-0 shadow-lg bg-gradient-to-r from-amber-50 to-orange-50 mb-6">
          <CardContent className="p-6">
            <p className="text-slate-700 leading-relaxed">
              We want you to be satisfied with your purchases on TodayNews. This policy outlines when and how refunds are processed for different types of transactions.
            </p>
          </CardContent>
        </Card>

        <div className="space-y-6">
          {/* Physical Products */}
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-xl">
                <div className="w-10 h-10 bg-gradient-to-br from-pink-100 to-rose-100 rounded-xl flex items-center justify-center">
                  <Clock className="w-5 h-5 text-pink-600" />
                </div>
                Physical Products
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-4 bg-green-50 rounded-xl">
                  <h4 className="font-semibold text-green-800 flex items-center gap-2 mb-2">
                    <CheckCircle className="w-4 h-4" /> Eligible for Refund
                  </h4>
                  <ul className="text-sm text-green-700 space-y-1">
                    <li>• Item not received within delivery window</li>
                    <li>• Item significantly different from description</li>
                    <li>• Item arrived damaged or defective</li>
                    <li>• Wrong item delivered</li>
                  </ul>
                </div>
                <div className="p-4 bg-red-50 rounded-xl">
                  <h4 className="font-semibold text-red-800 flex items-center gap-2 mb-2">
                    <XCircle className="w-4 h-4" /> Not Eligible
                  </h4>
                  <ul className="text-sm text-red-700 space-y-1">
                    <li>• Buyer's remorse / change of mind</li>
                    <li>• Item used or altered</li>
                    <li>• Request made after 14 days of delivery</li>
                    <li>• Items marked as "Final Sale"</li>
                  </ul>
                </div>
              </div>
              <p className="text-slate-600 text-sm">
                <strong>Timeline:</strong> Refund requests must be submitted within 14 days of delivery confirmation.
              </p>
            </CardContent>
          </Card>

          {/* Digital Courses */}
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-xl">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-xl flex items-center justify-center">
                  <Clock className="w-5 h-5 text-blue-600" />
                </div>
                Digital Courses
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-4 bg-green-50 rounded-xl">
                  <h4 className="font-semibold text-green-800 flex items-center gap-2 mb-2">
                    <CheckCircle className="w-4 h-4" /> Eligible for Refund
                  </h4>
                  <ul className="text-sm text-green-700 space-y-1">
                    <li>• Request within 7 days of purchase</li>
                    <li>• Less than 25% of course completed</li>
                    <li>• Technical issues preventing access</li>
                    <li>• Course content significantly misrepresented</li>
                  </ul>
                </div>
                <div className="p-4 bg-red-50 rounded-xl">
                  <h4 className="font-semibold text-red-800 flex items-center gap-2 mb-2">
                    <XCircle className="w-4 h-4" /> Not Eligible
                  </h4>
                  <ul className="text-sm text-red-700 space-y-1">
                    <li>• More than 25% course completion</li>
                    <li>• Request after 7-day window</li>
                    <li>• Downloadable materials accessed</li>
                    <li>• Certificate already issued</li>
                  </ul>
                </div>
              </div>
              <p className="text-slate-600 text-sm">
                <strong>Timeline:</strong> Refund requests must be submitted within 7 days of purchase.
              </p>
            </CardContent>
          </Card>

          {/* Freelance Jobs */}
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-xl">
                <div className="w-10 h-10 bg-gradient-to-br from-green-100 to-emerald-100 rounded-xl flex items-center justify-center">
                  <Clock className="w-5 h-5 text-green-600" />
                </div>
                Freelance Jobs & Services
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-slate-700">
                Freelance payments are protected by our escrow system. Refunds are handled through milestone-based releases:
              </p>
              <div className="p-4 bg-amber-50 rounded-xl">
                <h4 className="font-semibold text-amber-800 flex items-center gap-2 mb-2">
                  <AlertTriangle className="w-4 h-4" /> Escrow Protection
                </h4>
                <ul className="text-sm text-amber-700 space-y-1">
                  <li>• Funds held in escrow until milestone approval</li>
                  <li>• Client must review deliverables within 7 days</li>
                  <li>• Disputes escalated to admin review</li>
                  <li>• Partial refunds available for incomplete work</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          {/* Refund Process */}
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-xl">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-100 to-violet-100 rounded-xl flex items-center justify-center">
                  <HelpCircle className="w-5 h-5 text-purple-600" />
                </div>
                How to Request a Refund
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3 text-slate-700">
                <li className="flex gap-3">
                  <span className="w-6 h-6 bg-indigo-600 text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">1</span>
                  <span>Go to <strong>My Orders</strong> in your account</span>
                </li>
                <li className="flex gap-3">
                  <span className="w-6 h-6 bg-indigo-600 text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">2</span>
                  <span>Select the order and click <strong>"Request Refund"</strong></span>
                </li>
                <li className="flex gap-3">
                  <span className="w-6 h-6 bg-indigo-600 text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">3</span>
                  <span>Choose a reason and provide details</span>
                </li>
                <li className="flex gap-3">
                  <span className="w-6 h-6 bg-indigo-600 text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">4</span>
                  <span>Seller reviews the request (up to 3 business days)</span>
                </li>
                <li className="flex gap-3">
                  <span className="w-6 h-6 bg-indigo-600 text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">5</span>
                  <span>If approved, refund processed within 5-10 business days</span>
                </li>
              </ol>
            </CardContent>
          </Card>

          {/* Contact */}
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-xl">Questions?</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-700 leading-relaxed">
                If you have questions about our refund policy or need assistance with a refund request, please contact our support team through the Platform's messaging system.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}