import { notFound } from "next/navigation";
import DepartmentsCanvaStudio from "@/components/DepartmentsCanvaStudio";
import { listStudioAssetsServer, readDepartmentsLayoutServer } from "@/lib/studioLayout";

export const dynamic = "force-dynamic";

export default async function DepartmentsStudioPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  const [initialConfig, initialAssets] = await Promise.all([
    readDepartmentsLayoutServer(),
    listStudioAssetsServer(),
  ]);

  return (
    <DepartmentsCanvaStudio
      initialConfig={initialConfig}
      initialAssets={initialAssets}
    />
  );
}
