import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import Navigation from "./components/Navigation";
import Footer from "./components/Footer";
import Home from "./pages/Index";

// Lazy-loaded routes
const Workshops = lazy(() => import("./pages/Workshops"));
const Research = lazy(() => import("./pages/Research"));
const ResearchPaper = lazy(() => import("./pages/ResearchPaper"));
const Team = lazy(() => import("./pages/Team"));
const Contact = lazy(() => import("./pages/Contact"));
const Press = lazy(() => import("./pages/Press"));
const PressItem = lazy(() => import("./pages/PressItem"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient();

const PageFallback = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              {/* Public routes with navigation */}
              <Route path="/" element={
                <div className="min-h-screen bg-white flex flex-col">
                  <Navigation />
                  <div className="flex-1"><Home /></div>
                  <Footer />
                </div>
              } />

              <Route path="/workshops" element={
                <div className="min-h-screen bg-white flex flex-col">
                  <Navigation />
                  <div className="pt-16 flex-1"><Workshops /></div>
                  <Footer />
                </div>
              } />
              <Route path="/research" element={
                <div className="min-h-screen bg-white flex flex-col">
                  <Navigation />
                  <div className="pt-16 flex-1"><Research /></div>
                  <Footer />
                </div>
              } />
              <Route path="/research/:slug" element={
                <div className="min-h-screen bg-white flex flex-col">
                  <Navigation />
                  <div className="pt-16 flex-1"><ResearchPaper /></div>
                  <Footer />
                </div>
              } />
              <Route path="/team" element={
                <div className="min-h-screen bg-white flex flex-col">
                  <Navigation />
                  <div className="pt-16 flex-1"><Team /></div>
                  <Footer />
                </div>
              } />
              <Route path="/contact" element={
                <div className="min-h-screen bg-white flex flex-col">
                  <Navigation />
                  <div className="pt-16 flex-1"><Contact /></div>
                  <Footer />
                </div>
              } />
              <Route path="/press" element={
                <div className="min-h-screen bg-white flex flex-col">
                  <Navigation />
                  <div className="flex-1"><Press /></div>
                  <Footer />
                </div>
              } />
              <Route path="/press/:slug" element={
                <div className="min-h-screen bg-white flex flex-col">
                  <Navigation />
                  <div className="flex-1"><PressItem /></div>
                  <Footer />
                </div>
              } />
              
              

              {/* Catch-all */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
