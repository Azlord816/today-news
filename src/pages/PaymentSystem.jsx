import React, { useState } from "react";
import { motion } from "framer-motion";
import { CreditCard, QrCode, Shield, Zap, Check, Globe } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import PaymentModal from "../components/shared/PaymentModal";

const features = [
  {
    icon: CreditCard,
    title: "Card Payments",
    description: "Accept all major credit and debit cards securely"
  },
  {
    icon: QrCode,
    title: "QR Code Payments",
    description: "Quick and contactless mobile payments"
  },
  {
    icon: Shield,
    title: "Secure & Encrypted",
    description: "Bank-level security for all transactions"
  },
  {
    icon: Zap,
    title: "Instant Processing",
    description: "Payments processed in real-time"
  }
];

const paymentMethods = [
  {
    name: "Credit/Debit Card",
    icon: CreditCard,
    color: "from-blue-500 to-indigo-600",
    features: ["Visa", "Mastercard", "AmEx", "Discover"]
  },
  {
    name: "QR Code",
    icon: QrCode,
    color: "from-purple-500 to-pink-600",
    features: ["Scan to pay", "Mobile banking", "Digital wallets", "Instant confirmation"]
  }
];

export default function PaymentSystem() {
  const [showDemo, setShowDemo] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50 to-emerald-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl flex items-center justify-center shadow-lg">
              <CreditCard className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent">
                Payment System
              </h1>
              <p className="text-slate-600 mt-1">Secure, fast, and flexible payment processing</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-8"
        >
          <Card className="border-0 shadow-2xl bg-gradient-to-br from-green-600 via-emerald-600 to-teal-600 text-white overflow-hidden">
            <CardContent className="p-8 md:p-12 relative">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-32 translate-x-32" />
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full translate-y-24 -translate-x-24" />
              
              <div className="relative z-10">
                <h2 className="text-3xl md:text-4xl font-bold mb-4">
                  Seamless Payment Experience
                </h2>
                <p className="text-white/90 text-lg mb-8 max-w-2xl">
                  Accept payments for products, courses, and services with our integrated payment system. 
                  Support for cards and QR codes makes checkout fast and convenient.
                </p>
                <Button
                  onClick={() => setShowDemo(true)}
                  size="lg"
                  className="bg-white text-green-600 hover:bg-white/90 font-semibold rounded-xl shadow-lg"
                >
                  Try Payment Demo
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {paymentMethods.map((method, index) => (
            <motion.div
              key={method.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm hover:shadow-2xl transition-all duration-300 h-full">
                <CardContent className="p-6">
                  <div className={`w-16 h-16 bg-gradient-to-br ${method.color} rounded-2xl flex items-center justify-center shadow-lg mb-4`}>
                    <method.icon className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-4">{method.name}</h3>
                  <div className="space-y-2">
                    {method.features.map((feature, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-sm text-slate-700">
                        <Check className="w-4 h-4 text-green-600" />
                        {feature}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + index * 0.1 }}
            >
              <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm hover:shadow-xl transition-all duration-300 h-full">
                <CardContent className="p-6 text-center">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-100 to-emerald-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                    <feature.icon className="w-6 h-6 text-green-600" />
                  </div>
                  <h3 className="font-bold text-slate-900 mb-2">{feature.title}</h3>
                  <p className="text-slate-600 text-sm">{feature.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm p-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-4">How Payments Work</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-12 h-12 bg-gradient-to-br from-green-100 to-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-xl font-bold text-green-600">1</span>
              </div>
              <h3 className="font-semibold text-slate-900 mb-2">Select Payment Method</h3>
              <p className="text-sm text-slate-600">Choose between card payment or QR code</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-gradient-to-br from-green-100 to-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-xl font-bold text-green-600">2</span>
              </div>
              <h3 className="font-semibold text-slate-900 mb-2">Enter Details</h3>
              <p className="text-sm text-slate-600">Provide payment information securely</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-gradient-to-br from-green-100 to-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-xl font-bold text-green-600">3</span>
              </div>
              <h3 className="font-semibold text-slate-900 mb-2">Instant Confirmation</h3>
              <p className="text-sm text-slate-600">Get immediate payment confirmation</p>
            </div>
          </div>
        </Card>

        {showDemo && (
          <PaymentModal
            isOpen={showDemo}
            onClose={() => setShowDemo(false)}
            amount={99.99}
            currency="USD"
            itemName="Demo Payment"
            itemType="demo"
            onSuccess={() => {
              alert("Demo payment successful!");
              setShowDemo(false);
            }}
          />
        )}
      </div>
    </div>
  );
}