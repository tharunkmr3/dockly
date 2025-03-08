import { redirect } from 'next/navigation';

export default async function Home({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined }
}) {
  const query = new URLSearchParams();
  
  // Safely handle searchParams
  const resolvedSearchParams = await searchParams;
  const projectParam = resolvedSearchParams?.project;
  const taskParam = resolvedSearchParams?.task;
  
  if (projectParam) {
    query.set('project', String(projectParam));
  }
  if (taskParam) {
    query.set('task', String(taskParam));
  }

  const queryString = query.toString();
  redirect(`/tasks${queryString ? `?${queryString}` : ''}`);
}
