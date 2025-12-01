import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { X, ExternalLink, Calendar } from "lucide-react";
import { format } from "date-fns";

export default function PortfolioGallery({ portfolioItems = [] }) {
  const [selectedItem, setSelectedItem] = useState(null);

  if (portfolioItems.length === 0) {
    return (
      <div className="text-center py-12 text-slate-600">
        <p>No portfolio items yet</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {portfolioItems.map((item, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.1 }}
          >
            <Card 
              className="cursor-pointer hover:shadow-xl transition-all duration-300 border-2"
              onClick={() => setSelectedItem(item)}
            >
              <CardContent className="p-0">
                {item.media_urls && item.media_urls[0] && (
                  <div className="relative h-48 overflow-hidden rounded-t-xl">
                    <img 
                      src={item.media_urls[0]} 
                      alt={item.title}
                      className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <h3 className="absolute bottom-3 left-3 right-3 text-white font-bold text-lg">
                      {item.title}
                    </h3>
                  </div>
                )}
                
                <div className="p-4 space-y-3">
                  {!item.media_urls?.[0] && (
                    <h3 className="font-bold text-lg text-slate-900">{item.title}</h3>
                  )}
                  
                  <p className="text-sm text-slate-600 line-clamp-2">
                    {item.description}
                  </p>

                  {item.tags && item.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {item.tags.slice(0, 3).map((tag, tagIdx) => (
                        <Badge key={tagIdx} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {item.completed_date && (
                    <div className="flex items-center gap-1 text-xs text-slate-500">
                      <Calendar className="w-3 h-3" />
                      {format(new Date(item.completed_date), 'MMM yyyy')}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Full View Modal */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
            onClick={() => setSelectedItem(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-white border-b p-4 flex items-center justify-between">
                <h2 className="text-2xl font-bold text-slate-900">{selectedItem.title}</h2>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSelectedItem(null)}
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>

              <div className="p-6 space-y-6">
                {/* Media Gallery */}
                {selectedItem.media_urls && selectedItem.media_urls.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {selectedItem.media_urls.map((url, idx) => (
                      <img
                        key={idx}
                        src={url}
                        alt={`${selectedItem.title} ${idx + 1}`}
                        className="w-full rounded-xl"
                      />
                    ))}
                  </div>
                )}

                {/* Description */}
                <div>
                  <h3 className="font-semibold text-slate-900 mb-2">Description</h3>
                  <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                    {selectedItem.description}
                  </p>
                </div>

                {/* Tags */}
                {selectedItem.tags && selectedItem.tags.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-slate-900 mb-2">Technologies</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedItem.tags.map((tag, idx) => (
                        <Badge key={idx} className="bg-indigo-100 text-indigo-700">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Link */}
                {selectedItem.link && (
                  <div>
                    <a
                      href={selectedItem.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-indigo-600 hover:underline"
                    >
                      <ExternalLink className="w-4 h-4" />
                      View Live Project
                    </a>
                  </div>
                )}

                {/* Date */}
                {selectedItem.completed_date && (
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Calendar className="w-4 h-4" />
                    Completed: {format(new Date(selectedItem.completed_date), 'MMMM yyyy')}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}