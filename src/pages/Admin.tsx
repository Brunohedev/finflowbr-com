import { Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import SalesAnalyticsSection from "@/components/admin/SalesAnalyticsSection";

const Admin = () => (
  <div className="min-h-screen bg-background text-foreground">
    <header className="sticky top-0 z-10 border-b border-border bg-card/80 backdrop-blur-md">
      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" asChild className="rounded-xl">
            <Link to="/app">
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Voltar ao app
            </Link>
          </Button>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-medium text-primary">
          <ShieldCheck className="w-4 h-4" />
          <span>Painel Administrativo</span>
        </div>
      </div>
    </header>
    <main className="max-w-5xl mx-auto px-4 py-6">
      <SalesAnalyticsSection />
    </main>
  </div>
);

export default Admin;