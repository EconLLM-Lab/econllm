
import { useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

const NotFound = () => {
  const location = useLocation();
  const [dbStatus, setDbStatus] = useState<string>("Checking database connection...");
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
      // Simple query to check if Supabase is responsive
      const { data, error } = await supabase.from('team_members').select('count(*)', { count: 'exact' }).limit(1);
      
      if (error) {
        console.error("Supabase connection error:", error);
        setDbStatus(`Database connection error: ${error.message}`);
      } else {
        setDbStatus("Database connection: OK");
      }
    } catch (err) {
      console.error("Failed to check Supabase connection:", err);
      setDbStatus("Failed to check database connection");
    }
  };

  const retryConnection = () => {
    setDbStatus("Retrying connection...");
    checkSupabaseConnection();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="bg-white shadow-lg rounded-lg p-6 w-full max-w-md">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-red-500 mb-4">404</h1>
          <p className="text-xl text-gray-600 mb-4">Oops! Page not found</p>
          <p className="text-sm text-gray-500 mb-6">
            The requested page <code className="bg-gray-100 px-1 rounded">{location.pathname}</code> does not exist.
          </p>
          
          <div className="space-y-4">
            <div className={`text-sm p-2 rounded ${dbStatus.includes("OK") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
              {dbStatus}
              {!dbStatus.includes("OK") && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="ml-2 mt-1"
                  onClick={retryConnection}
                >
                  Retry
                </Button>
              )}
            </div>
            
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
