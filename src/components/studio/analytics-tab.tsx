import { useQuery } from "@tanstack/react-query";
import { BarChart3, Eye, MousePointerClick, Percent, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import type { AnalyticsSummary } from "./types";

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[1]}/${parts[2]}`;
}

export function AnalyticsTab() {
  const analyticsQuery = useQuery({
    queryKey: ["analytics"],
    queryFn: async () => {
      const res = await api.api.profile.analytics.$get();
      if (!res.ok) {
        throw new Error("Failed to load analytics");
      }
      return (await res.json()) as AnalyticsSummary;
    },
  });

  if (analyticsQuery.isLoading) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-sm text-muted-foreground">
          Loading analytics...
        </CardContent>
      </Card>
    );
  }

  if (analyticsQuery.isError || !analyticsQuery.data) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <p className="text-sm text-muted-foreground">Could not load analytics.</p>
          <Button variant="outline" size="sm" onClick={() => void analyticsQuery.refetch()}>
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const data = analyticsQuery.data;
  const maxDailyValue = Math.max(
    1,
    ...data.daily.flatMap((bucket) => [bucket.views, bucket.clicks]),
  );
  const maxLinkClicks = Math.max(1, ...data.linkStats.map((item) => item.clickCount));

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Performance overview</h2>
          <p className="text-xs text-muted-foreground">
            Live profile views, outbound clicks, and last-7-days activity.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shrink-0"
          disabled={analyticsQuery.isFetching}
          onClick={() => void analyticsQuery.refetch()}
        >
          <RefreshCw className={`size-3.5 ${analyticsQuery.isFetching ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="pb-1">
            <CardDescription className="flex items-center gap-1.5 text-xs">
              <Eye className="size-3.5" />
              Total views
            </CardDescription>
            <CardTitle className="text-2xl">{data.totalViews}</CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-1">
            <CardDescription className="flex items-center gap-1.5 text-xs">
              <MousePointerClick className="size-3.5" />
              Total clicks
            </CardDescription>
            <CardTitle className="text-2xl">{data.totalClicks}</CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-1">
            <CardDescription className="flex items-center gap-1.5 text-xs">
              <Percent className="size-3.5" />
              Click-through rate
            </CardDescription>
            <CardTitle className="text-2xl">{data.ctr}%</CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-1">
            <CardDescription className="flex items-center gap-1.5 text-xs">
              <BarChart3 className="size-3.5" />
              Last 7 days
            </CardDescription>
            <CardTitle className="text-2xl">
              {data.last7DaysClicks}
              <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                clicks / {data.last7DaysViews} views
              </span>
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Last 7 days activity</CardTitle>
              <CardDescription>Daily profile views vs outbound link clicks (UTC).</CardDescription>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block size-2.5 rounded-xs bg-primary/40" />
                Views
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block size-2.5 rounded-xs bg-primary" />
                Clicks
              </span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid h-48 grid-cols-7 items-end gap-1 pt-4 sm:gap-2">
            {data.daily.map((day) => {
              const viewsHeight = Math.round((day.views / maxDailyValue) * 100);
              const clicksHeight = Math.round((day.clicks / maxDailyValue) * 100);
              return (
                <div key={day.date} className="flex h-full flex-col items-center justify-end gap-2">
                  <div className="flex h-full w-full items-end justify-center gap-1">
                    <div
                      title={`${day.date}: ${day.views} views`}
                      style={{ height: `${Math.max(day.views > 0 ? 8 : 2, viewsHeight)}%` }}
                      className="w-2.5 rounded-t-sm bg-primary/35 transition-all sm:w-4"
                    />
                    <div
                      title={`${day.date}: ${day.clicks} clicks`}
                      style={{ height: `${Math.max(day.clicks > 0 ? 8 : 2, clicksHeight)}%` }}
                      className="w-2.5 rounded-t-sm bg-primary transition-all sm:w-4"
                    />
                  </div>
                  <div className="text-center">
                    <p className="text-[11px] font-medium text-muted-foreground">
                      {formatShortDate(day.date)}
                    </p>
                    <p className="text-[10px] leading-tight text-muted-foreground/80 tabular-nums">
                      <span>{day.views}v</span>
                      <span className="hidden sm:inline"> / </span>
                      <span className="block sm:inline">{day.clicks}c</span>
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Link performance</CardTitle>
          <CardDescription>Total outbound clicks per link.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {data.linkStats.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              Add links to start tracking clicks.
            </p>
          ) : (
            data.linkStats.map((item) => {
              const pct = Math.round((item.clickCount / maxLinkClicks) * 100);
              return (
                <div key={item.id} className="space-y-1.5 rounded-lg border border-border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="truncate text-sm font-medium">{item.title}</span>
                      {!item.isActive && <Badge variant="outline">Hidden</Badge>}
                    </div>
                    <span className="shrink-0 text-sm font-semibold">
                      {item.clickCount} {item.clickCount === 1 ? "click" : "clicks"}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      style={{ width: `${item.clickCount > 0 ? Math.max(4, pct) : 0}%` }}
                      className="h-full rounded-full bg-primary transition-all"
                    />
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
