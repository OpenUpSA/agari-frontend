import { useEffect } from "react";
import { toast } from "sonner";
import { SiteNav, PageHeader } from "@/components/custom";

export function WelcomeScreen() {
  useEffect(() => {
    toast.success("Account registered successfully.");
  }, []);

  return (
    <div className="min-h-screen bg-neutral-50">
      <SiteNav />
      <PageHeader title="Projects" />
      <div className="flex-1" />
    </div>
  );
}
