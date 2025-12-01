import React, { useState } from "react";
import { motion } from "framer-motion";
import { Package } from "lucide-react";

export default function ImageGallery({ images, productName }) {
  const [selectedImage, setSelectedImage] = useState(0);

  if (!images || images.length === 0) {
    return (
      <div className="w-full h-96 bg-gradient-to-br from-slate-100 to-slate-200 rounded-2xl flex items-center justify-center">
        <Package className="w-24 h-24 text-slate-400" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Main Image */}
      <motion.div
        key={selectedImage}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="relative h-96 overflow-hidden rounded-2xl bg-slate-100"
      >
        <img
          src={images[selectedImage]}
          alt={`${productName} - ${selectedImage + 1}`}
          className="w-full h-full object-cover"
        />
      </motion.div>

      {/* Thumbnails */}
      {images.length > 1 && (
        <div className="grid grid-cols-4 gap-4">
          {images.map((image, idx) => (
            <button
              key={idx}
              onClick={() => setSelectedImage(idx)}
              className={`relative h-24 overflow-hidden rounded-xl transition-all duration-300 ${
                selectedImage === idx
                  ? 'ring-4 ring-pink-600 scale-105'
                  : 'hover:scale-105 opacity-70 hover:opacity-100'
              }`}
            >
              <img
                src={image}
                alt={`${productName} thumbnail ${idx + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}