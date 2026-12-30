export interface UsersCardProps {
  title?: string;
}

export function UsersCard({ title = "UsersCard" }: UsersCardProps) {
  return (
    <section className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
      <h2 className="text-lg font-semibold">{title}</h2>
    </section>
  );
}
