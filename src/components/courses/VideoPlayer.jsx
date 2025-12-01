import React, { useState } from "react";
import { motion } from "framer-motion";
import { Play, ExternalLink, Video as VideoIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function VideoPlayer({ videoUrl, title, type = "intro" }) {
  const [isPlaying, setIsPlaying] = useState(false);

  // Extract video ID and determine platform
  const getEmbedUrl = (url) => {
    if (!url) return null;

    // YouTube
    const youtubeRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const youtubeMatch = url.match(youtubeRegex);
    if (youtubeMatch) {
      return `https://www.youtube.com/embed/${youtubeMatch[1]}?autoplay=1&rel=0`;
    }

    // Vimeo
    const vimeoRegex = /vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/(?:[^\/]*)\/videos\/|album\/(?:\d+)\/video\/|)(\d+)(?:$|\/|\?)/;
    const vimeoMatch = url.match(vimeoRegex);
    if (vimeoMatch) {
      return `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`;
    }

    // Google Meet, Zoom - open in new window
    if (url.includes('meet.google.com') || url.includes('zoom.us')) {
      return 'external';
    }

    return null;
  };

  const embedUrl = getEmbedUrl(videoUrl);
  const isExternalMeeting = embedUrl === 'external';

  if (!videoUrl) {
    return (
      <Card className="relative h-full bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900 rounded-3xl overflow-hidden flex items-center justify-center border-0 shadow-2xl">
        <div className="text-center p-12">
          <div className="w-24 h-24 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <VideoIcon className="w-12 h-12 text-white/60" />
          </div>
          <h3 className="text-2xl font-bold text-white mb-3">No Video Available</h3>
          <p className="text-white/70">
            {type === "intro" ? "Intro video will appear here" : "Live session video will appear here"}
          </p>
        </div>
      </Card>
    );
  }

  if (isExternalMeeting) {
    return (
      <Card className="relative h-full bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 rounded-3xl overflow-hidden flex items-center justify-center border-0 shadow-2xl">
        <div className="text-center p-12">
          <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <VideoIcon className="w-12 h-12 text-white" />
          </div>
          <h3 className="text-2xl font-bold text-white mb-3">{title || "Live Meeting"}</h3>
          <p className="text-white/90 mb-6">Join the live session</p>
          <Button
            onClick={() => window.open(videoUrl, '_blank')}
            size="lg"
            className="bg-white text-purple-600 hover:bg-white/90 shadow-xl h-14 px-8 rounded-xl font-semibold"
          >
            <ExternalLink className="w-5 h-5 mr-2" />
            Join Meeting
          </Button>
        </div>
      </Card>
    );
  }

  if (!isPlaying) {
    return (
      <Card className="relative h-full bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900 rounded-3xl overflow-hidden border-0 shadow-2xl group cursor-pointer">
        <div 
          className="absolute inset-0 flex items-center justify-center"
          onClick={() => setIsPlaying(true)}
        >
          <motion.div
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-2xl group-hover:bg-cyan-500 transition-colors"
          >
            <Play className="w-12 h-12 text-slate-900 ml-2" fill="currentColor" />
          </motion.div>
        </div>
        
        <div className="absolute top-6 left-6">
          <Badge className="bg-red-600 text-white border-0 px-4 py-2 text-sm font-semibold">
            {type === "intro" ? "INTRO VIDEO" : "LIVE SESSION"}
          </Badge>
        </div>

        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-6">
          <h3 className="text-xl font-bold text-white">{title || "Click to Play"}</h3>
        </div>
      </Card>
    );
  }

  return (
    <Card className="relative h-full bg-black rounded-3xl overflow-hidden border-0 shadow-2xl">
      <iframe
        src={embedUrl}
        className="absolute inset-0 w-full h-full"
        frameBorder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        title={title || "Video Player"}
      />
    </Card>
  );
}