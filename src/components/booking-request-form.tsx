"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { caterproApi, ApiError } from "@/lib/caterpro-api";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface BookingRequestFormProps {
  packageId: string;
  packageName: string;
  pricePerPerson: number;
  minimumGuests: number;
}

export function BookingRequestForm({
  packageId,
  packageName,
  pricePerPerson,
  minimumGuests,
}: BookingRequestFormProps) {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [open, setOpen] = useState(false);
  const [eventType, setEventType] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventLocation, setEventLocation] = useState("");
  const [guestCount, setGuestCount] = useState(String(minimumGuests || 50));
  const [specialRequirements, setSpecialRequirements] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [minDate] = useState(() => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10));

  const parsedGuests = Number(guestCount) || 0;
  const estimatedTotal = parsedGuests * pricePerPerson;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!session?.user) {
      toast.error("Please log in as a customer to submit a booking request.");
      router.push(`/login?next=${encodeURIComponent(`/packages/${packageId}`)}`);
      return;
    }
    if (!eventType.trim() || !eventDate || !eventLocation.trim()) {
      toast.error("Please fill in event type, date, and location.");
      return;
    }
    if (parsedGuests < minimumGuests) {
      toast.error(`Minimum guest count for this package is ${minimumGuests}.`);
      return;
    }

    setSubmitting(true);
    try {
      await caterproApi.createBooking({
        packageId,
        eventType: eventType.trim(),
        eventDate,
        eventLocation: eventLocation.trim(),
        guestCount: parsedGuests,
        specialRequirements: specialRequirements.trim() || undefined,
      });
      toast.success("Booking request submitted! Awaiting manager confirmation.");
      setOpen(false);
      router.push("/dashboard/customer/bookings");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not submit booking request.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) {
    return (
      <Button
        type="button"
        size="lg"
        className="w-full"
        onClick={() => {
          if (!session?.user) {
            toast.message("Please log in to book this package.");
            router.push(`/login?next=${encodeURIComponent(`/packages/${packageId}`)}`);
            return;
          }
          setOpen(true);
        }}
      >
        Book This Package
      </Button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-ink-200 bg-ink-50/60 p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-ink-950">Request booking: {packageName}</p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-xs font-medium text-ink-500 hover:text-ink-900"
        >
          Cancel
        </button>
      </div>
      <Field label="Event type" htmlFor="bk-type" required>
        <Input
          id="bk-type"
          value={eventType}
          onChange={(e) => setEventType(e.target.value)}
          placeholder="e.g., Wedding Reception, Birthday"
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Event date" htmlFor="bk-date" required>
          <Input
            id="bk-date"
            type="date"
            min={minDate}
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
          />
        </Field>
        <Field label={`Guests (min ${minimumGuests})`} htmlFor="bk-guests" required>
          <Input
            id="bk-guests"
            type="number"
            min={minimumGuests}
            value={guestCount}
            onChange={(e) => setGuestCount(e.target.value)}
          />
        </Field>
      </div>
      <Field label="Event location" htmlFor="bk-location" required>
        <Input
          id="bk-location"
          value={eventLocation}
          onChange={(e) => setEventLocation(e.target.value)}
          placeholder="Full venue address"
        />
      </Field>
      <Field label="Special requirements" htmlFor="bk-req">
        <Textarea
          id="bk-req"
          rows={2}
          value={specialRequirements}
          onChange={(e) => setSpecialRequirements(e.target.value)}
          placeholder="Dietary notes, timing, setup..."
        />
      </Field>
      <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs">
        <span className="text-ink-600">Estimated total (server-verified):</span>
        <span className="font-semibold text-ink-950">{estimatedTotal.toLocaleString()} BDT</span>
      </div>
      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting ? "Submitting..." : "Submit Booking Request"}
      </Button>
    </form>
  );
}
