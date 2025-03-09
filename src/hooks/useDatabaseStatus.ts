
import { useState, useEffect, useCallback } from 'react';
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type DatabaseStatus = 'loading' | 'error' | 'connected';

export function useDatabaseStatus() {
  const [status, setStatus] = useState<DatabaseStatus>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  const checkConnection = useCallback(async () => {
    if (isChecking) return;
    
    setIsChecking(true);
    setStatus('loading');
    
    try {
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
    setIsChecking(true);
    toast.loading("Waking up the database...");
    
    try {
      const success = await checkConnection();
      if (success) {
        toast.success("Database connection restored!");
      } else {
        toast.error("Failed to wake up the database. Please try again.");
      }
      return success;
    } finally {
      setIsChecking(false);
    }
  }, [checkConnection]);

  useEffect(() => {
    checkConnection();
  }, [checkConnection]);

  return {
    status,
    errorMessage,
    isChecking,
    checkConnection,
    wakeUpDatabase
  };
}
