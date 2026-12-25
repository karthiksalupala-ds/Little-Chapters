"use client";

import { deleteMemory } from "@/lib/memory-actions";

export function DeleteMemoryButton({ memoryId }: { memoryId: string }) {
  const action = deleteMemory.bind(null, memoryId);
  return (
    <form action={action} onSubmit={(event) => {
      if (!window.confirm("Delete this memory permanently? This cannot be undone.")) event.preventDefault();
    }}>
      <button className="button memory-delete-button" type="submit">Delete memory</button>
    </form>
  );
}
