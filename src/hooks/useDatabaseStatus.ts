import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from './use-toast';

interface DatabaseStatus {
  isConnected: boolean;
  isChecking: boolean;
  errorMessage: string | null;
  lastChecked: Date | null;
  checkConnection: () => Promise<boolean>;
}

const checkSupabaseConnection = async () => {
  try {
    const startTime = performance.now();
    
    const { error } = await supabase
      .from('team_members')
      .select('*', { count: 'exact', head: true })
      .limit(1);
    
    const duration = Math.round(performance.now() - startTime);
    
    if (error) {
      console.error(`Database connection test failed after ${duration}ms:`, error);
      return { 
        success: false, 
        error: { 
          message: error.message,
          responseTime: duration 
        } 
      };
    }
    
    return { success: true, data: { responseTime: duration } };
  } catch (err: unknown) {
    console.error("Database connection test exception:", err);
    return { 
      success: false, 
      error: {
        message: err instanceof Error ? err.message : 'Unknown error occurred',
      } 
    };
  }
};

export const useDatabaseStatus = (autoCheck = true): DatabaseStatus => {
  // Optimistic default — avoids a flash of the "connection error" UI
  // on first paint, before the initial probe resolves.
  const [isConnected, setIsConnected] = useState<boolean>(true);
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
        
        if (lastChecked) {
          toast({
            variant: "destructive",
            title: "Database Connection Error",
            description: "Lost connection to the database. Will retry automatically.",
          });
        }
        
        return false;
      } else {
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

  useEffect(() => {
    let isActive = true;
    
    if (autoCheck) {
      checkConnection().then(() => {
        if (!isActive) return;
      });
    }
    
    const interval = setInterval(() => {
      if (!isConnected && autoCheck) {
        checkConnection();
      }
    }, 15000);
    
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
