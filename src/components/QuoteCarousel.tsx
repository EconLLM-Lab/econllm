import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Quote } from "lucide-react";

interface QuoteData {
  text: string;
  author: string;
}

const quotes: QuoteData[] = [
  {
    text: "Research is seeing what everybody else has seen and thinking what nobody else has thought.",
    author: "Albert Szent-Gyorgyi"
  },
  {
    text: "The measure of intelligence is the ability to change.",
    author: "Albert Einstein"
  },
  {
    text: "In God we trust. All others must bring data.",
    author: "W. Edwards Deming"
  },
  {
    text: "The goal is to turn data into information, and information into insight.",
    author: "Carly Fiorina"
  },
  {
    text: "Without data, you're just another person with an opinion.",
    author: "W. Edwards Deming"
  },
  {
    text: "The greatest value of a picture is when it forces us to notice what we never expected to see.",
    author: "John Tukey"
  }
];

const QuoteCarousel = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const nextQuote = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % quotes.length);
  }, []);

  useEffect(() => {
    if (isPaused) return;

    const interval = setInterval(nextQuote, 5000);
    return () => clearInterval(interval);
  }, [isPaused, nextQuote]);

  return (
    <div
      className="relative overflow-hidden glass-card p-8 md:p-10"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Decorative gradient border */}
      <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-primary/20 via-purple-500/20 to-primary/20 opacity-50" />
      
      {/* Glass content container */}
      <div className="relative z-10">
        <Quote className="h-8 w-8 text-primary/40 mb-4" />
        
        <div className="relative h-32 md:h-24 flex items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
              className="absolute inset-0 flex flex-col items-center justify-center text-center"
            >
              <p className="text-lg md:text-xl text-foreground/80 italic mb-3">
                "{quotes[currentIndex].text}"
              </p>
              <p className="text-sm font-medium text-primary">
                — {quotes[currentIndex].author}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Indicator dots */}
        <div className="flex justify-center gap-2 mt-6">
          {quotes.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentIndex(index)}
              className={`w-2 h-2 rounded-full transition-all duration-300 ${
                index === currentIndex
                  ? "bg-primary w-6"
                  : "bg-primary/30 hover:bg-primary/50"
              }`}
              aria-label={`Go to quote ${index + 1}`}
            />
          ))}
        </div>

        {/* Pause indicator */}
        <AnimatePresence>
          {isPaused && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute top-4 right-4 text-xs text-muted-foreground"
            >
              Paused
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default QuoteCarousel;
