'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { 
  Settings2, 
  Moon, 
  Bell, 
  Globe, 
  Shield, 
  Zap 
} from 'lucide-react';

// Temporary Switch component until we create the proper one
function Switch() {
  return (
    <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-neutral-800 hover:bg-neutral-700">
      <span className="translate-x-1 inline-block h-4 w-4 transform rounded-full bg-white transition" />
    </button>
  );
}

export default function SettingsPage() {
  return (
    <SettingsContent />
  );
}

export function SettingsContent() {
  return (
    <div className="p-6 max-w-2xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings2 className="size-5" />
            Settings
          </CardTitle>
          <CardDescription>
            Manage your application preferences and settings
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Appearance */}
          <div className="space-y-4">
            <h3 className="font-medium flex items-center gap-2">
              <Moon className="size-4" />
              Appearance
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Dark Mode</Label>
                  <p className="text-sm text-muted-foreground">
                    Switch between light and dark themes
                  </p>
                </div>
                <Switch />
              </div>
            </div>
          </div>

          {/* Notifications */}
          <div className="space-y-4 pt-6 border-t border-border">
            <h3 className="font-medium flex items-center gap-2">
              <Bell className="size-4" />
              Notifications
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Push Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive notifications about updates and activity
                  </p>
                </div>
                <Switch />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Email Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive email updates about your tasks
                  </p>
                </div>
                <Switch />
              </div>
            </div>
          </div>

          {/* Language */}
          <div className="space-y-4 pt-6 border-t border-border">
            <h3 className="font-medium flex items-center gap-2">
              <Globe className="size-4" />
              Language & Region
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Language</Label>
                  <p className="text-sm text-muted-foreground">
                    Choose your preferred language
                  </p>
                </div>
                <Button variant="outline">English</Button>
              </div>
            </div>
          </div>

          {/* Security */}
          <div className="space-y-4 pt-6 border-t border-border">
            <h3 className="font-medium flex items-center gap-2">
              <Shield className="size-4" />
              Security
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Two-Factor Authentication</Label>
                  <p className="text-sm text-muted-foreground">
                    Add an extra layer of security to your account
                  </p>
                </div>
                <Switch />
              </div>
            </div>
          </div>

          {/* Performance */}
          <div className="space-y-4 pt-6 border-t border-border">
            <h3 className="font-medium flex items-center gap-2">
              <Zap className="size-4" />
              Performance
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Enable Hardware Acceleration</Label>
                  <p className="text-sm text-muted-foreground">
                    Use your GPU to improve app performance
                  </p>
                </div>
                <Switch />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Reduce Animations</Label>
                  <p className="text-sm text-muted-foreground">
                    Minimize animations for better performance
                  </p>
                </div>
                <Switch />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 