import type { Metadata } from "next";
import { PartnersPageClient } from "@/components/partners/partners-page-client";

export const metadata: Metadata = {
	title: "Usuarios y socios | Mizu",
	description:
		"Gestion y consulta de usuarios del tenant con busqueda por nombre o DUI y paginacion optimizada.",
};

export default function PartnersPage() {
	return <PartnersPageClient />;
}
