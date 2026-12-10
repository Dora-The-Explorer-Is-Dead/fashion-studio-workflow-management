import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { useNavigate } from "react-router-dom"
import { z } from "zod"

import { ButterflyMark } from "@/components/shared/Logo"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

const loginSchema = z.object({
  email: z.email("Enter a valid email address").max(255),
  password: z
    .string()
    .min(1, "Enter your password")
    // bcrypt only uses the first 72 bytes; the backend rejects anything longer.
    .refine((value) => new TextEncoder().encode(value).length <= 72, "Password is too long"),
})

type LoginValues = z.infer<typeof loginSchema>

/*
 * Wireframe 48 — login.
 *
 * BACKEND: authApi.login({ email, password })  ->  POST /api/auth/login
 *   Returns { token, user: { userId, fullName, email, role } }. authApi.login
 *   stores the token; services/api.ts then sends it on every request.
 *   Wrong credentials -> ApiError status 401 "Invalid email or password."
 *   (shown on the form; api.ts does NOT redirect for the login request).
 *   10 attempts per 15 minutes -> 429.
 *   Limits match the backend: email <= 255 chars, password <= 72 BYTES.
 *
 * TO WIRE:
 *   const onSubmit = async (values: LoginValues) => {
 *     try { await authApi.login(values); navigate("/dashboard") }
 *     catch (error) { setError("root", { message: error instanceof ApiError ? error.message : "Sign-in failed" }) }
 *   }
 * Routes are not protected yet: once wired, redirect to /login when there is
 * no token (getToken() in services/api.ts), and use authApi.me() to restore
 * the user after a reload. Role checks (USER_ROLE_LABELS) should hide actions
 * the backend would refuse with 403.
 */
export default function LoginPage() {
  const navigate = useNavigate()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  })

  // TODO: call the backend login endpoint and protect routes once it exists.
  const onSubmit = () => navigate("/dashboard")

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
              Demo sign-in: not connected to the backend yet.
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
                <Button
                  type="submit"
                  size="lg"
                  className="h-10 rounded-sm bg-[#d4af6a] text-xs tracking-[0.16em] text-[#241a2e] uppercase hover:bg-[#c29a52]"
                >
                  Sign in
                </Button>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
