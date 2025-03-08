import { redirect } from 'next/navigation';

export default function Home({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined }
}) {
  const query = new URLSearchParams();
  
  // Preserve project and task parameters
  if (searchParams.project) {
    query.set('project', String(searchParams.project));
  }
  if (searchParams.task) {
    query.set('task', String(searchParams.task));
  }

  const queryString = query.toString();
  redirect(`/tasks${queryString ? `?${queryString}` : ''}`);
}
