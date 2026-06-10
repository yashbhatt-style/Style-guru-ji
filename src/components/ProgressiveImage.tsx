import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";

interface ProgressiveImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  key?: React.Key;
  src: string;
  alt?: string;
  className?: string;
  containerClassName?: string;
}

export default function ProgressiveImage({
  src,
  alt = "",
  className = "",
  containerClassName = "",
  ...props
}: ProgressiveImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [errorOccurred, setErrorOccurred] = useState(false);
  const imgRef = React.useRef<HTMLImageElement>(null);

  // Auto-reset loaded status when the source image URL changes
  useEffect(() => {
    setIsLoaded(false);
    setErrorOccurred(false);
  }, [src]);

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current?.naturalWidth > 0) {
      setIsLoaded(true);
    }
  }, [src, errorOccurred]);

  const fallbackImg = "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1000&auto=format&fit=crop";

  return (
    <div className={`relative overflow-hidden bg-zinc-100 dark:bg-zinc-900 ${containerClassName}`}>
      {/* Visual Placeholder Core - High contrast blur-up + Shimmer pulse */}
      <AnimatePresence mode="popLayout">
        {!isLoaded && !errorOccurred && (
          <motion.div
            key="preloader-placeholder"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: "easeInOut" }}
            className="absolute inset-0 z-10 flex items-center justify-center bg-zinc-100 dark:bg-zinc-950"
          >
            {/* Elegant Shimmer Background */}
            <div className="absolute inset-0 bg-gradient-to-r from-zinc-200 via-zinc-100 to-zinc-200 dark:from-zinc-900 dark:via-zinc-800 dark:to-zinc-900 animate-pulse" />
            <div className="absolute inset-0 backdrop-blur-md bg-white/10 dark:bg-black/10" />
            
            {/* Minimal aesthetic spinning loader */}
            <div className="w-4 h-4 border-2 border-rose-500/20 border-t-rose-500 rounded-full animate-spin relative z-20" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Image Layer */}
      <motion.img
        ref={imgRef}
        src={errorOccurred ? fallbackImg : src}
        alt={alt}
        className={`${className} transition-all duration-500 ease-out ${
          isLoaded ? "opacity-100 blur-0 scale-100" : "opacity-0 blur-md scale-102"
        }`}
        onLoad={() => setIsLoaded(true)}
        onError={() => setErrorOccurred(true)}
        referrerPolicy="no-referrer"
        {...props}
      />
    </div>
  );
}
