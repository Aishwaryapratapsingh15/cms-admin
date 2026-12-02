import { JobForm } from "../job-form";

export default function NewJobPage() {
  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">New job</h1>
      <JobForm />
    </div>
  );
}
