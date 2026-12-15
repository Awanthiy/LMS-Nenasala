import { useOutletContext } from "react-router-dom";
import type { Student } from "../data/studentStore";

export function useStudentContext() {
  return useOutletContext<{ student: Student }>().student;
}
