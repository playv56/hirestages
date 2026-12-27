import { useMutation } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { Field } from "@/components/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Props = { signIn: (email: string, password: string) => Promise<void> };

export function SignIn({ signIn }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const submit = useMutation({ mutationFn: () => signIn(email, password) });

  return (
    <main className="grid min-h-screen place-items-center bg-background p-4">
      <form
        className="grid w-full max-w-sm gap-4 rounded-2xl border border-primary/20 bg-card p-6 shadow-[var(--shadow-elegant)]"
        onSubmit={(e) => {
          e.preventDefault();
          submit.mutate();
        }}
      >
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground">
          <Sparkles className="h-4 w-4" />
        </div>
        <h1 className="text-lg font-semibold tracking-tight">Sign in to HireStages</h1>
        <Field label="Email">
          {(id) => (
            <Input
              id={id}
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}
        </Field>
        <Field label="Password">
          {(id) => (
            <Input
              id={id}
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
        </Field>
        {submit.error && (
          <p role="alert" className="text-sm text-destructive">
            {submit.error.message}
          </p>
        )}
        <Button type="submit" className="rounded-lg" disabled={submit.isPending}>
          Sign in
        </Button>
      </form>
    </main>
  );
}
