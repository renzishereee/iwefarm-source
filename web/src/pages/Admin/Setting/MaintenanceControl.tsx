import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { settingsApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, Loader2, Wrench } from "lucide-react";

const KEY_ENABLED = "app_maintenance_enabled";
const KEY_TITLE = "app_maintenance_title";
const KEY_MESSAGE = "app_maintenance_message";
const KEY_WEB_URL = "app_maintenance_web_url";

const DEFAULT_TITLE = "iWE FARM đang cập nhật hệ thống";
const DEFAULT_MESSAGE =
  "Trong thời gian cập nhật, Quý khách vui lòng sử dụng phiên bản Web tại iwefarm.vn.\nXin cảm ơn Quý khách!";

export default function MaintenanceControl() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [enabled, setEnabled] = useState(false);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [webUrl, setWebUrl] = useState("");

  const { data: settingsData, isLoading } = useQuery({
    queryKey: ["settings", "maintenance"],
    queryFn: () => settingsApi.getSettings({ page: 1, limit: 1000 }),
  });

  useEffect(() => {
    const map = new Map<string, any>((settingsData?.data || []).map((s: any) => [s.key, s]));
    const rawEnabled = (map.get(KEY_ENABLED)?.value || "").toString().toLowerCase();
    setEnabled(rawEnabled === "true" || rawEnabled === "1");
    setTitle(map.get(KEY_TITLE)?.value ?? DEFAULT_TITLE);
    setMessage(map.get(KEY_MESSAGE)?.value ?? DEFAULT_MESSAGE);
    setWebUrl(map.get(KEY_WEB_URL)?.value ?? "https://iwefarm.vn");
  }, [settingsData]);

  const upsert = async (key: string, value: string, type = "string") => {
    const exists = (settingsData?.data || []).some((s: any) => s.key === key);
    const payload = { value, is_public: true, type, description: "Khoá bảo trì app" };
    if (exists) return settingsApi.updateSetting(key, payload);
    return settingsApi.createSetting({ key, ...payload });
  };

  const toggleMutation = useMutation({
    mutationFn: (next: boolean) => upsert(KEY_ENABLED, next ? "true" : "false", "boolean"),
    onSuccess: (_res, next) => {
      queryClient.invalidateQueries({ queryKey: ["settings"] });
      queryClient.invalidateQueries({ queryKey: ["public-settings"] });
      toast({ title: next ? "Đã BẬT khoá bảo trì — app mobile bị chặn" : "Đã TẮT khoá bảo trì — app hoạt động lại" });
    },
    onError: (err: any) => {
      setEnabled((prev) => !prev);
      toast({ title: "Lỗi", description: err?.response?.data?.message || "Không đổi được trạng thái", variant: "destructive" });
    },
  });

  const saveContentMutation = useMutation({
    mutationFn: async () => {
      await Promise.all([
        upsert(KEY_TITLE, title),
        upsert(KEY_MESSAGE, message),
        upsert(KEY_WEB_URL, webUrl),
      ]);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings"] });
      queryClient.invalidateQueries({ queryKey: ["public-settings"] });
      toast({ title: "Đã lưu nội dung thông báo bảo trì" });
    },
    onError: (err: any) =>
      toast({ title: "Lỗi", description: err?.response?.data?.message || "Không lưu được", variant: "destructive" }),
  });

  return (
    <Card className={enabled ? "border-red-300" : ""}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wrench className="h-5 w-5 text-amber-600" />
          Khoá bảo trì App (kill switch)
        </CardTitle>
        <CardDescription>
          Bật để chặn toàn bộ app mobile (hiện màn thông báo bảo trì). Áp dụng ngay khi người dùng mở/ quay lại app. Web không bị ảnh hưởng.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin" /></div>
        ) : (
          <>
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div>
                <p className="font-medium">Trạng thái: {enabled ? <span className="text-red-600">ĐANG BẬT (app bị khoá)</span> : <span className="text-green-600">Tắt (app hoạt động)</span>}</p>
                <p className="text-sm text-muted-foreground">Gạt để bật/tắt ngay lập tức.</p>
              </div>
              <Switch
                checked={enabled}
                disabled={toggleMutation.isPending}
                onCheckedChange={(v) => { setEnabled(v); toggleMutation.mutate(v); }}
              />
            </div>

            {enabled && (
              <div className="flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">
                <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>App mobile đang bị khoá. Người dùng không vào được cho tới khi anh tắt khoá này.</span>
              </div>
            )}

            <div>
              <label className="text-sm font-medium block mb-1">Tiêu đề</label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={DEFAULT_TITLE} />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">Nội dung thông báo</label>
              <Textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={DEFAULT_MESSAGE} />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">Link Web (nút "Mở phiên bản Web")</label>
              <Input value={webUrl} onChange={(e) => setWebUrl(e.target.value)} placeholder="https://iwefarm.vn" />
            </div>

            <div className="flex justify-end">
              <Button onClick={() => saveContentMutation.mutate()} disabled={saveContentMutation.isPending}>
                {saveContentMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Lưu nội dung
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
