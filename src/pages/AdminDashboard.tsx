import { useState, useEffect, useCallback } from "react";
import AdminSidebar, { type AdminPage } from "@/components/admin/AdminSidebar";
import DashboardHome from "@/components/admin/DashboardHome";
import UsersClients from "@/components/admin/UsersClients";
import PermissionManager from "@/components/admin/PermissionManager";
import ClientList from "@/components/admin/ClientList";
import ClientBusinessView from "@/components/admin/ClientBusinessView";
import BusinessDetailPage from "@/components/admin/BusinessDetailPage";
import DocumentModule from "@/components/admin/DocumentModule";
import ComplianceModule from "@/components/admin/ComplianceModule";
import DSCManagementModule from "@/components/admin/DSCManagementModule";
import SmartAlertDialog from "@/components/admin/SmartAlertDialog";
import GlobalSearch from "@/components/GlobalSearch";
import TicketModule from "@/components/admin/TicketModule";
import InvoiceModule from "@/components/admin/InvoiceModule";
import CredentialManager from "@/components/admin/CredentialManager";
import ModuleStub from "@/components/admin/modules/ModuleStub";
import { motion } from "framer-motion";
import { Settings, Layers } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Client, Business, Compliance, DocumentFolder, DocumentSubfolder, DocumentFile, ActivityLog, Profile } from "@/lib/supabase-types";
import type { TicketRecord } from "@/components/admin/TicketModule";
import type { InvoiceRecord, InvoiceItemRecord } from "@/components/admin/InvoiceModule";

