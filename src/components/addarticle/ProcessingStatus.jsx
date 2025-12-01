import React from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, Sparkles } from "lucide-react";

export default function ProcessingStatus({ stage }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="mb-8"
    >
      <Card className="border-0 shadow-2xl bg-gradient-to-br from-indigo-600 via-blue-600 to-cyan-500">
        <CardContent className="p-8">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center">
              <Loader2 className="w-8 h-8 text-white animate-spin" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-5 h-5 text-white" />
                <h3 className="text-xl font-bold text-white">AI Processing</h3>
              </div>
              <p className="text-white/90">{stage}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}