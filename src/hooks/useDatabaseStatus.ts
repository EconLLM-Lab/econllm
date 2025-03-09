
import { useState, useEffect, useCallback } from 'react';
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type DatabaseStatus = 'loading' | 'error' | 'connected';

export function useDatabaseStatus() {
  const [status, setStatus] = useState<DatabaseStatus>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const MAX_RETRIES = 3;
  const MAX_TIMEOUT = 15000; // 15 seconds timeout

  const checkConnection = useCallback(async () => {
    if (isChecking) return false;
    
    setIsChecking(true);
    setStatus('loading');
    
    try {
      console.log("Checking database connection...");
      
      // Setup a timeout for the request
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error("Connection timeout")), MAX_TIMEOUT)
      );
      
      // Actual query with more detailed error logging
      const queryPromise = supabase.from('team_members')
        .select('count(*)', { count: 'exact' })
        .limit(1)
        .then(response => {
          if (response.error) {
            console.error("Database query error details:", {
              message: response.error.message,
              details: response.error.details,
              hint: response.error.hint,
              code: response.error.code
            });
            throw response.error;
          }
          return true;
        });
      
      // Race the query against the timeout
      const success = await Promise.race([queryPromise, timeoutPromise]) as boolean;
      
      if (success) {
        console.log("Database connection successful");
        setStatus('connected');
        setErrorMessage(null);
        setRetryCount(0); // Reset retry count on success
        return true;
      } else {
        // This should not happen with the current implementation
        // but kept for robustness
        console.error("Unexpected database connection result");
        setStatus('error');
        setErrorMessage("Unexpected connection result");
        return false;
      }
    } catch (err) {
      console.error("Database connection error:", err);
      setStatus('error');
      setErrorMessage(err instanceof Error ? err.message : "Unknown error");
      return false;
    } finally {
      setIsChecking(false);
    }
  }, [isChecking]);

  const wakeUpDatabase = useCallback(async () => {
    if (isChecking) return false;
    
    setIsChecking(true);
    toast.loading("Waking up the database...");
    
    try {
      // Try repeatedly with increasing delays
      for (let attempt = 0; attempt < 3; attempt++) {
        console.log(`Wake-up attempt ${attempt + 1}...`);
        
        // Increasing backoff delay
        if (attempt > 0) {
          await new Promise(resolve => setTimeout(resolve, attempt * 1000));
        }
        
        const success = await checkConnection();
        if (success) {
          toast.success("Database connection restored!");
          return true;
        }
      }
      
      // If we got here, all attempts failed
      setRetryCount(prev => prev + 1);
      if (retryCount >= MAX_RETRIES) {
        toast.error("Multiple attempts to wake up the database failed. Please try again later.");
      } else {
        toast.error("Failed to wake up the database. Please try again.");
      }
      return false;
    } finally {
      setIsChecking(false);
    }
  }, [checkConnection, isChecking, retryCount]);

  useEffect(() => {
    // Initial check
    checkConnection();
    
    // Set up an interval to periodically check the connection
    const intervalId = setInterval(() => {
      if (status === 'error') {
        console.log("Scheduled retry for database connection...");
        checkConnection();
      }
    }, 30000); // Check every 30 seconds if in error state
    
    return () => clearInterval(intervalId);
  }, [checkConnection, status]);

  return {
    status,
    errorMessage,
    isChecking,
    checkConnection,
    wakeUpDatabase,
    retryCount
  };
}
