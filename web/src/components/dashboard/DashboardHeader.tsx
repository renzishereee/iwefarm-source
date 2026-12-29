import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { SidebarTrigger } from '@/components/ui/sidebar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  User,
  Settings,
  LogOut,
  Home,
  Bell,
  Languages
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import languages from '@/configs/languages';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { useTranslation } from 'react-i18next';
import UserNotificationBell from '@/components/notifications/UserNotificationBell';


export const DashboardHeader = () => {
  const { user, logout } = useAuth();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const roleLabel = {
    admin: 'Quản trị viên',
    provider: 'Nhà cung cấp',
    staff: 'Nhân viên',
    manager: 'Quản lý',
    user: 'Người dùng',
  }[user?.role || ''] || user?.role;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="flex h-16 items-center justify-between border-b border-border bg-background px-3 md:px-6 sticky top-0 z-50 w-full">
      <div className="flex items-center space-x-2 md:space-x-4 min-w-0 flex-1">
        <SidebarTrigger />
        <div className="min-w-0 flex-1">
          <h1 className="text-base md:text-lg font-semibold truncate">{t('adminheader.dashboard')}</h1>
          <p className="text-xs md:text-sm text-muted-foreground truncate">
            {t('adminheader.welcome', { name: user?.full_name || '' })}
          </p>
        </div>
      </div>

      <div className="flex items-center space-x-2 md:space-x-4 flex-shrink-0">
        <UserNotificationBell />

        <Button asChild variant="outline" size="sm" className="md:hidden">
          <Link to="/">
            <Home className="h-4 w-4" />
          </Link>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-10 w-10 rounded-full">
              <Avatar className="h-10 w-10">
                <AvatarImage src={user?.avatar_url} alt={user?.full_name} />
                <AvatarFallback className="bg-gradient-primary text-primary-foreground">
                  {user?.full_name?.charAt(0)?.toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56 z-[60]" align="end" forceMount>
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">{user?.full_name}</p>
                <p className="text-xs leading-none text-muted-foreground">
                  {user?.email}
                </p>
                <Badge variant="outline" className="w-fit mt-1">
                  {roleLabel}
                </Badge>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate('/profile')}>
              <User className="mr-2 h-4 w-4" />
              <span>{t('adminheader.profile')}</span>
            </DropdownMenuItem>
            {user?.role === 'admin' && (
              <DropdownMenuItem onClick={() => navigate('/dashboard/settings')}>
                <Settings className="mr-2 h-4 w-4" />
                <span>{t('adminheader.settings')}</span>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <div className="flex items-center w-full px-2 py-1.5">
                <Languages className="mr-2 h-4 w-4 flex-shrink-0" />
                <Select
                  value={i18n.language}
                  onValueChange={(value) => {
                    i18n.changeLanguage(value);
                    localStorage.setItem("language", value);
                  }}
                >
                  <SelectTrigger className="border-0 shadow-none p-0 h-auto bg-transparent focus:ring-0 flex-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="z-[80]">
                    {languages.map((lang) => (
                      <SelectItem key={lang.code} value={lang.code}>
                        {lang.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              <span>{t('adminheader.logout')}</span>
            </DropdownMenuItem>

          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};
