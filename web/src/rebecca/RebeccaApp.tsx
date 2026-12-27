import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { GuestListPage } from "./GuestListPage";
import { InvitePage } from "./InvitePage";
import { SharePage } from "./SharePage";
import "./rebecca.css";

function RedirectKeepSearch({ to }: { to: string }) {
  const location = useLocation();
  return <Navigate to={`${to}${location.search}`} replace />;
}

export function RebeccaApp() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/convite" element={<InvitePage />} />
        <Route path="/convite/" element={<InvitePage />} />
        <Route path="/convite/lista" element={<GuestListPage />} />
        <Route path="/convite/enviar" element={<SharePage />} />
        <Route path="/rebecca" element={<RedirectKeepSearch to="/convite" />} />
        <Route path="/rebecca/" element={<RedirectKeepSearch to="/convite" />} />
        <Route path="/rebecca/lista" element={<RedirectKeepSearch to="/convite/lista" />} />
        <Route path="/rebecca/enviar" element={<RedirectKeepSearch to="/convite/enviar" />} />
        <Route path="*" element={<Navigate to="/convite" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
