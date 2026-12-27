import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Candidate, JobStatus, Stage } from "@/lib/types";
import { useStore } from "./store";

const showError = (error: Error) => toast.error(error.message);

export function useJobs() {
  const store = useStore();
  return useQuery({ queryKey: ["jobs"], queryFn: () => store.listJobs() });
}

export function useCandidates() {
  const store = useStore();
  return useQuery({ queryKey: ["candidates"], queryFn: () => store.listCandidates() });
}

export function useSetJobStatus() {
  const store = useStore();
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: JobStatus }) =>
      store.setJobStatus(id, status),
    onError: showError,
    onSettled: () => client.invalidateQueries({ queryKey: ["jobs"] }),
  });
}

export function useHires() {
  const store = useStore();
  return useQuery({ queryKey: ["activity", "hires"], queryFn: () => store.listHires() });
}

/** Moves the card at once, then puts it back if the backend refuses. */
export function useMoveCandidate() {
  const store = useStore();
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: Stage }) => store.moveCandidate(id, stage),
    onMutate: async ({ id, stage }) => {
      await client.cancelQueries({ queryKey: ["candidates"] });
      const previous = client.getQueryData<Candidate[]>(["candidates"]);
      client.setQueryData<Candidate[]>(["candidates"], (list) =>
        list?.map((c) => (c.id === id ? { ...c, stage } : c)),
      );
      return { previous };
    },
    onError: (error, _variables, context) => {
      client.setQueryData(["candidates"], context?.previous);
      showError(error);
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey: ["candidates"] });
      void client.invalidateQueries({ queryKey: ["activity"] });
    },
  });
}
