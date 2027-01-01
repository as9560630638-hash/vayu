import PublicNavbar from "@/components/PublicNavbar";
import PublicFooter from "@/components/PublicFooter";
import FloatingSideMenu from "@/components/FloatingSideMenu";
import DepartmentsStage from "@/components/DepartmentsStage";
import { readDepartmentsLayoutServer } from "@/lib/studioLayout";

export const dynamic = "force-dynamic";

type DepartmentsPageProps = {
  searchParams?: Promise<{ dept?: string }>;
};

export default async function DepartmentsPage({ searchParams }: DepartmentsPageProps) {
  const [params, studioConfig] = await Promise.all([
    searchParams ? searchParams : Promise.resolve(undefined),
    readDepartmentsLayoutServer(),
  ]);

  const q = params?.dept?.toLowerCase();
  const normalizedQ = q === "vehicle-dynamic" ? "vehicle-dynamics" : q;
  const matched = normalizedQ
    ? studioConfig.departments.find(
        (d) => d.slug === normalizedQ || d.name.toLowerCase() === normalizedQ
      )
    : undefined;

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: "var(--bg)", color: "var(--ink)" }}
    >
      <PublicNavbar />
      <FloatingSideMenu />
      <main className="flex-1 flex flex-col">
        <DepartmentsStage
          initialDeptSlug={matched?.slug ?? null}
          studioConfig={studioConfig}
          showStudioLink={process.env.NODE_ENV === "development"}
        />
      </main>
      <PublicFooter />
    </div>
  );
}
