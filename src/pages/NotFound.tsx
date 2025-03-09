
import { useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const NotFound = () => {
  const location = useLocation();
  const [dbStatus, setDbStatus] = useState<string>("Checking database connection...");
  const [showDetails, setShowDetails] = useState<boolean>(false);
  const [lastChecked, setLastChecked] = useState<string>("");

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
      setDbStatus("Checking database connection...");
      // Simple query to check if Supabase is responsive
      const { data, error } = await supabase.from('team_members').select('count(*)', { count: 'exact' }).limit(1);
      
      if (error) {
        console.error("Supabase connection error:", error);
        setDbStatus(`Database connection error: ${error.message}`);
        toast.error("Database connection failed. The database might be in sleep mode.");
      } else {
        setDbStatus("Database connection: OK");
        toast.success("Database connection restored!");
      }
      
      setLastChecked(new Date().toLocaleTimeString());
    } catch (err) {
      console.error("Failed to check Supabase connection:", err);
      setDbStatus("Failed to check database connection");
      toast.error("Database check failed. Please try again later.");
    }
  };

  const retryConnection = () => {
    toast.info("Retrying database connection...");
    checkSupabaseConnection();
  };

  const goToHome = () => {
    // First check if the database is online
    checkSupabaseConnection();
    // Then redirect after a short delay
    setTimeout(() => {
      window.location.href = "/";
    }, 1000);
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
            <div className={`text-sm p-3 rounded ${dbStatus.includes("OK") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
              <div className="flex justify-between items-center">
                <span>{dbStatus}</span>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={retryConnection}
                  className="ml-2"
                >
                  Retry
                </Button>
              </div>
              {lastChecked && (
                <div className="text-xs mt-1 text-gray-500">
                  Last checked: {lastChecked}
                </div>
              )}
            </div>
            
            <div className="flex flex-col space-y-2">
              <Button 
                onClick={goToHome}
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
                  <li>Supabase Status: {dbStatus}</li>
                  <li>Browser: {navigator.userAgent}</li>
                  <li>Time: {new Date().toLocaleString()}</li>
                </ul>
                <p className="mt-2 text-gray-600">
                  Common solutions:
                </p>
                <ol className="list-decimal list-inside space-y-1 mt-1">
                  <li>The Supabase database may have gone to sleep mode. Try clicking "Retry" above.</li>
                  <li>Check your domain DNS settings if recently transferred.</li>
                  <li>Clear your browser cache or try in incognito mode.</li>
                  <li>If using a custom domain, verify it's properly connected in Netlify.</li>
                </ol>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
