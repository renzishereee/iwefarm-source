import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { settingsApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { FileText, Loader2 } from "lucide-react";
import { SITE_CONTENT_GROUPS, SITE_CONTENT_KEYS } from "@/config/siteContent";

export default function SiteContentEditor() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [values, setValues] = useState<Record<string, string>>({});

  const { data: settingsData, isLoading } = useQuery({
    queryKey: ["settings", "site-content"],
    queryFn: () => settingsApi.getSettings({ page: 1, limit: 1000 }),
  });

  useEffect(() => {
    const existing = new Map<string, any>((settingsData?.data || []).map((s: any) => [s.key, s]));
    const init: Record<string, string> = {};
    for (const group of SITE_CONTENT_GROUPS) {
      for (const item of group.items) {
        const found = existing.get(item.key);
        init[item.key] = found?.value ?? item.defaultValue ?? "";
      }
    }
    setValues(init);
  }, [settingsData]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const existing = new Map<string, any>((settingsData?.data || []).map((s: any) => [s.key, s]));
      const allItems = SITE_CONTENT_GROUPS.flatMap((g) => g.items);
      await Promise.all(
        allItems.map((item) => {
          const value = values[item.key] ?? "";
          const payload = { value, is_public: true, type: "string", description: item.label };
          if (existing.has(item.key)) {
            return settingsApi.updateSetting(item.key, payload);
          }
          return settingsApi.createSetting({ key: item.key, ...payload });
        })
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings"] });
      queryClient.invalidateQueries({ queryKey: ["public-settings"] });
      toast({ title: "Đã lưu nội dung hiển thị" });
    },
    onError: (err: any) =>
      toast({
        title: "Lỗi",
        description: err?.response?.data?.message || "Không thể lưu nội dung",
        variant: "destructive",
      }),
  });

  const setVal = (key: string, v: string) => setValues((prev) => ({ ...prev, [key]: v }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-primary" />
          Nội dung hiển thị
        </CardTitle>
        <CardDescription>
          Sửa tiêu đề, tên phí, hướng dẫn thanh toán, thông tin thương hiệu hiển thị trên web. Lưu là áp dụng ngay,
          không cần deploy. (Lưu ý: nội dung trong app mobile và email được quản lý riêng.)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {isLoading ? (
          <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin" /></div>
        ) : (
          <>
            {SITE_CONTENT_GROUPS.map((group) => (
              <div key={group.id} className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">{group.title}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {group.items.map((item) => (
                    <div key={item.key} className={item.multiline ? "md:col-span-2" : ""}>
                      <label className="text-sm font-medium block mb-1">
                        {item.label}
                        {item.hint ? <span className="text-xs text-muted-foreground font-normal ml-2">({item.hint})</span> : null}
                      </label>
                      {item.multiline ? (
                        <Textarea
                          rows={3}
                          value={values[item.key] ?? ""}
                          onChange={(e) => setVal(item.key, e.target.value)}
                          placeholder={item.defaultValue}
                        />
                      ) : (
                        <Input
                          value={values[item.key] ?? ""}
                          onChange={(e) => setVal(item.key, e.target.value)}
                          placeholder={item.defaultValue}
                        />
                      )}
                      <p className="text-[11px] text-muted-foreground mt-1">key: <code>{item.key}</code></p>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <div className="flex justify-end">
              <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending} className="bg-gradient-primary">
                {saveMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Lưu nội dung
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
