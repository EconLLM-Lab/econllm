
import { useState, useEffect, useCallback } from 'react';
import { checkSupabaseConnection } from '@/integrations/supabase/client';
import { useToast } from './use-toast';

interface DatabaseStatus {
  isConnected: boolean;
  isChecking: boolean;
  errorMessage: string | null;
  lastChecked: Date | null;
  checkConnection: () => Promise<boolean>;
}

export const useDatabaseStatus = (autoCheck = true): DatabaseStatus => {
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const { toast } = useToast();

  const checkConnection = useCallback(async (): Promise<boolean> => {
    try {
      setIsChecking(true);
      
      const { success, error } = await checkSupabaseConnection();
      
      if (!success) {
        console.error("Database query error details:", error);
        setIsConnected(false);
        setErrorMessage(error?.message || "Failed to connect to database");
        
        // Only show toast if we've already done a check before
        if (lastChecked) {
          toast({
            variant: "destructive",
            title: "Database Connection Error",
            description: "Lost connection to the database. Will retry automatically.",
          });
        }
        
        return false;
      } else {
        // Was previously disconnected
        if (lastChecked && !isConnected) {
          toast({
            title: "Database Connection Restored",
            description: "Successfully reconnected to the database.",
          });
        }
        
        setIsConnected(true);
        setErrorMessage(null);
        return true;
      }
    } catch (err) {
      console.error("Database connection error:", err);
      setIsConnected(false);
      setErrorMessage(err instanceof Error ? err.message : "Unknown error occurred");
      return false;
    } finally {
      setLastChecked(new Date());
      setIsChecking(false);
    }
  }, [isConnected, lastChecked, toast]);

  // Initial check
  useEffect(() => {
    let isActive = true;
    
    if (autoCheck) {
      checkConnection().then(() => {
        if (!isActive) return;
      });
    }
    
    // Periodically check connection if not connected
    const interval = setInterval(() => {
      if (!isConnected && autoCheck) {
        checkConnection();
      }
    }, 15000); // Check every 15 seconds if disconnected
    
    return () => {
      isActive = false;
      clearInterval(interval);
    };
  }, [autoCheck, checkConnection, isConnected]);

  return {
    isConnected,
    isChecking,
    errorMessage,
    lastChecked,
    checkConnection
  };
};
