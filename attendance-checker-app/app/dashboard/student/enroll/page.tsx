"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"

export default function EnrollPage() {
  const [inviteCode, setInviteCode] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error("Not authenticated")

      // Find the class by invite code
      const { data: classData, error: classError } = await supabase
        .from("classes")
        .select("id")
        .eq("invite_code", inviteCode.toUpperCase())
        .single()

      if (classError || !classData) throw new Error("Invalid invite code")

      // Enroll the student
      const { error: enrollError } = await supabase.from("enrollments").insert({
        class_id: classData.id,
        student_id: user.id,
      })

      if (enrollError) {
        if (enrollError.code === "23505") throw new Error("You are already enrolled in this class")
        throw enrollError
      }

      toast.success("Successfully enrolled in the class!")
      router.push("/dashboard/student")
      router.refresh()
    } catch (error: any) {
      toast.error(error.message || "Failed to enroll")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="container max-w-md mx-auto py-10">
      <Card>
        <CardHeader>
          <CardTitle>Enroll in a Class</CardTitle>
          <CardDescription>Enter the invite code provided by your teacher.</CardDescription>
        </CardHeader>
        <form onSubmit={handleEnroll}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="code">Invite Code</Label>
              <Input
                id="code"
                placeholder="e.g. AB12CD"
                className="uppercase font-mono text-center text-lg tracking-widest"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                maxLength={6}
                required
              />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-2">
            <Button className="w-full" type="submit" disabled={isLoading}>
              {isLoading ? "Enrolling..." : "Join Class"}
            </Button>
            <Button variant="ghost" className="w-full" type="button" onClick={() => router.back()}>
              Back
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
