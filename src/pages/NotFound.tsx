
import { useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import DatabaseStatus from "@/components/DatabaseStatus";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";

const NotFound = () => {
  const location = useLocation();
  const [dbStatus, setDbStatus] = useState<"loading" | "error" | "connected">("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState<boolean>(false);

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
    
    // Check Supabase connection
    checkSupabaseConnection();
  }, [location.pathname]);

  const checkSupabaseConnection = async () => {
    try {
      setDbStatus("loading");
      // Simple query to check if Supabase is responsive
      const { data, error } = await supabase.from('team_members').select('count(*)', { count: 'exact' }).limit(1);
      
      if (error) {
        console.error("Supabase connection error:", error);
        setDbStatus("error");
        setErrorMessage(error.message);
        toast.error("Database connection error", {
          description: error.message,
        });
      } else {
        setDbStatus("connected");
        setErrorMessage(null);
        console.log("Database connection successful:", data);
      }
    } catch (err) {
      console.error("Failed to check Supabase connection:", err);
      setDbStatus("error");
      setErrorMessage(err instanceof Error ? err.message : "Unknown error");
      toast.error("Failed to check database connection");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <Toaster />
      <div className="bg-white shadow-lg rounded-lg p-6 w-full max-w-md">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-red-500 mb-4">404</h1>
          <p className="text-xl text-gray-600 mb-4">Oops! Page not found</p>
          <p className="text-sm text-gray-500 mb-6">
            The requested page <code className="bg-gray-100 px-1 rounded">{location.pathname}</code> does not exist.
          </p>
          
          <div className="space-y-4">
            {dbStatus === "loading" && (
              <div className="text-sm p-2 rounded bg-blue-50 text-blue-700">
                Checking database connection...
              </div>
            )}
            
            {dbStatus === "error" && (
              <DatabaseStatus onRetry={checkSupabaseConnection} />
            )}
            
            {dbStatus === "connected" && (
              <div className="text-sm p-2 rounded bg-green-50 text-green-700">
                Database connection: OK
              </div>
            )}
            
            <div className="flex flex-col space-y-2">
              <Button 
                onClick={() => window.location.href = "/"}
                className="w-full"
              >
                Return to Home
              </Button>
              
              <Button 
                variant="outline" 
                onClick={() => setShowDetails(!showDetails)}
                className="w-full"
              >
                {showDetails ? "Hide" : "Show"} Debug Info
              </Button>
            </div>
            
            {showDetails && (
              <div className="mt-4 text-left bg-gray-50 p-3 rounded text-xs">
                <h3 className="font-semibold mb-1">Troubleshooting Information:</h3>
                <ul className="list-disc list-inside space-y-1">
                  <li>URL: {window.location.href}</li>
                  <li>Route: {location.pathname}</li>
                  <li>Database Status: {dbStatus}</li>
                  {errorMessage && <li>Error: {errorMessage}</li>}
                  <li>Supabase Project: dszhxybhifpviamyrcxy</li>
                  <li>Browser: {navigator.userAgent}</li>
                </ul>
                <p className="mt-2 text-gray-600">
                  If issues persist, try clearing your browser cache or contacting support.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
