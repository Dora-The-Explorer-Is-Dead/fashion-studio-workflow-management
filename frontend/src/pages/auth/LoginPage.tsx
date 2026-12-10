import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "react-router-dom"
import { z } from "zod"

import { ButterflyMark } from "@/components/shared/Logo"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { errorMessage } from "@/lib/data"
import { authApi } from "@/services/resources"

const loginSchema = z.object({
  email: z.email("Enter a valid email address").max(255),
  password: z
    .string()
    .min(1, "Enter your password")
    // bcrypt only uses the first 72 bytes; the backend rejects anything longer.
    .refine((value) => new TextEncoder().encode(value).length <= 72, "Password is too long"),
})

type LoginValues = z.infer<typeof loginSchema>

/* Wireframe 48 — login. "/" then opens the first section the role can use. */
export default function LoginPage() {
  const navigate = useNavigate()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  })

  const queryClient = useQueryClient()

  const onSubmit = async (values: LoginValues) => {
    try {
      const { user } = await authApi.login(values)
      queryClient.clear()
      queryClient.setQueryData(["me"], user)
      navigate("/", { replace: true })
    } catch (error) {
      setError("root", { message: errorMessage(error) })
    }
  }

  return (
    <main className="relative flex min-h-svh items-center justify-center overflow-hidden p-6">
      {/*
        Campaign image is 1900x771 with the models sitting right of centre, so it
        is anchored at 68% to keep them in frame while the dark half of the
        frame carries the form.
      */}
      <div className="absolute inset-0">
        <img
          src="/login-banner.webp"
          alt=""
          aria-hidden="true"
          className="size-full object-cover object-[68%_center]"
        />
        <div className="absolute inset-0 bg-[#120b19]/75 lg:bg-gradient-to-r lg:from-[#120b19]/95 lg:via-[#120b19]/80 lg:to-[#120b19]/25" />
      </div>

      <div className="relative flex w-full max-w-sm flex-col items-center gap-8 lg:mr-auto lg:ml-[6vw] xl:ml-[10vw]">
        <div className="flex flex-col items-center gap-4">
          <ButterflyMark className="size-12 text-[#d4af6a]" />
          <p className="font-heading text-3xl tracking-[0.32em] text-[#f6f1f8]">HAFSA MALIK</p>
          <p className="text-[11px] tracking-[0.3em] text-[#d4af6a] uppercase">Studio workspace</p>
        </div>

        <Card
          className={[
            "w-full border-white/15 bg-[#1b1224]/80 text-[#f3ecf6] shadow-2xl backdrop-blur-md",
            // Retune the shared form primitives for a dark surface.
            "[&_[data-slot=field-label]]:text-white/75",
            "[&_[data-slot=input]]:border-white/20 [&_[data-slot=input]]:bg-white/5 [&_[data-slot=input]]:text-[#f3ecf6]",
            "[&_[data-slot=input]]:placeholder:text-white/35",
            "[&_[data-slot=field-error]]:text-[#f0a7b1]",
          ].join(" ")}
        >
          <CardHeader>
            <CardTitle className="font-heading text-lg font-normal tracking-[0.12em] uppercase">
              Sign in
            </CardTitle>
            <CardDescription className="text-white/55">
              Use your studio account.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <FieldGroup>
                <Field data-invalid={!!errors.email}>
                  <FieldLabel htmlFor="email">Email</FieldLabel>
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@example.com"
                    autoComplete="email"
                    aria-invalid={!!errors.email}
                    {...register("email")}
                  />
                  <FieldError errors={[errors.email]} />
                </Field>
                <Field data-invalid={!!errors.password}>
                  <FieldLabel htmlFor="password">Password</FieldLabel>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    aria-invalid={!!errors.password}
                    {...register("password")}
                  />
                  <FieldError errors={[errors.password]} />
                </Field>
                <FieldError errors={[errors.root]} />
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  size="lg"
                  className="h-10 rounded-sm bg-[#d4af6a] text-xs tracking-[0.16em] text-[#241a2e] uppercase hover:bg-[#c29a52]"
                >
                  {isSubmitting ? "Signing in…" : "Sign in"}
                </Button>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
