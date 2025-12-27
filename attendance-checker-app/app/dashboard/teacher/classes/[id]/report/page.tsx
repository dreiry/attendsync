"use client"

import { useState, useEffect, use } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { FileSpreadsheet, Download, Loader2, ArrowLeft } from "lucide-react"
import Link from "next/link"
import * as XLSX from "xlsx"

export default function ClassReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: classId } = use(params)
  const [data, setData] = useState<any[]>([])
  const [classInfo, setClassInfo] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true)
      try {
        const { data: cls } = await supabase.from("classes").select("*").eq("id", classId).single()
        setClassInfo(cls)

        // Fetch all attendance logs for this class joined with profiles and sessions
        const { data: logs, error } = await supabase
          .from("attendance_logs")
          .select(`
            id,
            status,
            marked_at,
            profiles (full_name, email),
            attendance_sessions (session_date)
          `)
          .filter("attendance_sessions.class_id", "eq", classId)

        if (logs) {
          // Transform data for display and export
          const formattedData = logs.map((log: any) => ({
            "Student Name": log.profiles?.full_name || "N/A",
            Email: log.profiles?.email || "N/A",
            Date: log.attendance_sessions?.session_date || "N/A",
            Status: log.status,
            "Marked At": new Date(log.marked_at).toLocaleString(),
          }))
          setData(formattedData)
        }
      } catch (error) {
        console.error("Error fetching report data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [classId])

  const exportToExcel = () => {
    const worksheet = XLSX.utils.json_to_sheet(data)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, "Attendance Report")
    XLSX.writeFile(workbook, `${classInfo?.name || "Class"}_Attendance_Report.xlsx`)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="container mx-auto py-10 space-y-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href="/dashboard/teacher">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Attendance Report</h1>
            <p className="text-muted-foreground">{classInfo?.name} - Comprehensive Log</p>
          </div>
        </div>
        <Button onClick={exportToExcel} disabled={data.length === 0}>
          <Download className="mr-2 h-4 w-4" />
          Export to Excel
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Logs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.length}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Detailed History</CardTitle>
              <CardDescription>A chronological view of all attendance records for this class.</CardDescription>
            </div>
            <FileSpreadsheet className="h-8 w-8 text-muted-foreground opacity-20" />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student Name</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Marked At</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((row, i) => (
                <TableRow key={i}>
                  <TableCell className="font-medium">{row["Student Name"]}</TableCell>
                  <TableCell>{row["Date"]}</TableCell>
                  <TableCell>
                    <span className="inline-flex items-center rounded-full px-2 py-1 text-xs font-medium bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/20">
                      {row["Status"]}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">{row["Marked At"]}</TableCell>
                </TableRow>
              ))}
              {data.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                    No attendance records found for this class.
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
