import { MessagesPanel } from "../../components/MessagesPanel";
import { useStudentContext } from "../../hooks/useStudentContext";

export default function StudentMessages() {
  const student = useStudentContext();
  return <MessagesPanel student={student} page />;
}
