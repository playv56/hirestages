import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import { toast } from "sonner";
import { Field } from "@/components/Field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useStore } from "@/data/store";
import { resetSettings, saveSettings, useSettings } from "@/lib/settings";

export function SettingsPage() {
  const store = useStore();
  const client = useQueryClient();
  const settings = useSettings();
  const [company, setCompany] = useState(settings.company);
  const careersUrl = `${window.location.host}${window.location.pathname}#/careers`;

  const reset = useMutation({
    mutationFn: async () => store.reset?.(),
    onSuccess: () => {
      resetSettings();
      setCompany("HireStages Inc.");
      void client.invalidateQueries();
      toast.success("Demo data restored");
    },
  });

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle>Workspace</CardTitle>
          <CardDescription>Company details shown on your careers pages.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Field label="Company name">
            {(id) => <Input id={id} value={company} onChange={(e) => setCompany(e.target.value)} />}
          </Field>
          <Field label="Careers URL">{(id) => <Input id={id} readOnly value={careersUrl} />}</Field>
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={!company.trim()}
              onClick={() => {
                saveSettings({ company: company.trim() });
                toast.success("Changes saved");
              }}
            >
              Save changes
            </Button>
            {store.reset && (
              <Button variant="ghost" disabled={reset.isPending} onClick={() => reset.mutate()}>
                Reset demo data
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle>Screening</CardTitle>
          <CardDescription>
            Compare the skills in each application with the job&apos;s requirements.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Option
            title="Suggest skills to applicants"
            detail="Show the job's requirements as one-click skills on the form."
            checked={settings.suggestSkills}
            onChange={(suggestSkills) => saveSettings({ suggestSkills })}
          />
          <Option
            title="Match score against job"
            detail="Show a 0–100 score: the share of required skills listed."
            checked={settings.showScores}
            onChange={(showScores) => saveSettings({ showScores })}
          />
          <Option
            title="Notify hiring manager on top match"
            detail="Mark candidates who score above 90% in notifications."
            checked={settings.notifyTopMatch}
            onChange={(notifyTopMatch) => saveSettings({ notifyTopMatch })}
          />
        </CardContent>
      </Card>
    </div>
  );
}

type OptionProps = {
  title: string;
  detail: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

function Option({ title, detail, checked, onChange }: OptionProps) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <label htmlFor={id} className="block text-sm font-medium">
          {title}
        </label>
        <div className="text-xs text-muted-foreground">{detail}</div>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
