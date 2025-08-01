import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import axios from "axios";
import { useNavigate } from "@tanstack/react-router";
import { Logo, AuthLayout, Text, AuthHeader, Spinner } from "@/components/custom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface CreateAccountFormProps {
  orgName?: string;
}

const titles = ["Mr", "Mrs", "Miss", "Ms", "Mx", "Dr", "Prof", "Rev", "Pastor", "Fr", "Sr (Sister)", "Br (Brother)", "Rabbi", "Imam", "Sheikh", "Capt", "Maj", "Col", "Lt", "Cmdr", "Judge", "Justice", "Hon", "Adv", "Eng", "Sir", "Dame", "Lord", "Lady", "Chief", "None / Prefer no title", "Other"];

const labelClasses = "text-sm font-medium text-zinc-950 mb-1 block";

function CreateAccountForm({ orgName = "{{org_name}}" }: CreateAccountFormProps) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: "",
    firstName: "",
    surname: ""
  });

  const mutation = useMutation({
    mutationFn: (data: typeof formData) => {
      return axios.post("http://localhost:3001/create-account", data);
    },
    onSuccess: () => {
      navigate({ to: "/create-account/terms" });
    },
  });

  const isFormValid = formData.title && formData.firstName && formData.surname;

  const handleSubmit = () => {
    if (isFormValid) {
      mutation.mutate(formData);
    }
  };

  return (
    <div className="space-y-6 mt-6">
      <div className="space-y-4">
        <div className="space-y-2">
          <Text as="label" className={labelClasses}>Title</Text>
          <Select 
            value={formData.title}
            onValueChange={(value) => setFormData({ ...formData, title: value })}
            disabled={mutation.isPending}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select..." />
            </SelectTrigger>
            <SelectContent>
              {titles.map((title) => (
                <SelectItem key={title} value={title}>
                  {title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Text as="label" className={labelClasses}>First Name</Text>
          <Input 
            type="text" 
            placeholder="Your first name"
            className="w-full"
            value={formData.firstName}
            onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
            disabled={mutation.isPending}
          />
        </div>

        <div className="space-y-2">
          <Text as="label" className={labelClasses}>Surname</Text>
          <Input 
            type="text" 
            placeholder="Your surname"
            className="w-full"
            value={formData.surname}
            onChange={(e) => setFormData({ ...formData, surname: e.target.value })}
            disabled={mutation.isPending}
          />
        </div>
      </div>

      {mutation.error && (
        <Text as="p" variant="small" className="text-red-500">
          {(mutation.error as any)?.response?.data?.error || "An error occurred. Please try again."}
        </Text>
      )}

      <div className="px-6 -mx-6">
        <Button 
          className="w-full bg-[#348f41] hover:bg-[#2a7334] text-white disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={handleSubmit}
          disabled={!isFormValid || mutation.isPending}
        >
          {mutation.isPending ? (
            <div className="flex items-center justify-center gap-2">
              <Spinner size="sm" color="white" />
              <span>Creating account...</span>
            </div>
          ) : (
            "Next"
          )}
        </Button>
      </div>
    </div>
  );
}

export function CreateAccountScreen() {
  return (
    <AuthLayout maxWidth="max-w-[448px]">
      <AuthHeader title="Create an account" subtitle="to join ACME Corp. Incorporated" align="left" compact={true} />
      <CreateAccountForm />
    </AuthLayout>
  );
}
