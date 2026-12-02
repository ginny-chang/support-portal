import { BrowserRouter, HashRouter, Navigate, Route, Routes, useParams } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { BomCatalogProvider } from "./data/bomCatalog";
import { PartCatalogProvider } from "./data/partCatalog";
import { DirectoryProvider } from "./data/directory";
import { SessionProvider, useSession } from "./data/session";
import { canAccess, homeFor } from "./data/access";
import type { ModuleId } from "./data/access";
import { TicketCatalogProvider } from "./data/ticketCatalog";
import { BomCreatePage } from "./pages/BomCreatePage";
import { BomDetailPage } from "./pages/BomDetailPage";
import { BomListPage } from "./pages/BomListPage";
import { DocDetailPage, DocListPage } from "./pages/DocPages";
import { FirmwareDetailPage, FirmwareListPage } from "./pages/FirmwarePages";
import { NotAuthorizedPage, NotFoundPage } from "./pages/SystemPages";
import { PartDetailPage } from "./pages/PartDetailPage";
import { PartListPage } from "./pages/PartListPage";
import { RoleListPage, UserDetailPage, UserListPage } from "./pages/AdminPages";
import { SignInPage } from "./pages/SignInPage";
import { TicketCreatePage } from "./pages/TicketCreatePage";
import { TicketDetailPage } from "./pages/TicketDetailPage";
import { TicketListPage } from "./pages/TicketListPage";

const pagesBuild = import.meta.env.BASE_URL !== "/";
const Router = pagesBuild ? HashRouter : BrowserRouter;

function Guard({ moduleId, children }: { moduleId: ModuleId; children: React.ReactNode }) {
  const { role, user } = useSession();
  if (!role || !user) return <Navigate to="/sign-in" replace />;
  if (!canAccess(role, moduleId, user)) return <NotAuthorizedPage />;
  return children;
}

function HomeRedirect() {
  const { role, user } = useSession();
  if (!role || !user) return <Navigate to="/sign-in" replace />;
  return <Navigate to={homeFor(role, user)} replace />;
}

function LegacyList({ type }: { type: "claim" | "swap" }) {
  return <Navigate to={`/tickets?type=${type}`} replace />;
}

function LegacyDetail({ kind }: { kind: "work" | "claim" }) {
  const params = useParams();
  const id = kind === "work" ? params.workOrderId : params.claimId;
  return <Navigate to={`/tickets/${id}`} replace />;
}

export default function App() {
  return (
    <DirectoryProvider>
    <SessionProvider>
      <Router basename={pagesBuild ? undefined : import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <BomCatalogProvider>
          <PartCatalogProvider>
            <TicketCatalogProvider>
              <Routes>
                <Route path="/sign-in" element={<SignInPage />} />
                <Route element={<AppShell />}>
                  <Route path="/" element={<HomeRedirect />} />
                  <Route path="/bom" element={<Guard moduleId="bom"><BomListPage /></Guard>} />
                  <Route path="/bom/new" element={<Guard moduleId="bomWrite"><BomCreatePage /></Guard>} />
                  <Route path="/bom/:bomId/edit" element={<Guard moduleId="bomWrite"><BomCreatePage /></Guard>} />
                  <Route path="/bom/:bomId" element={<Guard moduleId="bom"><BomDetailPage /></Guard>} />
                  <Route path="/tickets" element={<Guard moduleId="tickets"><TicketListPage /></Guard>} />
                  <Route path="/tickets/new" element={<Guard moduleId="ticketCreate"><TicketCreatePage /></Guard>} />
                  <Route path="/tickets/:ticketId" element={<Guard moduleId="tickets"><TicketDetailPage /></Guard>} />
                  <Route path="/work-orders" element={<LegacyList type="swap" />} />
                  <Route path="/work-orders/new" element={<Navigate to="/tickets?type=swap&create=swap" replace />} />
                  <Route path="/work-orders/:workOrderId" element={<LegacyDetail kind="work" />} />
                  <Route path="/claims" element={<LegacyList type="claim" />} />
                  <Route path="/claims/new" element={<Navigate to="/tickets?type=claim&create=claim" replace />} />
                  <Route path="/claims/:claimId" element={<LegacyDetail kind="claim" />} />
                  <Route path="/parts" element={<Guard moduleId="parts"><PartListPage /></Guard>} />
                  <Route path="/parts/new" element={<Navigate to="/parts" replace />} />
                  <Route path="/parts/:partId" element={<Guard moduleId="parts"><PartDetailPage /></Guard>} />
                  <Route path="/docs" element={<Guard moduleId="docs"><DocListPage /></Guard>} />
                  <Route path="/docs/:docId" element={<Guard moduleId="docs"><DocDetailPage /></Guard>} />
                  <Route path="/firmware" element={<Guard moduleId="firmware"><FirmwareListPage /></Guard>} />
                  <Route path="/firmware/:versionId" element={<Guard moduleId="firmware"><FirmwareDetailPage /></Guard>} />
                  <Route path="/admin/users" element={<Guard moduleId="admin"><UserListPage /></Guard>} />
                  <Route path="/admin/users/:userId" element={<Guard moduleId="admin"><UserDetailPage /></Guard>} />
                  <Route path="/admin/roles" element={<Guard moduleId="admin"><RoleListPage /></Guard>} />
                  <Route path="/not-authorized" element={<NotAuthorizedPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </TicketCatalogProvider>
          </PartCatalogProvider>
        </BomCatalogProvider>
      </Router>
    </SessionProvider>
    </DirectoryProvider>
  );
}
