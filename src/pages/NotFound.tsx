import { useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { AlertCircle, CheckCircle, RefreshCw, ExternalLink, WifiOff } from "lucide-react";

const NotFound = () => {
  const location = useLocation();
  const [dbStatus, setDbStatus] = useState<string>("Checking database connection...");
  const [dbStatusDetails, setDbStatusDetails] = useState<string>("");
  const [showDetails, setShowDetails] = useState<boolean>(false);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const { toast } = useToast();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
    checkDatabaseConnection();
  }, [location.pathname]);

  const checkDatabaseConnection = async () => {
    try {
      setIsChecking(true);
      setDbStatus("Checking database connection...");
      
      const { error } = await supabase
        .from('team_members')
        .select('id', { count: 'exact', head: true })
        .limit(1);
      
      if (error) {
        console.error("Database connection error:", error);
        setDbStatus(`Database connection error`);
        setDbStatusDetails(error.message || "Unknown error");
        
        toast({
          variant: "destructive",
          title: "Database Connection Failed",
          description: "Could not connect to the database.",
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
      console.error("Failed to check database connection:", err);
      setDbStatus("Failed to check database connection");
      setDbStatusDetails(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <div className="bg-background shadow-lg rounded-lg p-6 w-full max-w-md border">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-destructive mb-4">404</h1>
          <p className="text-xl text-foreground mb-4">Oops! Page not found</p>
          <p className="text-sm text-muted-foreground mb-6">
            The requested page <code className="bg-muted px-1 rounded">{location.pathname}</code> does not exist.
          </p>
          
          <div className="space-y-4">
            <div className={`text-sm p-3 rounded flex items-center ${dbStatus.includes("OK") ? "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300" : "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"}`}>
              <div className="mr-2">
                {dbStatus.includes("OK") ? 
                  <CheckCircle className="w-4 h-4" /> : 
                  <AlertCircle className="w-4 h-4" />
                }
              </div>
              <div className="flex-1 text-left">
                <p className="font-medium">{dbStatus}</p>
                {dbStatusDetails && <p className="text-xs mt-1 opacity-80">Database temporarily unavailable.</p>}
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                className="ml-2"
                onClick={checkDatabaseConnection}
                disabled={isChecking}
              >
                <RefreshCw className={`w-3 h-3 mr-1 ${isChecking ? 'animate-spin' : ''}`} />
                {isChecking ? "Checking..." : "Retry"}
              </Button>
            </div>
            
            <div className="bg-yellow-50 dark:bg-yellow-950 border border-yellow-200 dark:border-yellow-800 rounded-md p-3 text-xs text-yellow-800 dark:text-yellow-200 text-left">
              <p className="flex items-center">
                <WifiOff className="w-3 h-3 mr-1" /> 
                <span className="font-medium">Connection issues?</span>
              </p>
              <ul className="mt-2 list-disc list-inside space-y-1">
                <li>Check your network connection</li>
                <li>Try refreshing the page</li>
                <li>Contact support if issues persist</li>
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
            </div>
            
            {showDetails && (
              <div className="mt-4 text-left bg-muted p-3 rounded text-xs">
                <h3 className="font-semibold mb-1">Troubleshooting Information:</h3>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>URL: {window.location.href}</li>
                  <li>Route: {location.pathname}</li>
                  <li>Browser: {navigator.userAgent.substring(0, 50)}...</li>
                  <li>Connection: {navigator.onLine ? "Online" : "Offline"}</li>
                </ul>
                <p className="mt-2 text-muted-foreground">
                  If issues persist, try clearing your browser cache.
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
