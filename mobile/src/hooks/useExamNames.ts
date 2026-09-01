import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

interface ExamNameRow {
  id: string;
  name: string;
}

export function useExamNames() {
  const { data } = useQuery<ExamNameRow[]>({
    queryKey: ["examNames"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("exams")
        .select("id, name")
        .eq("active", true);
      if (error) throw error;
      return (data || []) as ExamNameRow[];
    },
    staleTime: 1000 * 60 * 10,
  });

  const map = useMemo(() => {
    const m = new Map<string, string>();
    for (const row of data || []) {
      m.set(row.id, row.name);
    }
    return m;
  }, [data]);

  const resolve = useMemo(() => {
    return (ids: string[]) => ids.map((id) => map.get(id)).filter((name): name is string => !!name);
  }, [map]);

  const resolveOne = useMemo(() => {
    return (id: string) => map.get(id) ?? null;
  }, [map]);

  return { resolve, resolveOne };
}