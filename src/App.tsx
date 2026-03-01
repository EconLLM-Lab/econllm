import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/admin/ProtectedRoute";
import Navigation from "./components/Navigation";
import Home from "./pages/Index";

import Workshops from "./pages/Workshops";
import Research from "./pages/Research";
import Team from "./pages/Team";
import Contact from "./pages/Contact";
import NotFound from "./pages/NotFound";
import AdminLogin from "./pages/admin/Login";
import ForgotPassword from "./pages/admin/ForgotPassword";
import ResetPassword from "./pages/admin/ResetPassword";
import AdminDashboard from "./pages/admin/Index";
import TeamAdmin from "./pages/admin/TeamAdmin";
import ResearchAdmin from "./pages/admin/ResearchAdmin";
import WorkshopsAdmin from "./pages/admin/WorkshopsAdmin";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            {/* Public routes with navigation */}
            <Route path="/" element={
              <div className="min-h-screen bg-white">
                <Navigation />
                <div className="pt-16"><Home /></div>
              </div>
            } />


            <Route path="/workshops" element={
              <div className="min-h-screen bg-white">
                <Navigation />
                <div className="pt-16"><Workshops /></div>
              </div>
            } />
            <Route path="/research" element={
              <div className="min-h-screen bg-white">
                <Navigation />
                <div className="pt-16"><Research /></div>
              </div>
            } />
            <Route path="/team" element={
              <div className="min-h-screen bg-white">
                <Navigation />
                <div className="pt-16"><Team /></div>
              </div>
            } />
            <Route path="/contact" element={
              <div className="min-h-screen bg-white">
                <Navigation />
                <div className="pt-16"><Contact /></div>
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
            
            {/* Catch-all */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
