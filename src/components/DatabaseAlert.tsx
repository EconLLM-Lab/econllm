
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DatabaseAlertProps {
  onRetry: () => void;
  message?: string;
}

export function DatabaseAlert({ onRetry, message = "Our database is currently in sleep mode. Content may not display correctly." }: DatabaseAlertProps) {
  return (
    <div className="max-w-lg mx-auto mb-8 mt-4">
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start">
        <AlertCircle className="h-5 w-5 text-amber-500 mt-0.5 mr-3 flex-shrink-0" />
        <div className="space-y-2 flex-1">
          <p className="text-amber-800 text-sm">
            {message}
          </p>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onRetry}
            className="bg-white border-amber-300 text-amber-700 hover:bg-amber-50"
          >
            Wake up database
          </Button>
        </div>
      </div>
    </div>
  );
}
