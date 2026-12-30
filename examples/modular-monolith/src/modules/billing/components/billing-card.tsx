export interface BillingCardProps {
  title?: string;
}

export function BillingCard({ title = "BillingCard" }: BillingCardProps) {
  return (
    <section className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
      <h2 className="text-lg font-semibold">{title}</h2>
    </section>
  );
}
