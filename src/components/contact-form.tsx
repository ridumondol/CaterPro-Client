"use client";

import { useState } from "react";
import { toast } from "sonner";
import { contactSchema, type ContactValues } from "@/lib/validation";
import { toFieldErrors } from "@/lib/form-errors";
import { clientEnv } from "@/lib/env";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const emptyValues: ContactValues = { name: "", email: "", subject: "", message: "" };

export function ContactForm() {
  const [values, setValues] = useState(emptyValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  function setField(name: keyof ContactValues, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = contactSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const response = await fetch(`${clientEnv.apiUrl}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast.error(typeof payload?.message === "string" ? payload.message : "Could not send message.");
        return;
      }
      toast.success("Message sent! Our team will get back to you soon.");
      setValues(emptyValues);
    } catch {
      toast.error("Network error while sending your message. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Your name" htmlFor="contact-name" error={errors.name} required>
          <Input id="contact-name" autoComplete="name" value={values.name} onChange={(event) => setField("name", event.target.value)} placeholder="Your name" invalid={Boolean(errors.name)} />
        </Field>
        <Field label="Email address" htmlFor="contact-email" error={errors.email} required>
          <Input id="contact-email" type="email" autoComplete="email" value={values.email} onChange={(event) => setField("email", event.target.value)} placeholder="you@example.com" invalid={Boolean(errors.email)} />
        </Field>
      </div>
      <Field label="Subject" htmlFor="contact-subject" error={errors.subject} required>
        <Input id="contact-subject" value={values.subject} onChange={(event) => setField("subject", event.target.value)} placeholder="How can we help?" invalid={Boolean(errors.subject)} />
      </Field>
      <Field label="Message" htmlFor="contact-message" error={errors.message} required>
        <Textarea id="contact-message" value={values.message} onChange={(event) => setField("message", event.target.value)} placeholder="Tell us about your event or question..." invalid={Boolean(errors.message)} />
      </Field>
      <Button type="submit" size="lg" disabled={submitting}>
        {submitting ? "Sending..." : "Send message"}
      </Button>
    </form>
  );
}
