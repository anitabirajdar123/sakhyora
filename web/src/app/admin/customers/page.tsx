import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/session";
import { RoleSelect } from "@/components/admin/PeopleTools";
import { buttonClass } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Admin · Customers", robots: { index: false } };

type U = { id: string; email: string; full_name: string; phone: string | null; city: string | null; role: string; created_at: string; orders: number; total: number };

export default async function AdminCustomers({ searchParams }: { searchParams: Promise<{ q?: string; role?: string; page?: string }> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const me = await getMe();
  const supabase = await createClient();
  const { data } = await supabase.rpc("admin_list_users", { p_q: sp.q || null, p_role: sp.role || null, p_limit: 50, p_offset: (page - 1) * 50 });
  const rows = (data ?? []) as U[];
  const total = rows[0]?.total ?? 0;

  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-semibold text-plum">Customers & accounts</h1>
      <form className="flex flex-wrap gap-2" action="/admin/customers">
        <input name="q" defaultValue={sp.q} placeholder="Search name, email or mobile" className="h-11 min-w-[14rem] flex-1 rounded-full border border-line px-4 text-sm outline-none focus:border-plum" />
        <select name="role" defaultValue={sp.role ?? ""} className="h-11 rounded-full border border-line px-4 text-sm">
          <option value="">Everyone</option><option value="customer">Customers</option><option value="seller">Sellers</option><option value="admin">Admins</option>
        </select>
        <button className={buttonClass("primary", "md")}>Search</button>
      </form>
      <p className="text-sm text-muted">{total} accounts. Changing a role takes effect at once — give admin only to people you trust.</p>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-line text-xs uppercase text-muted"><tr><th className="p-4">Name</th><th>Email</th><th>Mobile</th><th>City</th><th>Orders</th><th>Joined</th><th className="p-4">Role</th></tr></thead>
          <tbody className="divide-y divide-line">
            {rows.map((u) => (
              <tr key={u.id}>
                <td className="p-4 font-semibold text-ink">{u.full_name || "—"}{u.id === me?.id && <span className="ml-1 text-xs text-muted">(you)</span>}</td>
                <td>{u.email}</td><td>{u.phone ?? "—"}</td><td>{u.city ?? "—"}</td><td>{u.orders}</td>
                <td className="text-xs text-muted">{new Date(u.created_at).toLocaleDateString("en-IN")}</td>
                <td className="p-4"><RoleSelect userId={u.id} role={u.role} self={u.id === me?.id} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-8 text-center text-muted">No accounts match.</p>}
      </div>
      {total > 50 && (
        <div className="flex justify-center gap-3">
          {page > 1 && <Link className={buttonClass("outline", "sm")} href={`/admin/customers?page=${page - 1}&q=${sp.q ?? ""}&role=${sp.role ?? ""}`}>Previous</Link>}
          {page * 50 < total && <Link className={buttonClass("outline", "sm")} href={`/admin/customers?page=${page + 1}&q=${sp.q ?? ""}&role=${sp.role ?? ""}`}>Next</Link>}
        </div>
      )}
    </div>
  );
}
