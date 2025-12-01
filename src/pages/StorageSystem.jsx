import React, { useState } from "react";
import { motion } from "framer-motion";
import { HardDrive, Upload, Download, Image, Video, FileText, Zap, Shield, Cloud, CheckCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { UploadFile } from "@/api/integrations";

export default function StorageSystem() {
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setIsUploading(true);
    try {
      const uploadPromises = files.map(file => 
        UploadFile({ file }).then(result => ({
          name: file.name,
          size: file.size,
          type: file.type,
          url: result.file_url
        }))
      );
      const results = await Promise.all(uploadPromises);
      setUploadedFiles([...uploadedFiles, ...results]);
      alert("Files uploaded successfully!");
    } catch (error) {
      console.error("Upload error:", error);
      alert("Failed to upload files");
    }
    setIsUploading(false);
  };

  const features = [
    {
      title: "Fast Upload",
      icon: Upload,
      gradient: "from-blue-500 to-indigo-600",
      description: "Instant file uploads with progress tracking",
      features: [
        "Multi-file upload",
        "Drag & drop support",
        "Progress indicators",
        "Upload resumability",
        "Automatic compression",
        "Format conversion"
      ]
    },
    {
      title: "Secure Storage",
      icon: Shield,
      gradient: "from-emerald-500 to-teal-600",
      description: "Enterprise-grade security for your files",
      features: [
        "Encrypted storage",
        "Access control",
        "Signed URLs",
        "Private/Public buckets",
        "Audit logs",
        "Backup & recovery"
      ]
    },
    {
      title: "Cloud CDN",
      icon: Cloud,
      gradient: "from-purple-500 to-fuchsia-600",
      description: "Global content delivery network",
      features: [
        "Fast global delivery",
        "Edge caching",
        "Auto-optimization",
        "Lazy loading",
        "WebP conversion",
        "Responsive images"
      ]
    },
    {
      title: "Smart Processing",
      icon: Zap,
      gradient: "from-amber-500 to-orange-600",
      description: "Automatic file processing and optimization",
      features: [
        "Image resizing",
        "Video transcoding",
        "Thumbnail generation",
        "Format conversion",
        "Metadata extraction",
        "AI-powered tagging"
      ]
    }
  ];

  const fileTypes = [
    {
      name: "Images",
      icon: Image,
      color: "from-pink-500 to-rose-600",
      formats: ["JPG", "PNG", "GIF", "WebP", "SVG"]
    },
    {
      name: "Videos",
      icon: Video,
      color: "from-purple-500 to-indigo-600",
      formats: ["MP4", "WebM", "MOV", "AVI"]
    },
    {
      name: "Documents",
      icon: FileText,
      color: "from-blue-500 to-cyan-600",
      formats: ["PDF", "DOC", "XLS", "PPT", "TXT"]
    }
  ];

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-600 via-pink-600 to-rose-500 rounded-2xl flex items-center justify-center shadow-lg">
              <HardDrive className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent">
                Storage System
              </h1>
              <p className="text-slate-600 mt-1">Seamless file management across your app</p>
            </div>
          </div>
        </motion.div>

        {/* Live Demo */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-8"
        >
          <Card className="border-0 shadow-2xl bg-gradient-to-br from-purple-500 via-pink-500 to-rose-500 text-white overflow-hidden">
            <CardContent className="p-8 md:p-12">
              <h2 className="text-3xl font-bold mb-4">Try It Now</h2>
              <p className="text-white/90 mb-6">Upload files and see the storage system in action</p>
              
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 mb-6">
                <input
                  type="file"
                  id="file-upload-demo"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <label htmlFor="file-upload-demo" className="cursor-pointer">
                  <div className="flex flex-col items-center gap-3 py-8">
                    <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center">
                      {isUploading ? (
                        <div className="w-8 h-8 border-4 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <Upload className="w-10 h-10 text-white" />
                      )}
                    </div>
                    <p className="text-lg font-semibold">
                      {isUploading ? "Uploading..." : "Click to upload files"}
                    </p>
                    <p className="text-sm text-white/80">
                      Supports images, videos, documents and more
                    </p>
                  </div>
                </label>
              </div>

              {uploadedFiles.length > 0 && (
                <div className="space-y-2">
                  <p className="font-semibold mb-3">Uploaded Files:</p>
                  {uploadedFiles.map((file, index) => (
                    <div key={index} className="bg-white/10 backdrop-blur-sm rounded-xl p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <CheckCircle className="w-5 h-5 text-emerald-300" />
                        <div>
                          <p className="font-medium">{file.name}</p>
                          <p className="text-xs text-white/70">{formatFileSize(file.size)}</p>
                        </div>
                      </div>
                      <a href={file.url} target="_blank" rel="noopener noreferrer">
                        <Button variant="outline" size="sm" className="text-white border-white/30 hover:bg-white/20">
                          <Download className="w-4 h-4 mr-2" />
                          View
                        </Button>
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="border-0 shadow-xl bg-white h-full">
                <CardHeader>
                  <div className={`w-16 h-16 bg-gradient-to-br ${feature.gradient} rounded-2xl flex items-center justify-center mb-4`}>
                    <feature.icon className="w-8 h-8 text-white" />
                  </div>
                  <CardTitle className="text-xl">{feature.title}</CardTitle>
                  <p className="text-slate-600 text-sm">{feature.description}</p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {feature.features.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-sm text-slate-700">
                        <div className={`w-1.5 h-1.5 rounded-full bg-gradient-to-r ${feature.gradient}`} />
                        {item}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Supported File Types */}
        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm p-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-6">Supported File Types</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {fileTypes.map((type, index) => (
              <motion.div
                key={type.name}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.4 + index * 0.1 }}
                className={`relative p-6 rounded-2xl bg-gradient-to-br ${type.color} text-white`}
              >
                <type.icon className="w-12 h-12 mb-4" />
                <h3 className="text-xl font-bold mb-3">{type.name}</h3>
                <div className="flex flex-wrap gap-2">
                  {type.formats.map(format => (
                    <Badge key={format} className="bg-white/20 text-white border-0">
                      {format}
                    </Badge>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </Card>

        {/* Integration Guide */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-8"
        >
          <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm p-8">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">How It Works Across the App</h2>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-xl font-bold text-indigo-600">1</span>
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">Upload</h3>
                <p className="text-sm text-slate-600">Users upload files through product forms, profile pages, or content creation</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-xl font-bold text-indigo-600">2</span>
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">Process</h3>
                <p className="text-sm text-slate-600">Files are automatically optimized, compressed, and stored securely</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-xl font-bold text-indigo-600">3</span>
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">Deliver</h3>
                <p className="text-sm text-slate-600">Files are served via CDN for fast, global access across the app</p>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}