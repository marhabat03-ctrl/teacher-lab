"use client";

import { useActionState } from "react";
import { updateProfile } from "@/lib/actions/profile";
import { Field, Input, Textarea } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/client";
import { Notice } from "@/components/ui/misc";

export function ProfileForm({ fullName, bio, email }: { fullName: string; bio: string; email: string }) {
  const [state, action] = useActionState(updateProfile, {});
  return (
    <form action={action} className="space-y-4">
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.ok && <Notice tone="success">Деректер сақталды.</Notice>}
      <Field label="Аты-жөні" htmlFor="fullName"><Input id="fullName" name="fullName" defaultValue={fullName} required maxLength={120} /></Field>
      <Field label="Email"><Input value={email} disabled readOnly /></Field>
      <Field label="Өзім туралы" htmlFor="bio"><Textarea id="bio" name="bio" defaultValue={bio} maxLength={500} rows={3} /></Field>
      <SubmitButton size="sm">Сақтау</SubmitButton>
    </form>
  );
}
