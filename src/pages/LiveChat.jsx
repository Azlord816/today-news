import React, { useState } from "react";
import { motion } from "framer-motion";
import { MessageSquare, Users, Zap, Shield, Globe } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import LiveChatModal from "../components/shared/LiveChatModal";

const features = [
  {
    icon: Zap,
    title: "Real-time Messaging",
    description: "Instant communication with sellers, instructors, or employers"
  },
  {
    icon: Users,
    title: "Group Discussions",
    description: "Join conversations with other interested users"
  },
  {
    icon: Shield,
    title: "Secure & Private",
    description: "Your conversations are protected and encrypted"
  },
  {
    icon: Globe,
    title: "Always Available",
    description: "Chat anytime, anywhere from any device"
  }
];

export default function LiveChat() {
  const [showDemo, setShowDemo] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-fuchsia-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-fuchsia-600 rounded-2xl flex items-center justify-center shadow-lg">
              <MessageSquare className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent">
                Live Chat System
              </h1>
              <p className="text-slate-600 mt-1">Connect and communicate in real-time</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-8"
        >
          <Card className="border-0 shadow-2xl bg-gradient-to-br from-purple-600 via-fuchsia-600 to-pink-600 text-white overflow-hidden">
            <CardContent className="p-8 md:p-12 relative">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-32 translate-x-32" />
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full translate-y-24 -translate-x-24" />
              
              <div className="relative z-10">
                <h2 className="text-3xl md:text-4xl font-bold mb-4">
                  Chat with Anyone, Anytime
                </h2>
                <p className="text-white/90 text-lg mb-8 max-w-2xl">
                  Our live chat feature lets you connect instantly with product sellers, course instructors, 
                  or job recruiters. Ask questions, get details, and make informed decisions.
                </p>
                <Button
                  onClick={() => setShowDemo(true)}
                  size="lg"
                  className="bg-white text-purple-600 hover:bg-white/90 font-semibold rounded-xl shadow-lg"
                >
                  Try Live Demo
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm hover:shadow-xl transition-all duration-300">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-100 to-fuchsia-100 rounded-xl flex items-center justify-center flex-shrink-0">
                      <feature.icon className="w-6 h-6 text-purple-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg text-slate-900 mb-2">{feature.title}</h3>
                      <p className="text-slate-600 text-sm">{feature.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm p-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-4">Where to Find Live Chat</h2>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                <span className="text-xs font-bold text-purple-600">1</span>
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 mb-1">Product Pages</h3>
                <p className="text-sm text-slate-600">Click the chat icon on any product detail page to ask the seller questions</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                <span className="text-xs font-bold text-purple-600">2</span>
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 mb-1">Course Pages</h3>
                <p className="text-sm text-slate-600">Connect with instructors and other students about course content</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                <span className="text-xs font-bold text-purple-600">3</span>
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 mb-1">Job Listings</h3>
                <p className="text-sm text-slate-600">Chat with recruiters before applying to clarify job requirements</p>
              </div>
            </div>
          </div>
        </Card>

        {showDemo && (
          <LiveChatModal
            isOpen={showDemo}
            onClose={() => setShowDemo(false)}
            itemId="demo-item"
            itemType="demo"
            itemTitle="Live Chat Demo"
          />
        )}
      </div>
    </div>
  );
}