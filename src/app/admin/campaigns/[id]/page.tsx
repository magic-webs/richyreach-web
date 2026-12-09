"use client";

import { useParams } from "next/navigation";
import { ListingDetail } from "../../profiles/_components/ListingDetail";

export default function AdminCampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  return <ListingDetail kind="campaign" id={id} />;
}
