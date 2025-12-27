import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { QrCode, LogIn } from "lucide-react"
import Link from "next/link"

export default async function StudentDashboard() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/auth/login")

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single()

  if (profile?.role !== "student") redirect("/dashboard/teacher")

  // Fetch enrolled classes and attendance counts
  const { data: enrollments } = await supabase
    .from("enrollments")
    .select(`
      class_id,
      classes (
        id,
        name,
        teacher_id,
        profiles (full_name)
      )
    `)
    .eq("student_id", user.id)

  // Fetch all attendance logs for this student to calculate stats
  const { data: attendanceLogs } = await supabase.from("attendance_logs").select("status").eq("student_id", user.id)

  const presentCount = attendanceLogs?.filter((log) => log.status === "present").length || 0

  return (
    <div className="container mx-auto py-10 space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Student Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, {profile.full_name || "Student"}.</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/dashboard/student/enroll">
              <LogIn className="mr-2 h-4 w-4" />
              Enroll in Class
            </Link>
          </Button>
          <Button asChild>
            <Link href="/dashboard/student/scan">
              <QrCode className="mr-2 h-4 w-4" />
              Scan QR Code
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="border-green-100 bg-green-50/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-green-800">Attendance Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-900">{presentCount} Days Present</div>
            <p className="text-xs text-green-700 mt-1 font-medium">"You're doing great, keep it up!"</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your Enrolled Classes</CardTitle>
          <CardDescription>Track your attendance for each of your classes.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Class Name</TableHead>
                <TableHead>Instructor</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {enrollments?.map((enrollment: any) => (
                <TableRow key={enrollment.class_id}>
                  <TableCell className="font-medium">{enrollment.classes.name}</TableCell>
                  <TableCell>{enrollment.classes.profiles.full_name}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/dashboard/student/classes/${enrollment.class_id}`}>View History</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {enrollments?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="h-24 text-center text-muted-foreground">
                    You haven't enrolled in any classes yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
