import { Component, type ReactNode } from "react";
import { RefreshCw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export class AppErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <main className="min-h-screen bg-background text-foreground flex items-center justify-center px-6">
        <div role="alert" className="max-w-md text-center space-y-6">
          <h1 className="font-heading text-3xl">This page couldn’t load</h1>
          <p className="text-muted-foreground">
            The connection may have been interrupted or the site updated. Reload to try again.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={() => window.location.reload()}>
              <RefreshCw /> Reload page
            </Button>
            <Button variant="outline" asChild>
              <a href="/"><Home /> Home</a>
            </Button>
          </div>
        </div>
      </main>
    );
  }
}