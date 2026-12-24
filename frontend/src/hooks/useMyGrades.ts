import { useEffect, useState } from "react";
import { api } from "../api/client";
import { GRADES } from "../data/studentStore";

// The grades the logged-in teacher teaches. An empty list in the database means all grades.
export function useMyGrades() {
  const [grades, setGrades] = useState<number[]>(GRADES);
  useEffect(() => {
    api<{ grades?: string }>("/me/teacher")
      .then((t) => { if (t.grades) setGrades(t.grades.split(",").map(Number)); })
      .catch(() => {});
  }, []);
  return grades;
}