const AdminDashboard = () => {
  const [activePage, setActivePage] = useState<AdminPage>("dashboard");

  const [clients, setClients] = useState<Client[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [compliance, setCompliance] = useState<Compliance[]>([]);
  const [folders, setFolders] = useState<DocumentFolder[]>([]);
  const [subfolders, setSubfolders] = useState<DocumentSubfolder[]>([]);
  const [files, setFiles] = useState<DocumentFile[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [tickets, setTickets] = useState<TicketRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [invoiceItems, setInvoiceItems] = useState<InvoiceItemRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [businessView, setBusinessView] = useState<"list" | "businesses" | "detail">("list");

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, bRes, compRes, fRes, sfRes, dfRes, aRes, pRes, tRes, iRes, iiRes] = await Promise.all([
        (supabase as any).from("clients").select("*").order("created_at", { ascending: false }),
        (supabase as any).from("businesses").select("*").order("created_at", { ascending: false }),
        (supabase as any).from("compliance").select("*").order("next_due_date", { ascending: true }),
        (supabase as any).from("document_folders").select("*"),
        (supabase as any).from("document_subfolders").select("*"),
        (supabase as any).from("document_files").select("*"),
        (supabase as any).from("activity_logs").select("*").order("created_at", { ascending: false }).limit(20),
        (supabase as any).from("profiles").select("*"),
        (supabase as any).from("tickets").select("*").order("created_at", { ascending: false }),
        (supabase as any).from("invoices").select("*").order("created_at", { ascending: false }),
        (supabase as any).from("invoice_items").select("*"),
      ]);
      if (cRes.data) setClients(cRes.data);
      if (bRes.data) setBusinesses(bRes.data);
      if (compRes.data) setCompliance(compRes.data);
      if (fRes.data) setFolders(fRes.data);
      if (sfRes.data) setSubfolders(sfRes.data);
      if (dfRes.data) setFiles(dfRes.data);
      if (aRes.data) setActivityLogs(aRes.data);
      if (pRes.data) setProfiles(pRes.data);
      if (tRes.data) setTickets(tRes.data);
      if (iRes.data) setInvoices(iRes.data);
      if (iiRes.data) setInvoiceItems(iiRes.data);
    } catch (err) {
      console.error("Failed to fetch data:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const logActivity = async (action: string, detail: string, entityType?: string, entityId?: string) => {
    try {
      await (supabase as any).from("activity_logs").insert({ action, detail, entity_type: entityType, entity_id: entityId });
    } catch {}
  };

  const handleAddClient = async (data: { client_name: string; email: string; phone: string }) => {
    try {
      const { error } = await (supabase as any).from("clients").insert(data);
      if (error) throw error;
      toast.success("Client added successfully");
      await logActivity("Client created", data.client_name, "client");
      fetchAll();
    } catch (err: any) { toast.error("Failed to add client: " + err.message); }
  };

  const handleAddBusiness = async (data: any) => {
    try {
      const { error } = await (supabase as any).from("businesses").insert(data);
      if (error) throw error;
      toast.success("Business added — folders & compliance auto-created");
      await logActivity("Business created", data.business_name, "business");
      fetchAll();
    } catch (err: any) { toast.error("Failed: " + err.message); }
  };

  const handleEditBusiness = async (id: string, data: Partial<Business>) => {
    try {
      const { error } = await (supabase as any).from("businesses").update(data).eq("id", id);
      if (error) throw error;
      toast.success("Business updated");
      await logActivity("Business updated", data.business_name || "", "business", id);
      fetchAll();
    } catch (err: any) { toast.error("Failed: " + err.message); }
  };

  const handleSoftDeleteBusiness = async (id: string) => {
    try {
      const { error } = await (supabase as any).from("businesses").update({ deleted_at: new Date().toISOString(), status: "Inactive" }).eq("id", id);
      if (error) throw error;
      toast.success("Business archived");
      await logActivity("Business archived", "", "business", id);
      setBusinessView("businesses");
      fetchAll();
    } catch (err: any) { toast.error("Failed: " + err.message); }
  };

  const renderPage = () => {
    switch (activePage) {
      case "dashboard":
        return <DashboardHome clients={clients} businesses={businesses} compliance={compliance} activityLogs={activityLogs} subfolders={subfolders} files={files} onNavigate={setActivePage} tickets={tickets} invoices={invoices} />;
      case "users":
        return <UsersClients />;
      case "businesses":
        if (businessView === "detail" && selectedBusiness) {
          return <BusinessDetailPage business={selectedBusiness} compliance={compliance} onBack={() => setBusinessView("businesses")} onEdit={handleEditBusiness} onSoftDelete={handleSoftDeleteBusiness} />;
        }
        if (businessView === "businesses" && selectedClient) {
          return <ClientBusinessView client={selectedClient} businesses={businesses} compliance={compliance} onBack={() => { setBusinessView("list"); setSelectedClient(null); }} onSelectBusiness={(b) => { setSelectedBusiness(b); setBusinessView("detail"); }} onAddBusiness={handleAddBusiness} />;
        }
        return <ClientList clients={clients} businesses={businesses} compliance={compliance} loading={loading} onSelectClient={(c) => { setSelectedClient(c); setBusinessView("businesses"); }} onAddClient={handleAddClient} />;
      case "roles":
        return <PermissionManager />;
      case "documents":
        return <DocumentModule clients={clients} businesses={businesses} folders={folders} subfolders={subfolders} files={files} compliance={compliance} onRefresh={fetchAll} />;
      case "compliance":
        return <ComplianceModule clients={clients} businesses={businesses} compliance={compliance} onRefresh={fetchAll} profiles={profiles} />;
      case "invoice-settings":
        return <InvoiceModule clients={clients} tickets={tickets} invoices={invoices} invoiceItems={invoiceItems} businesses={businesses} onRefresh={fetchAll} />;
      case "client-modules":
        return <ModuleStub title="Client Modules" description="Manage module access and permissions for your clients." icon={Layers} features={["Module Access", "Client Permissions", "Feature Toggles", "Usage Analytics"]} />;
      case "dsc":
        return <DSCManagementModule clients={clients} businesses={businesses} compliance={compliance} onRefresh={fetchAll} />;
      case "tickets":
        return <TicketModule clients={clients} businesses={businesses} tickets={tickets} profiles={profiles} onRefresh={fetchAll} />;
      case "credentials":
        return <CredentialManager clients={clients} businesses={businesses} />;
      default:
        return <DashboardHome clients={clients} businesses={businesses} compliance={compliance} activityLogs={activityLogs} subfolders={subfolders} files={files} onNavigate={setActivePage} tickets={tickets} invoices={invoices} />;
    }
  };

  useEffect(() => {
    if (activePage !== "businesses") {
      setBusinessView("list");
      setSelectedClient(null);
      setSelectedBusiness(null);
    }
  }, [activePage]);

  return (
    <div className="h-screen flex bg-background overflow-hidden">
      <AdminSidebar activePage={activePage} onPageChange={setActivePage} />
      <main className="flex-1 min-w-0 overflow-y-auto">
        <div className="sticky top-0 z-30 bg-background/90 backdrop-blur-xl border-b border-border px-4 md:px-6 lg:px-8 h-14 flex items-center gap-4">
          <div className="ml-12 md:ml-0 flex-1 max-w-md">
            <GlobalSearch onNavigate={(page) => setActivePage(page as AdminPage)} />
          </div>
        </div>
        <motion.div key={activePage} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
          {renderPage()}
        </motion.div>
      </main>
      <SmartAlertDialog compliance={compliance} subfolders={subfolders} files={files} onNavigateCompliance={() => setActivePage("compliance")} />
    </div>
  );
};

export default AdminDashboard;
