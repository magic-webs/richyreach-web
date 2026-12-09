"use client";

import { useParams } from "next/navigation";
import { ListingDetail } from "../../profiles/_components/ListingDetail";

export default function AdminArenaDetailPage() {
  const { id } = useParams<{ id: string }>();
  return <ListingDetail kind="arena" id={id} />;
}
