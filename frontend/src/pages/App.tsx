import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "@/components/AppShell";
import NotesPage from "@/pages/NotesPage";
import BrainstormPage from "@/pages/BrainstormPage";
import FlashcardsPage from "@/pages/FlashcardsPage";
import QuizzesPage from "@/pages/QuizzesPage";
import SimsPage from "@/pages/SimsPage";

// One <Route> per page in src/pages; BrowserRouter already wraps this in main.tsx.
export default function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Navigate to="/notes" replace />} />
        <Route path="/notes" element={<NotesPage />} />
        <Route path="/brainstorm" element={<BrainstormPage />} />
        <Route path="/flashcards" element={<FlashcardsPage />} />
        <Route path="/quizzes" element={<QuizzesPage />} />
        <Route path="/sims" element={<SimsPage />} />
        <Route path="*" element={<Navigate to="/notes" replace />} />
      </Routes>
    </AppShell>
  );
}
