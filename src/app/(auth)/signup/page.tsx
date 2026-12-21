"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, MailCheck, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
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

  if (score <= 1) return { label: "Weak — add numbers or uppercase letters", colorClass: "text-destructive" };
  if (score === 2) return { label: "Fair — add a symbol for stronger security", colorClass: "text-warning" };
  return { label: "Strong password", colorClass: "text-success" };
}

export default function SignupPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [emailSentTo, setEmailSentTo] = useState<string | null>(null);

  const {
    register,
    watch,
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

  const passwordValue = watch("password");
  const strength = getPasswordStrength(passwordValue || "");

  const onSubmit = async (values: SignupValues) => {
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: {
          full_name: values.full_name,
          business_name: values.business_name,
        },
        emailRedirectTo: `${window.location.origin}/dashboard`,
      },
    });

    if (error) {
      toast.error(error.message || "Could not create account");
      return;
    }

    if (data.session) {
      toast.success("Account created! Welcome to BizPilot.");
      router.push("/dashboard");
      router.refresh();
      return;
    }

    setEmailSentTo(values.email);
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
        <CardContent className="text-center">
          <Link href="/login">
            <Button variant="outline" className="w-full">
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
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="full_name">Full name</Label>
            <Input
              id="full_name"
              placeholder="Ayesha Khan"
              className="h-10"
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
              placeholder="Noor Perfumes & Accessories"
              className="h-10"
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
          <Link href="/login" className="font-medium text-primary hover:underline">
            Log in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
