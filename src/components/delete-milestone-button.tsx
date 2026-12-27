"use client";

import { Trash2 } from "lucide-react";

import { deleteMilestone } from "@/lib/milestone-actions";

export function DeleteMilestoneButton({ milestoneId }: { milestoneId: string }) {
  const action = deleteMilestone.bind(null, milestoneId);
  return (
    <form action={action} onSubmit={(event) => {
      if (!window.confirm("Delete this milestone permanently?")) event.preventDefault();
    }}>
      <button className="button memory-delete-button" type="submit"><Trash2 aria-hidden="true" size={16} />Delete</button>
    </form>
  );
}
