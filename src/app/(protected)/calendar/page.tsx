import { Metadata } from "next"
import { Calendar } from "@/components/calendar/calendar"

export const metadata: Metadata = {
  title: "Calendar",
  description: "View and manage your schedule",
}

export default function CalendarPage() {
  return (
    <div className="flex-1 flex flex-col min-h-screen bg-neutral-900 border border-neutral-800 border-l border-t">
      <div className="flex-1 flex flex-col p-6 pt-4">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-2xl font-semibold tracking-tight">Calendar</h1>
        </div>
        <div className="flex-1 min-h-0">
          <Calendar />
        </div>
      </div>
    </div>
  )
} 