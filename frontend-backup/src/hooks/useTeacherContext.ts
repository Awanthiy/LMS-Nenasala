import { useOutletContext } from "react-router-dom";
import type { Teacher } from "../data/teacherStore";

export function useTeacherContext() {
  return useOutletContext<{ teacher: Teacher }>().teacher;
}
