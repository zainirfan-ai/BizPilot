"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy, ExternalLink, Loader2, ShieldAlert, Sparkles, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { useProfile } from "@/hooks/use-profile";
import { generateStrongPassword } from "@/lib/password";
import { useTheme } from "@/components/providers";
import { CURRENCIES } from "@/lib/format";
import { THEMES } from "@/lib/themes";
import { profileUpdateSchema } from "@/lib/validators";
import { cn } from "@/lib/utils";
import type { ApiResponse, Profile } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type ProfileFormValues = z.infer<typeof profileUpdateSchema>;

const passwordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(8, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type PasswordFormValues = z.infer<typeof passwordSchema>;

export default function SettingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { theme, setTheme } = useTheme();
  const { profile, isLoading } = useProfile();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [confirmWord, setConfirmWord] = useState("");
  const [deletingData, setDeletingData] = useState(false);
  const [demoAction, setDemoAction] = useState<"load" | "remove" | null>(null);
  const [publicChatUrl, setPublicChatUrl] = useState("");

  useEffect(() => {
    if (profile?.id) {
      setPublicChatUrl(`${window.location.origin}/chat/${profile.id}`);
    }
  }, [profile?.id]);

  const {
    data: demoStatus,
    isLoading: checkingDemoStatus,
    isError: demoStatusError,
    refetch: refetchDemoStatus,
  } = useQuery<{ hasDemoData: boolean }>({
    queryKey: ["demo-data"],
    queryFn: async () => {
      const res = await fetch("/api/seed");
      const json = (await res.json()) as ApiResponse<{ hasDemoData: boolean }>;
      if (!res.ok || !json.data) {
        throw new Error(json.error?.message || "Failed to check demo data");
      }
      return json.data;
    },
  });

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      full_name: "",
      business_name: "",
      currency: "PKR",
    },
  });

  useEffect(() => {
    if (profile) {
      profileForm.reset({
        full_name: profile.full_name ?? "",
        business_name: profile.business_name ?? "",
        currency: profile.currency ?? "PKR",
      });
    }
  }, [profile, profileForm]);

  const updateProfileMutation = useMutation({
    mutationFn: async (values: ProfileFormValues) => {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = (await res.json()) as ApiResponse<Profile>;
      if (!res.ok || !json.data) {
        throw new Error(json.error?.message || "Failed to save profile");
      }
      return json.data;
    },
    onSuccess: () => {
      toast.success("Profile updated");
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
      router.refresh();
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });

  const passwordForm = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const handleSuggestNewPassword = async () => {
    const suggested = generateStrongPassword(14);
    passwordForm.setValue("password", suggested, { shouldValidate: true });
    passwordForm.setValue("confirmPassword", suggested, { shouldValidate: true });
    try {
      await navigator.clipboard.writeText(suggested);
      toast.success(`Suggested password copied: ${suggested}`);
    } catch {
      toast.success(`Suggested password filled: ${suggested}`);
    }
  };

  const handleChangePassword = async (values: PasswordFormValues) => {
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: values.password });
    if (error) {
      toast.error(error.message || "Failed to update password");
      return;
    }
    toast.success("Password updated");
    passwordForm.reset();
  };

  const handleDemoData = async (action: "load" | "remove") => {
    setDemoAction(action);
    try {
      const res = await fetch("/api/seed", {
        method: action === "load" ? "POST" : "DELETE",
      });
      const json = (await res.json()) as ApiResponse<
        { seeded: boolean; message: string } | { removed: boolean }
      >;
      if (!res.ok || !json.data) {
        throw new Error(json.error?.message || `Failed to ${action} demo data`);
      }
      if (action === "load" && "seeded" in json.data) {
        if (json.data.seeded) {
          toast.success(json.data.message);
        } else {
          toast.info(json.data.message);
        }
      } else {
        toast.success("Demo data removed");
      }
      await Promise.all(
        ["demo-data", "products", "customers", "orders", "dashboard", "reports"].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey: [queryKey] })
        )
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Failed to ${action} demo data`);
    } finally {
      setDemoAction(null);
    }
  };

  const handleDeleteAllData = async () => {
    if (confirmWord !== "DELETE") return;
    setDeletingData(true);
    try {
      const res = await fetch("/api/profile", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "DELETE" }),
      });
      const json = (await res.json()) as ApiResponse<{ cleared: boolean }>;
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to clear data");
      }
      queryClient.clear();
      toast.success("All business data cleared");
      setDeleteDialogOpen(false);
      setConfirmWord("");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to clear data");
    } finally {
      setDeletingData(false);
    }
  };

  const handleCopyPublicChatLink = async () => {
    try {
      await navigator.clipboard.writeText(publicChatUrl);
      toast.success("Customer chat link copied");
    } catch {
      toast.error("Could not copy the customer chat link");
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight">Settings</h2>
        <p className="text-sm text-muted-foreground">
          Manage your shop profile, appearance theme, and account security.
        </p>
      </div>

      <Tabs defaultValue="profile" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3 sm:w-[360px]">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
          <TabsTrigger value="account">Account</TabsTrigger>
        </TabsList>

        {/* PROFILE TAB */}
        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>Shop Profile</CardTitle>
              <CardDescription>
                This information appears on invoices and helps personalize your AI assistant.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-4">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-1/2" />
                </div>
              ) : (
                <form
                  onSubmit={profileForm.handleSubmit((vals) => updateProfileMutation.mutate(vals))}
                  className="space-y-4"
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="full_name">Full name</Label>
                    <Input
                      id="full_name"
                      className="h-10"
                      {...profileForm.register("full_name")}
                    />
                    {profileForm.formState.errors.full_name && (
                      <p className="text-xs text-destructive">
                        {profileForm.formState.errors.full_name.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="business_name">Business name</Label>
                    <Input
                      id="business_name"
                      className="h-10"
                      {...profileForm.register("business_name")}
                    />
                    {profileForm.formState.errors.business_name && (
                      <p className="text-xs text-destructive">
                        {profileForm.formState.errors.business_name.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="currency">Currency</Label>
                    <Select
                      value={profileForm.watch("currency") ?? "PKR"}
                      onValueChange={(val) =>
                        profileForm.setValue(
                          "currency",
                          val as ProfileFormValues["currency"],
                          { shouldDirty: true }
                        )
                      }
                    >
                      <SelectTrigger id="currency" className="h-10 w-full sm:w-72">
                        <SelectValue placeholder="Select currency" />
                      </SelectTrigger>
                      <SelectContent>
                        {CURRENCIES.map((c) => (
                          <SelectItem key={c.code} value={c.code}>
                            {c.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <Button type="submit" disabled={updateProfileMutation.isPending}>
                    {updateProfileMutation.isPending && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Save changes
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>

          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Customer chat</CardTitle>
              <CardDescription>
                Share a public page where customers can browse active products and ask questions
                about your shop.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input
                readOnly
                aria-label="Public customer chat link"
                value={publicChatUrl}
                placeholder="Loading your shop link..."
                className="h-10"
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  disabled={!publicChatUrl}
                  render={
                    <a href={publicChatUrl || undefined} target="_blank" rel="noreferrer" />
                  }
                >
                  <ExternalLink className="mr-2 h-4 w-4" />
                  Preview page
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={!publicChatUrl}
                  onClick={() => void handleCopyPublicChatLink()}
                >
                  <Copy className="mr-2 h-4 w-4" />
                  Copy link
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                Demo data
              </CardTitle>
              <CardDescription>
                Add three clearly marked sample products, customers, and orders for your account.
                Your real data is kept separate, and you can remove the demo records at any time.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {demoStatusError && (
                <div className="mb-3 flex items-center gap-3 text-sm text-destructive">
                  <span>Could not check your demo data.</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void refetchDemoStatus()}
                  >
                    Retry
                  </Button>
                </div>
              )}
              <Button
                variant="outline"
                disabled={checkingDemoStatus || demoAction !== null || !demoStatus}
                onClick={() => void handleDemoData("load")}
              >
                {demoAction === "load" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {checkingDemoStatus ? "Checking demo data..." : "Load demo data"}
              </Button>
              {demoStatus?.hasDemoData && (
                <Button
                  variant="destructive"
                  className="ml-2"
                  disabled={demoAction !== null}
                  onClick={() => void handleDemoData("remove")}
                >
                  {demoAction === "remove" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Remove demo data
                </Button>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* APPEARANCE TAB */}
        <TabsContent value="appearance">
          <Card>
            <CardHeader>
              <CardTitle>Color Theme</CardTitle>
              <CardDescription>
                Choose a theme for your workspace. Changes apply immediately and sync to your account.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {THEMES.map((item) => {
                  const active = item.id === theme;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        void setTheme(item.id, true);
                        toast.success(`Switched to ${item.name} theme`);
                      }}
                      className={cn(
                        "flex flex-col rounded-xl border p-4 text-left transition-all",
                        active
                          ? "border-primary ring-2 ring-primary/30"
                          : "border-border hover:border-primary/50"
                      )}
                    >
                      <div
                        className="mb-3 flex h-20 w-full flex-col justify-between rounded-lg border p-2.5"
                        style={{
                          backgroundColor: item.swatches.background,
                          borderColor: item.swatches.primary + "33",
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className="h-3 w-12 rounded"
                            style={{ backgroundColor: item.swatches.primary }}
                          />
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: item.swatches.accent }}
                          />
                        </div>
                        <div
                          className="h-7 w-full rounded border"
                          style={{
                            backgroundColor: item.swatches.card,
                            borderColor: item.swatches.primary + "22",
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{item.name}</span>
                        {active && <Check className="h-4 w-4 text-primary" />}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{item.description}</p>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ACCOUNT TAB */}
        <TabsContent value="account" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>Update your login password.</CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={passwordForm.handleSubmit(handleChangePassword)}
                className="max-w-md space-y-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="new_password">New password</Label>
                    <button
                      type="button"
                      onClick={() => void handleSuggestNewPassword()}
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      Suggest password
                    </button>
                  </div>
                  <Input
                    id="new_password"
                    type="password"
                    className="h-10"
                    {...passwordForm.register("password")}
                  />
                  {passwordForm.formState.errors.password && (
                    <p className="text-xs text-destructive">
                      {passwordForm.formState.errors.password.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="confirm_password">Confirm new password</Label>
                  <Input
                    id="confirm_password"
                    type="password"
                    className="h-10"
                    {...passwordForm.register("confirmPassword")}
                  />
                  {passwordForm.formState.errors.confirmPassword && (
                    <p className="text-xs text-destructive">
                      {passwordForm.formState.errors.confirmPassword.message}
                    </p>
                  )}
                </div>

                <Button type="submit" disabled={passwordForm.formState.isSubmitting}>
                  {passwordForm.formState.isSubmitting && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Update password
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="border-destructive/40">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-destructive">
                <ShieldAlert className="h-5 w-5" />
                Danger Zone
              </CardTitle>
              <CardDescription>
                Permanently delete all your products, customers, orders, and chat history. Your login
                account remains active.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="destructive" onClick={() => setDeleteDialogOpen(true)}>
                Delete all my data
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete all business data?</DialogTitle>
            <DialogDescription>
              This action cannot be undone. Type <span className="font-bold">DELETE</span> below to
              confirm.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={confirmWord}
            onChange={(e) => setConfirmWord(e.target.value)}
            placeholder="Type DELETE"
            className="h-10"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={confirmWord !== "DELETE" || deletingData}
              onClick={() => void handleDeleteAllData()}
            >
              {deletingData && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
