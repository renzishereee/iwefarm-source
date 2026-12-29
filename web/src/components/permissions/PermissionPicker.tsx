import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usersApi } from '@/lib/api';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronRight, Shield, RotateCcw } from 'lucide-react';

interface PermissionGroup {
  key: string;
  label: string;
  permissions: string[];
}

interface PermissionPickerProps {
  role: string;
  value: Record<string, boolean> | null;
  onChange: (permissions: Record<string, boolean> | null) => void;
  disabled?: boolean;
}

const PERM_ACTION_LABELS: Record<string, string> = {
  view: 'Xem',
  create: 'Tạo',
  edit: 'Sửa',
  delete: 'Xóa',
  manage: 'Quản lý',
};

function getActionLabel(permKey: string): string {
  const action = permKey.split('.').pop() || '';
  return PERM_ACTION_LABELS[action] || action;
}

export default function PermissionPicker({ role, value, onChange, disabled }: PermissionPickerProps) {
  const [expandedGroups, setExpandedGroups] = useState<string[]>([]);
  const [isCustomized, setIsCustomized] = useState(false);

  const { data: permData } = useQuery({
    queryKey: ['permission-defaults'],
    queryFn: () => usersApi.getPermissionDefaults(),
    staleTime: 60 * 60 * 1000,
  });

  const permissionGroups: PermissionGroup[] = permData?.data?.permissionGroups || [];
  const defaultPermissions: Record<string, Record<string, boolean>> = permData?.data?.defaultPermissions || {};

  const roleDefaults = defaultPermissions[role] || {};
  const currentPerms = value || roleDefaults;

  useEffect(() => {
    setIsCustomized(value !== null && value !== undefined);
  }, [value]);

  const toggleGroup = (groupKey: string) => {
    setExpandedGroups((prev) =>
      prev.includes(groupKey) ? prev.filter((k) => k !== groupKey) : [...prev, groupKey]
    );
  };

  const handlePermChange = (permKey: string, checked: boolean) => {
    const newPerms = { ...currentPerms, [permKey]: checked };
    onChange(newPerms);
    setIsCustomized(true);
  };

  const handleGroupToggle = (group: PermissionGroup, checked: boolean) => {
    const newPerms = { ...currentPerms };
    group.permissions.forEach((perm) => {
      newPerms[perm] = checked;
    });
    onChange(newPerms);
    setIsCustomized(true);
  };

  const resetToDefaults = () => {
    onChange(null);
    setIsCustomized(false);
  };

  const isGroupAllChecked = (group: PermissionGroup) =>
    group.permissions.every((p) => Boolean(currentPerms[p]));

  const isGroupPartialChecked = (group: PermissionGroup) =>
    group.permissions.some((p) => Boolean(currentPerms[p])) && !isGroupAllChecked(group);

  const totalEnabled = Object.values(currentPerms).filter(Boolean).length;

  if (!permData) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary" />
        Đang tải cấu hình quyền...
      </div>
    );
  }

  if (role === 'admin') {
    return (
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-emerald-600" />
          <span className="font-medium text-emerald-700">Quản trị viên có tất cả quyền</span>
        </div>
        <p className="text-sm text-emerald-600 mt-1">
          Không thể tùy chỉnh quyền cho tài khoản admin.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">
            Phân quyền chi tiết
          </span>
          <Badge variant="outline" className="text-xs">
            {totalEnabled} quyền
          </Badge>
          {isCustomized && (
            <Badge variant="secondary" className="text-xs bg-amber-100 text-amber-700">
              Tùy chỉnh
            </Badge>
          )}
        </div>
        {isCustomized && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={resetToDefaults}
            className="text-xs h-7"
            disabled={disabled}
          >
            <RotateCcw className="h-3 w-3 mr-1" />
            Đặt lại mặc định
          </Button>
        )}
      </div>

      <div className="rounded-lg border divide-y max-h-[400px] overflow-y-auto">
        {permissionGroups.map((group) => {
          const isExpanded = expandedGroups.includes(group.key);
          const allChecked = isGroupAllChecked(group);
          const partialChecked = isGroupPartialChecked(group);

          return (
            <div key={group.key}>
              <div
                className="flex items-center gap-3 px-3 py-2.5 hover:bg-muted/50 cursor-pointer select-none"
                onClick={() => toggleGroup(group.key)}
              >
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                )}

                <Checkbox
                  checked={allChecked}
                  ref={(el) => {
                    if (el) {
                      (el as any).indeterminate = partialChecked;
                    }
                  }}
                  onCheckedChange={(checked) => {
                    handleGroupToggle(group, Boolean(checked));
                  }}
                  onClick={(e) => e.stopPropagation()}
                  disabled={disabled}
                  className="shrink-0"
                />

                <span className="text-sm font-medium flex-1">{group.label}</span>

                <span className="text-xs text-muted-foreground">
                  {group.permissions.filter((p) => Boolean(currentPerms[p])).length}/{group.permissions.length}
                </span>
              </div>

              {isExpanded && (
                <div className="px-10 pb-2.5 pt-0.5 space-y-1.5 bg-muted/20">
                  {group.permissions.map((permKey) => (
                    <div key={permKey} className="flex items-center gap-2">
                      <Checkbox
                        id={`perm-${permKey}`}
                        checked={Boolean(currentPerms[permKey])}
                        onCheckedChange={(checked) => handlePermChange(permKey, Boolean(checked))}
                        disabled={disabled}
                      />
                      <Label
                        htmlFor={`perm-${permKey}`}
                        className="text-sm cursor-pointer select-none"
                      >
                        {getActionLabel(permKey)}
                      </Label>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
