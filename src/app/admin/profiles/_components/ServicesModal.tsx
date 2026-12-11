import React from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardAction } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { VideoPlayer } from "@/components/media/VideoPlayer";
import { imageUrl } from "@/lib/media";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";

// tags / deliverables are free text from the app: either a JSON array or a comma/newline list.
function toList(value: unknown): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  const str = String(value).trim();
  if (str.startsWith("[")) {
    try {
      const parsed = JSON.parse(str);
      if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
    } catch {}
  }
  return str.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
}

function fmtPrice(paise: number) {
  return `₹${((paise || 0) / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function ServiceCard({ service: s }: { service: any }) {
  const video = s.videoUrl || s.exampleUrl;
  const tags = toList(s.tags);
  const deliverables = toList(s.deliverables);
  // category and subCategory are often identical; don't print it twice.
  const category = [...new Set([s.category, s.subCategory].filter(Boolean))].join(" › ");

  return (
    <Card className="flex-col sm:flex-row gap-0 py-0 overflow-hidden">
      <div className="sm:w-56 shrink-0 bg-black">
        {video ? (
          <VideoPlayer
            src={video}
            poster={imageUrl(s.thumbnailUrl, { w: 224, h: 398, dpr: 2 }) || undefined}
            controls
            preload="metadata"
            playsInline
            className="w-full h-full max-h-105 aspect-9/16 object-contain"
          />
        ) : s.thumbnailUrl ? (
          <img src={imageUrl(s.thumbnailUrl, { w: 224, h: 398, dpr: 2 })} alt={s.name} className="w-full aspect-9/16 object-cover" />
        ) : (
          <div className="w-full aspect-9/16 flex items-center justify-center text-xs text-muted-foreground bg-muted">
            No video
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0 flex flex-col gap-4 py-4">
        <CardHeader>
          <CardTitle className="text-base">{s.name}</CardTitle>
          {category && <CardDescription>{category}</CardDescription>}
          <CardAction>
            <span className="text-lg font-bold">{fmtPrice(s.price)}</span>
          </CardAction>
        </CardHeader>

        <CardContent className="flex flex-col gap-3">
          {s.deliveryTime && (
            <div>
              <Badge variant="secondary">Delivery: {s.deliveryTime}</Badge>
            </div>
          )}

          {s.description && (
            <p className="text-sm text-muted-foreground whitespace-pre-line">{s.description}</p>
          )}

          {deliverables.length > 0 && (
            <>
              <Separator />
              <div className="flex flex-col gap-1.5">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Deliverables</p>
                <ul className="list-disc pl-4 text-sm space-y-0.5">
                  {deliverables.map((d, i) => <li key={i}>{d}</li>)}
                </ul>
              </div>
            </>
          )}

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tags.map((t, i) => (
                <Badge key={i} variant="outline">#{t.replace(/^#/, "")}</Badge>
              ))}
            </div>
          )}

          {video && (
            <div>
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<a href={video} target="_blank" rel="noopener noreferrer" />}
              >
                Open video in new tab ↗
              </Button>
            </div>
          )}
        </CardContent>
      </div>
    </Card>
  );
}

export function ServicesModal({
  open,
  onOpenChange,
  handle,
  services,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  handle: string;
  services: any[];
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl p-0 gap-0">
        <DialogHeader className="p-4 pb-3">
          <DialogTitle>Services by @{handle}</DialogTitle>
          <DialogDescription>
            {services.length} {services.length === 1 ? "service" : "services"} listed by this creator
          </DialogDescription>
        </DialogHeader>
        <Separator />

        <ScrollArea className="**:data-[slot=scroll-area-viewport]:max-h-[75vh]">
          <div className="flex flex-col gap-4 p-4">
            {services.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>No services</EmptyTitle>
                  <EmptyDescription>This creator hasn't added any services yet.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              services.map((s) => <ServiceCard key={s.id} service={s} />)
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
