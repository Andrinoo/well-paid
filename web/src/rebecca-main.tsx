import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RebeccaApp } from "./rebecca/RebeccaApp";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RebeccaApp />
  </StrictMode>,
);
