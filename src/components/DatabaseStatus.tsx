
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

type DatabaseStatusProps = {
  onRetry?: () => void;
  compact?: boolean;
};

const DatabaseStatus = ({ onRetry, compact = false }: DatabaseStatusProps) => {
  const [isRetrying, setIsRetrying] = useState(false);
  const { toast } = useToast();

  const handleRetry = async () => {
    setIsRetrying(true);
    try {
      // Make a simple query to wake up the database
      const { error } = await supabase.from('team_members').select('count(*)', { count: 'exact' }).limit(1);
      
      if (error) {
        toast({
          title: "Database Error",
          description: `Failed to connect: ${error.message}`,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Success",
          description: "Database connection restored!",
          variant: "default",
        });
        
        // Call the onRetry callback if provided
        if (onRetry) {
          onRetry();
        }
      }
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to check database connection",
        variant: "destructive",
      });
    } finally {
      setIsRetrying(false);
    }
  };

  return (
    <div className={`${compact ? 'p-2 rounded' : 'p-4 rounded-lg'} bg-red-50 text-red-700 border border-red-200`}>
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className={compact ? 'text-sm' : 'text-base'}>
          <p>
            <span className="font-semibold">Database connection issue:</span> The database appears to be in sleep mode or inaccessible.
          </p>
        </div>
        <Button 
          variant="outline" 
          size={compact ? "sm" : "default"}
          className="whitespace-nowrap border-red-300 hover:bg-red-100 hover:text-red-800"
          onClick={handleRetry}
          disabled={isRetrying}
        >
          {isRetrying ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Waking up...
            </>
          ) : (
            "Wake up database"
          )}
        </Button>
      </div>
    </div>
  );
};

export default DatabaseStatus;
