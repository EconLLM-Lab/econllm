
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

  const checkConnection = useCallback(async () => {
    if (isChecking) return false;
    
    setIsChecking(true);
    setStatus('loading');
    
    try {
      console.log("Checking database connection...");
      // Simple query to check if Supabase is responsive
      const { error } = await supabase.from('team_members').select('count(*)', { count: 'exact' }).limit(1);
      
      if (error) {
        console.error("Database connection error:", error);
        setStatus('error');
        setErrorMessage(error.message);
        return false;
      } else {
        console.log("Database connection successful");
        setStatus('connected');
        setErrorMessage(null);
        setRetryCount(0); // Reset retry count on success
        return true;
      }
    } catch (err) {
      console.error("Failed to check database connection:", err);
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
      const success = await checkConnection();
      if (success) {
        toast.success("Database connection restored!");
        return true;
      } else {
        setRetryCount(prev => prev + 1);
        if (retryCount >= MAX_RETRIES) {
          toast.error("Multiple attempts to wake up the database failed. Please try again later.");
        } else {
          toast.error("Failed to wake up the database. Please try again.");
        }
        return false;
      }
    } finally {
      setIsChecking(false);
    }
  }, [checkConnection, isChecking, retryCount]);

  useEffect(() => {
    checkConnection();
    
    // Set up an interval to periodically check the connection
    const intervalId = setInterval(() => {
      if (status === 'error') {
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
