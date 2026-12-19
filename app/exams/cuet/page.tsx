import { redirect } from 'next/navigation';

// CUET is not launched yet. Its hub (components/exam/cuet) is kept for when it is.
export default function CUETExamPage() {
  redirect('/exams');
}
