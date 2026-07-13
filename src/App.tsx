import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/admin/ProtectedRoute";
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
const AdminLogin = lazy(() => import("./pages/admin/Login"));
const ForgotPassword = lazy(() => import("./pages/admin/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/admin/ResetPassword"));
const AdminDashboard = lazy(() => import("./pages/admin/Index"));
const TeamAdmin = lazy(() => import("./pages/admin/TeamAdmin"));
const ResearchAdmin = lazy(() => import("./pages/admin/ResearchAdmin"));
const WorkshopsAdmin = lazy(() => import("./pages/admin/WorkshopsAdmin"));
const SubmissionsAdmin = lazy(() => import("./pages/admin/SubmissionsAdmin"));
const AffiliateLabsAdmin = lazy(() => import("./pages/admin/AffiliateLabsAdmin"));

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
        <AuthProvider>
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
              
              
              {/* Admin routes */}
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin/forgot-password" element={<ForgotPassword />} />
              <Route path="/admin/reset-password" element={<ResetPassword />} />
              <Route path="/admin" element={
                <ProtectedRoute><AdminDashboard /></ProtectedRoute>
              } />
              <Route path="/admin/team" element={
                <ProtectedRoute><TeamAdmin /></ProtectedRoute>
              } />
              <Route path="/admin/research" element={
                <ProtectedRoute><ResearchAdmin /></ProtectedRoute>
              } />
              <Route path="/admin/workshops" element={
                <ProtectedRoute><WorkshopsAdmin /></ProtectedRoute>
              } />
              <Route path="/admin/submissions" element={
                <ProtectedRoute><SubmissionsAdmin /></ProtectedRoute>
              } />
              <Route path="/admin/affiliate-labs" element={
                <ProtectedRoute><AffiliateLabsAdmin /></ProtectedRoute>
              } />
              
              {/* Catch-all */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
