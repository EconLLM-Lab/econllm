
import { useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase, checkSupabaseConnection as checkSupabaseConnectionImport, checkSupabaseCors } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { AlertCircle, CheckCircle, Wifi, WifiOff, RefreshCw, ExternalLink } from "lucide-react";

const NotFound = () => {
  const location = useLocation();
  const [dbStatus, setDbStatus] = useState<string>("Checking database connection...");
  const [dbStatusDetails, setDbStatusDetails] = useState<string>("");
  const [showDetails, setShowDetails] = useState<boolean>(false);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [corsStatus, setCorsStatus] = useState<string>("");
  const [connectionDiagnostics, setConnectionDiagnostics] = useState<any>(null);
  const { toast } = useToast();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
    
    // Check Supabase connection
    checkDatabaseConnection();
  }, [location.pathname]);

  const checkDatabaseConnection = async () => {
    try {
      setIsChecking(true);
      setDbStatus("Checking database connection...");
      
      // Check CORS first
      const corsCheck = await checkSupabaseCors();
      if (!corsCheck.success) {
        setCorsStatus(`CORS issue detected. Your domain ${window.location.origin} may not be in the allowed list.`);
      } else {
        setCorsStatus(`CORS configuration looks good.`);
      }
      
      // Simple query to check if Supabase is responsive
      const { success, error, data } = await checkSupabaseConnectionImport();
      setConnectionDiagnostics({ success, error, data, cors: corsCheck });
      
      if (!success) {
        console.error("Database connection error:", error);
        setDbStatus(`Database connection error`);
        
        // Provide more detailed feedback based on error type
        if (error?.message?.includes('Failed to fetch')) {
          setDbStatusDetails("Network connectivity issue. This could be due to CORS, firewall settings, or Supabase availability.");
        } else {
          setDbStatusDetails(error?.message || "Unknown error");
        }
        
        toast({
          variant: "destructive",
          title: "Database Connection Failed",
          description: "Could not connect to the database. Please try again later.",
        });
      } else {
        setDbStatus("Database connection: OK");
        setDbStatusDetails("");
        
        toast({
          title: "Database Connection Test Passed",
          description: "Successfully connected to the database.",
        });
      }
    } catch (err) {
      console.error("Failed to check Supabase connection:", err);
      setDbStatus("Failed to check database connection");
      setDbStatusDetails(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsChecking(false);
    }
  };

  const retryConnection = () => {
    checkDatabaseConnection();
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
            <div className={`text-sm p-3 rounded flex items-center ${dbStatus.includes("OK") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
              <div className="mr-2">
                {dbStatus.includes("OK") ? 
                  <CheckCircle className="w-4 h-4" /> : 
                  <AlertCircle className="w-4 h-4" />
                }
              </div>
              <div className="flex-1">
                <p className="font-medium">{dbStatus}</p>
                {dbStatusDetails && <p className="text-xs mt-1 opacity-80">{dbStatusDetails}</p>}
                {corsStatus && <p className="text-xs mt-1 opacity-80">{corsStatus}</p>}
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                className="ml-2"
                onClick={retryConnection}
                disabled={isChecking}
              >
                {isChecking ? 
                  <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> : 
                  <RefreshCw className="w-3 h-3 mr-1" />
                }
                {isChecking ? "Checking..." : "Retry"}
              </Button>
            </div>
            
            <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3 text-xs text-yellow-800">
              <p className="flex items-center">
                <WifiOff className="w-3 h-3 mr-1" /> 
                <span className="font-medium">Connection issues?</span>
              </p>
              <ul className="mt-2 list-disc list-inside space-y-1">
                <li>Check if Supabase is experiencing an outage</li>
                <li>Ensure your application domain is allowed in Supabase</li>
                <li>Your network might be blocking the connection</li>
                <li>Try accessing from a different network</li>
              </ul>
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
              
              <Button 
                variant="outline" 
                className="w-full text-xs flex items-center justify-center"
                onClick={() => window.open("https://status.supabase.com", "_blank")}
              >
                <ExternalLink className="w-3 h-3 mr-1" />
                Check Supabase Status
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
                  <li>Connection: {navigator.onLine ? "Online" : "Offline"}</li>
                </ul>
                
                {connectionDiagnostics && (
                  <div className="mt-2 space-y-1">
                    <details>
                      <summary className="font-medium cursor-pointer">Connection Diagnostics</summary>
                      <pre className="mt-1 bg-gray-100 p-2 rounded overflow-auto text-xs max-h-32">
                        {JSON.stringify(connectionDiagnostics, null, 2)}
                      </pre>
                    </details>
                  </div>
                )}
                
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
