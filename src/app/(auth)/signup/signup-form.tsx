"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Eye, EyeOff, Loader2, MailCheck, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import {
  createClient,
  getMissingPublicEnvVars,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import { generateStrongPassword } from "@/lib/password";
import { signupSchema } from "@/lib/validators";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type SignupValues = z.infer<typeof signupSchema>;

function getPasswordStrength(password: string): { label: string; colorClass: string } {
  if (!password) return { label: "Minimum 8 characters", colorClass: "text-muted-foreground" };
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 1) return { label: "Weak: add numbers or uppercase letters", colorClass: "text-destructive" };
  if (score === 2) return { label: "Fair: add a symbol for stronger security", colorClass: "text-warning" };
  return { label: "Strong password", colorClass: "text-success" };
}

function getSafeRedirect(value: string | null): string {
  if (!value) return "/dashboard";
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return "/dashboard";
  }
  try {
    const url = new URL(value, "http://localhost");
    return url.pathname + url.search + url.hash;
  } catch {
    return "/dashboard";
  }
}

function friendlySignupError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("already registered") || m.includes("already exists") || m.includes("user already")) {
    return "This email is already registered. Try logging in instead.";
  }
  if (m.includes("password") && (m.includes("weak") || m.includes("least") || m.includes("short"))) {
    return "Password is too weak. Use at least 8 characters with letters and numbers.";
  }
  if (m.includes("rate limit") || m.includes("too many requests")) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  if (m.includes("network") || m.includes("fetch")) {
    return "Network error. Please check your connection and try again.";
  }
  return "Could not create your account. Please try again.";
}

export default function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [emailSentTo, setEmailSentTo] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const redirectTo = getSafeRedirect(searchParams.get("redirect"));

  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { full_name: "", business_name: "", email: "", password: "" },
  });

  const handleSuggestPassword = async () => {
    const suggested = generateStrongPassword(14);
    setValue("password", suggested, { shouldValidate: true, shouldDirty: true });
    setShowPassword(true);
    try {
      await navigator.clipboard.writeText(suggested);
      toast.success("Strong password generated and copied to clipboard");
    } catch {
      toast.success("Strong password generated");
    }
  };

  const passwordValue = useWatch({ control, name: "password" });
  const strength = getPasswordStrength(passwordValue || "");

  const onSubmit = async (values: SignupValues) => {
    setFormError(null);
    if (!isSupabaseConfigured) {
      const missing = getMissingPublicEnvVars();
      console.error("Signup unavailable: missing Supabase configuration.", { missing });
      setFormError(
        "Sign up is unavailable because Supabase is not configured for this deployment. Please contact the site administrator."
      );
      return;
    }
    try {
      const supabase = createClient();
      const origin = window.location.origin;
      const emailRedirectTo = `${origin}/auth/callback?next=${encodeURIComponent(redirectTo)}`;
      const { data, error } = await supabase.auth.signUp({
        email: values.email.trim(),
        password: values.password,
        options: {
          data: {
            full_name: values.full_name.trim(),
            business_name: values.business_name.trim(),
          },
          emailRedirectTo,
        },
      });

      if (error) {
        console.error("Signup error:", error.message);
        setFormError(friendlySignupError(error.message));
        return;
      }

      // If identities is empty, email is already registered (Supabase anti-enumeration behavior).
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setFormError("This email is already registered. Try logging in instead.");
        return;
      }

      if (data.session) {
        toast.success("Account created! Welcome to BizPilot.");
        router.push(redirectTo);
        router.refresh();
        return;
      }

      setEmailSentTo(values.email.trim());
    } catch (err) {
      console.error("Signup unexpected error:", err);
      setFormError("Could not create your account. Please try again.");
    }
  };

  const handleResend = async () => {
    if (!emailSentTo) return;
    if (!isSupabaseConfigured) {
      toast.error("Sign up is temporarily unavailable. Please try again later.");
      return;
    }
    setResending(true);
    try {
      const supabase = createClient();
      const origin = window.location.origin;
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: emailSentTo,
        options: { emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(redirectTo)}` },
      });
      if (error) {
        console.error("Resend confirmation error:", error.message);
        toast.error("Could not resend the confirmation email. Please try again.");
        return;
      }
      toast.success("Confirmation email sent.");
    } catch (err) {
      console.error("Resend unexpected error:", err);
      toast.error("Could not resend the confirmation email. Please try again.");
    } finally {
      setResending(false);
    }
  };

  if (emailSentTo) {
    return (
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary">
            <MailCheck className="h-6 w-6" />
          </div>
          <CardTitle className="font-display mt-3 text-2xl">Check your email</CardTitle>
          <CardDescription>
            We sent a confirmation link to <span className="font-medium text-foreground">{emailSentTo}</span>.
            Click the link to activate your shop account.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-center">
          <Button variant="outline" className="w-full" onClick={() => void handleResend()} disabled={resending}>
            {resending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Resending...</> : "Resend confirmation email"}
          </Button>
          <Link href="/login" className="block">
            <Button variant="ghost" className="w-full">
              Back to Log in
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border bg-card shadow-sm">
      <CardHeader className="space-y-1">
        <CardTitle className="font-display text-2xl">Create your BizPilot account</CardTitle>
        <CardDescription>Start managing your shop, inventory, and AI insights.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="full_name">Full name</Label>
            <Input
              id="full_name"
              placeholder="Ayesha Khan"
              className="h-10"
              autoComplete="name"
              {...register("full_name")}
            />
            {errors.full_name && (
              <p className="text-xs text-destructive">{errors.full_name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="business_name">Shop / Business name</Label>
            <Input
              id="business_name"
              placeholder="Noor Perfumes and Accessories"
              className="h-10"
              autoComplete="organization"
              {...register("business_name")}
            />
            {errors.business_name && (
              <p className="text-xs text-destructive">{errors.business_name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="owner@myshop.com"
              className="h-10"
              {...register("email")}
            />
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="password">Password</Label>
              <button
                type="button"
                onClick={() => void handleSuggestPassword()}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <Wand2 className="h-3.5 w-3.5" />
                Suggest strong password
              </button>
            </div>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                className="h-10 pr-10"
                {...register("password")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className={`text-xs ${strength.colorClass}`}>{strength.label}</p>
            {errors.password && (
              <p className="text-xs text-destructive">{errors.password.message}</p>
            )}
          </div>

          <Button type="submit" className="h-10 w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating account...
              </>
            ) : (
              "Create account"
            )}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href={redirectTo !== "/dashboard" ? `/login?redirect=${encodeURIComponent(redirectTo)}` : "/login"} className="font-medium text-primary hover:underline">
            Log in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

