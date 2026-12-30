export interface ProjectsCardProps {
  title?: string;
}

export function ProjectsCard({ title = "ProjectsCard" }: ProjectsCardProps) {
  return (
    <section>
      <h2>{title}</h2>
    </section>
  );
}
