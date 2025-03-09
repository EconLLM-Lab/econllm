
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { useDatabaseStatus } from "@/hooks/useDatabaseStatus";

type DatabaseStatusProps = {
  onRetry?: () => void;
  compact?: boolean;
};

const DatabaseStatus = ({ onRetry, compact = false }: DatabaseStatusProps) => {
  const { isChecking, wakeUpDatabase } = useDatabaseStatus();

  const handleRetry = async () => {
    const success = await wakeUpDatabase();
    if (success && onRetry) {
      onRetry();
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
          disabled={isChecking}
        >
          {isChecking ? (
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
