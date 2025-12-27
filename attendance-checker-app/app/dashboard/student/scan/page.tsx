"use client"

import { useState, useEffect, Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { CheckCircle2, XCircle, Loader2 } from "lucide-react"
import { QrCode } from "lucide-react" // Import QrCode component

function ScanContent() {
  const searchParams = useSearchParams()
  const token = searchParams.get("token")
  const [status, setStatus] = useState<"loading" | "success" | "error" | "idle">("idle")
  const [errorMsg, setErrorMsg] = useState("")
  const router = useRouter()
  const supabase = createClient()

  const markAttendance = async () => {
    if (!token) {
      setStatus("error")
      setErrorMsg("Missing attendance token. Please scan the QR code again.")
      return
    }

    setStatus("loading")

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error("You must be logged in to mark attendance")

      // 1. Find the session
      const { data: session, error: sessionError } = await supabase
        .from("attendance_sessions")
        .select("id, expires_at, class_id")
        .eq("qr_code_token", token)
        .single()

      if (sessionError || !session) throw new Error("Invalid or expired QR code")

      // Check expiry
      if (new Date(session.expires_at) < new Date()) {
        throw new Error("This attendance session has expired")
      }

      // 2. Check if student is enrolled
      const { data: enrollment } = await supabase
        .from("enrollments")
        .select("id")
        .eq("class_id", session.class_id)
        .eq("student_id", user.id)
        .single()

      if (!enrollment) {
        throw new Error("You are not enrolled in this class. Please join first.")
      }

      // 3. Mark attendance
      const { error: logError } = await supabase.from("attendance_logs").insert({
        session_id: session.id,
        student_id: user.id,
        status: "present",
      })

      if (logError) {
        if (logError.code === "23505") {
          throw new Error("You have already been marked present for this session")
        }
        throw logError
      }

      setStatus("success")
      toast.success("Attendance marked successfully!")
    } catch (error: any) {
      setStatus("error")
      setErrorMsg(error.message || "An unexpected error occurred")
    }
  }

  useEffect(() => {
    if (token) {
      markAttendance()
    }
  }, [token])

  return (
    <div className="container max-w-md mx-auto py-10">
      <Card>
        <CardHeader className="text-center">
          <CardTitle>QR Attendance</CardTitle>
          <CardDescription>Processing your attendance log...</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center min-h-[200px] space-y-6">
          {status === "loading" && (
            <>
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
              <p className="text-muted-foreground">Verifying session token...</p>
            </>
          )}

          {status === "success" && (
            <>
              <CheckCircle2 className="h-16 w-16 text-green-500" />
              <div className="text-center space-y-2">
                <h3 className="text-xl font-bold">Marked Present!</h3>
                <p className="text-muted-foreground">Your attendance has been recorded successfully.</p>
              </div>
              <Button className="w-full" onClick={() => router.push("/dashboard/student")}>
                Return to Dashboard
              </Button>
            </>
          )}

          {status === "error" && (
            <>
              <XCircle className="h-16 w-16 text-destructive" />
              <div className="text-center space-y-2">
                <h3 className="text-xl font-bold">Failed to Mark Attendance</h3>
                <p className="text-destructive font-medium">{errorMsg}</p>
              </div>
              <div className="flex flex-col w-full gap-2">
                <Button className="w-full" onClick={() => router.push("/dashboard/student/scan")}>
                  Try Again
                </Button>
                <Button variant="ghost" className="w-full" onClick={() => router.push("/dashboard/student")}>
                  Go Back
                </Button>
              </div>
            </>
          )}

          {status === "idle" && !token && (
            <div className="text-center space-y-4">
              <p className="text-muted-foreground">Please scan the QR code displayed in your classroom.</p>
              <div className="p-10 border-2 border-dashed rounded-xl flex items-center justify-center">
                <QrCode className="h-12 w-12 text-muted-foreground opacity-50" />
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default function ScanPage() {
  return (
    <Suspense fallback={null}>
      <ScanContent />
    </Suspense>
  )
}
