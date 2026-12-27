import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { GuestListPage } from "./GuestListPage";
import { InvitePage } from "./InvitePage";
import "./rebecca.css";

export function RebeccaApp() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/rebecca" element={<InvitePage />} />
        <Route path="/rebecca/" element={<InvitePage />} />
        <Route path="/rebecca/lista" element={<GuestListPage />} />
        <Route path="*" element={<Navigate to="/rebecca" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
