import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

// The old page also probed the database and showed its status to visitors.
// The site has no database since 2026-12-20, so this is a plain 404.
const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <div className="bg-background shadow-lg rounded-lg p-6 w-full max-w-md border">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-destructive mb-4">404</h1>
          <p className="text-xl text-foreground mb-4">Oops! Page not found</p>
          <p className="text-sm text-muted-foreground mb-6">
            The requested page <code className="bg-muted px-1 rounded">{location.pathname}</code> does not exist.
          </p>
          <Button onClick={() => (window.location.href = "/")} className="w-full">
            Return to Home
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
