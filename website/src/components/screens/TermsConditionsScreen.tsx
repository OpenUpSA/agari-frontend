import { useState, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import axios from "axios";
import { useNavigate } from "@tanstack/react-router";
import { Logo, AuthLayout, Text, Spinner, AuthHeader } from "@/components/custom";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

function Separator() {
  return <div className="h-px bg-zinc-200 w-full" />;
}

interface TermsSectionProps {
  title: string;
  content: string | ReactNode;
}

function TermsSection({ title, content }: TermsSectionProps) {
  return (
    <div className="space-y-0">
      <Text as="h3" size="lg" weight="semibold" leading="7">{title}</Text>
      <Text as="p" variant="body" size="sm" leading={"5"} className="text-zinc-950">{content}</Text>
    </div>
  );
}

export function TermsConditionsScreen() {
  const navigate = useNavigate();
  const [acceptGovernance, setAcceptGovernance] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);

  const mutation = useMutation({
    mutationFn: () => {
      return axios.post("http://localhost:3001/accept-terms", {
        acceptGovernance,
        acceptTerms
      });
    },
    onSuccess: () => {
      navigate({ to: "/welcome" });
    },
  });

  const handleAccept = () => {
    if (acceptGovernance && acceptTerms) {
      mutation.mutate();
    }
  };

  return (
    <AuthLayout maxWidth="max-w-[448px]">
      <div className="space-y-6">
        <AuthHeader title="Terms & Conditions" subtitle="To use AGARI you need to agree to the following governance terms." align="left" compact="true"/>

        <div className="space-y-4">
          <TermsSection
            title="Informed Consent"
            content="We collect and use your health information only for the purposes we have clearly explained to you. By taking part in this platform you confirm that you understand and accept those purposes."
          />

          <TermsSection
            title="Ethical Oversight"
            content="An independent ethics committee has reviewed and approved the way we gather, store and analyse all health data for this study."
          />

          <TermsSection
            title="Legal Compliance"
            content="All data handling complies with law, including the Protection of Personal Information Act (POPIA) and the National Health Act."
          />

          <TermsSection
            title="Data Security"
            content={
              <>
                Every dataset and storage drive is password-protected and encrypted.
                <br /><br />
                We never send identifiable health data by e-mail. Any passwords or de-encryption keys are provided through a separate, secure channel.
              </>
            }
          />

          <TermsSection
            title="Separation of Identifiers"
            content="Once data are anonymised, we take technical and organisational steps to ensure they cannot be traced."
          />
        </div>

        <Separator />

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Checkbox
              id="governance"
              checked={acceptGovernance}
              onCheckedChange={(checked) => setAcceptGovernance(checked as boolean)}
              disabled={mutation.isPending}
            />
            <Text 
              as="label" 
              htmlFor="governance" 
              variant="body-medium"
              className="cursor-pointer"
            >
              Accept governance terms
            </Text>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="terms"
              checked={acceptTerms}
              onCheckedChange={(checked) => setAcceptTerms(checked as boolean)}
              disabled={mutation.isPending}
            />
            <Text 
              as="label" 
              htmlFor="terms" 
              variant="body-medium"
              className="cursor-pointer"
            >
              Accept terms and conditions
            </Text>
          </div>
        </div>

        {mutation.error && (
          <Text variant="small" className="text-red-500">
            {(mutation.error as any)?.response?.data?.error || "An error occurred. Please try again."}
          </Text>
        )}

        <div className="px-6 -mx-6">
          <Button 
            className="w-full bg-[#348f41] hover:bg-[#2a7334] text-white disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!acceptGovernance || !acceptTerms || mutation.isPending}
            onClick={handleAccept}
          >
            {mutation.isPending ? (
              <div className="flex items-center justify-center gap-2">
                <Spinner size="sm" color="white" />
                <span>Accepting terms...</span>
              </div>
            ) : (
              "Done"
            )}
          </Button>
        </div>
      </div>
    </AuthLayout>
  );
}
