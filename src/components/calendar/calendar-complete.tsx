"use client"

import { useEffect, useState, useRef, useCallback, useMemo } from 'react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import { cn } from '@/lib/utils'
import { 
  ChevronLeft, 
  ChevronRight, 
  Trash2, 
  Calendar as CalendarIcon, 
  Coffee, 
  Users, 
  Briefcase, 
  GraduationCap, 
  Heart, 
  Plane, 
  Gift, 
  Music, 
  Phone,
  Repeat,
  CalendarDays,
  Plus,
  LogIn,
  Video,
  Bell,
  User,
  CalendarCheck
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { VisuallyHidden } from '@/components/ui/visually-hidden'
import { format, addDays, addWeeks, addMonths, addYears, parseISO, isSameDay, startOfYear, endOfYear, eachMonthOfInterval, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday } from 'date-fns'
import { DateSelectArg, EventClickArg, EventDropArg } from '@fullcalendar/core'
import { EventContentArg } from '@fullcalendar/core'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { exchangeCodeForTokens, hasValidTokens, getAccessToken, clearTokens } from '@/lib/google-auth-client'
import { fetchGoogleCalendarEvents, GoogleCalendarEvent } from '@/lib/services/google-calendar'
import { Separator } from '@radix-ui/react-separator'

// Define event type
interface CalendarEvent {
  id: string;
  title: string;
  start: Date | string;
  end: Date | string;
  allDay?: boolean;
  description?: string;
  backgroundColor?: string;
  borderColor?: string;
  textColor?: string;
  eventType?: string;
  eventIcon?: string;
  recurrence?: {
    frequency: string; // 'none', 'daily', 'weekly', 'monthly', 'yearly'
    interval: number;
    endDate?: Date | string | null;
    count?: number | null;
  };
  source?: string;
  // Additional Google Calendar fields
  location?: string;
  htmlLink?: string; // Link to the event in Google Calendar
  creator?: {
    email?: string;
    displayName?: string;
    self?: boolean;
  };
  organizer?: {
    email?: string;
    displayName?: string;
    self?: boolean;
  };
  attendees?: Array<{
    email: string;
    displayName?: string;
    responseStatus?: string;
    optional?: boolean;
    self?: boolean;
  }>;
  status?: string; // 'confirmed', 'tentative', 'cancelled'
  visibility?: string; // 'default', 'public', 'private', 'confidential'
  conferenceData?: {
    conferenceId?: string;
    conferenceSolution?: {
      name?: string;
      iconUri?: string;
    };
    entryPoints?: Array<{
      entryPointType?: string;
      uri?: string;
      label?: string;
    }>;
  };
  reminders?: {
    useDefault?: boolean;
    overrides?: Array<{
      method: string;
      minutes: number;
    }>;
  };
  originalEvent?: GoogleCalendarEvent; // Store the original Google Calendar event
}

export function Calendar() {
  const [mounted, setMounted] = useState(false)
  const [currentView, setCurrentView] = useState('dayGridMonth')
  const [currentTitle, setCurrentTitle] = useState('')
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [isEventModalOpen, setIsEventModalOpen] = useState(false)
  const [isViewEventModalOpen, setIsViewEventModalOpen] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null)
  const [selectedDates, setSelectedDates] = useState<{start: Date, end: Date} | null>(null)
  const [newEvent, setNewEvent] = useState<Partial<CalendarEvent>>({
    title: '',
    description: '',
    allDay: false,
    backgroundColor: '#3788d8',
    recurrence: {
      frequency: 'none',
      interval: 1,
      endDate: null,
      count: null
    }
  })
  const [isEditing, setIsEditing] = useState(false)
  const [selectedEventType, setSelectedEventType] = useState<string | null>(null)
  const [selectedCalendar, setSelectedCalendar] = useState('default')
  const [currentDate, setCurrentDate] = useState(new Date())
  const [isGoogleAuthModalOpen, setIsGoogleAuthModalOpen] = useState(false)
  const [isGoogleConnected, setIsGoogleConnected] = useState(false)
  const [googleAuthUrl, setGoogleAuthUrl] = useState('')
  const [googleEvents, setGoogleEvents] = useState<CalendarEvent[]>([])
  const [isLoadingGoogleEvents, setIsLoadingGoogleEvents] = useState(false)
  
  const calendarRef = useRef<FullCalendar>(null)
  const calendarWrapperRef = useRef<HTMLDivElement>(null)

  // Load events from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedEvents = localStorage.getItem('calendar-events')
      if (savedEvents) {
        try {
          const parsedEvents = JSON.parse(savedEvents)
          // Convert string dates back to Date objects
          const eventsWithDates = parsedEvents.map((event: Record<string, unknown>) => ({
            ...event,
            start: new Date(event.start as string),
            end: new Date(event.end as string)
          }))
          setEvents(eventsWithDates)
        } catch (error) {
          console.error('Error loading events from localStorage:', error)
        }
      }
      
      // Check if Google Calendar is connected
      const isConnected = hasValidTokens()
      setIsGoogleConnected(isConnected)
      
      setMounted(true)
    }
  }, [])

  // Event type definitions for the carousel
  const eventTypes = useMemo(() => [
    { id: 'meeting', label: 'Meeting', icon: <Users className="h-4 w-4" />, color: '#3788d8' },
    { id: 'work', label: 'Work', icon: <Briefcase className="h-4 w-4" />, color: '#ff9f1a' },
    { id: 'personal', label: 'Personal', icon: <Heart className="h-4 w-4" />, color: '#e74c3c' },
    { id: 'education', label: 'Education', icon: <GraduationCap className="h-4 w-4" />, color: '#9b59b6' },
    { id: 'travel', label: 'Travel', icon: <Plane className="h-4 w-4" />, color: '#3498db' },
    { id: 'social', label: 'Social', icon: <Users className="h-4 w-4" />, color: '#2ecc71' },
    { id: 'celebration', label: 'Celebration', icon: <Gift className="h-4 w-4" />, color: '#f1c40f' },
    { id: 'entertainment', label: 'Entertainment', icon: <Music className="h-4 w-4" />, color: '#e67e22' },
    { id: 'appointment', label: 'Appointment', icon: <Phone className="h-4 w-4" />, color: '#1abc9c' },
  ], [])

  // Keywords for event type detection
  const eventTypeKeywords = useMemo(() => ({
    'meeting': ['meeting', 'sync', 'standup', 'catch up', 'catchup', 'discussion', 'call'],
    'work': ['deadline', 'due', 'submit', 'submission', 'work', 'project'],
    'personal': ['personal', 'me time', 'self-care'],
    'education': ['class', 'lecture', 'course', 'study', 'learn', 'training', 'workshop'],
    'travel': ['travel', 'flight', 'trip', 'journey', 'vacation', 'holiday'],
    'social': ['party', 'dinner', 'lunch', 'coffee', 'drinks', 'meetup'],
    'celebration': ['birthday', 'anniversary', 'celebration', 'party'],
    'entertainment': ['movie', 'concert', 'show', 'theater', 'game'],
    'appointment': ['doctor', 'appointment', 'checkup', 'meeting']
  }), [])

  const detectEventType = useCallback((title: string, description?: string): { type: string, icon: string, color: string } => {
    // Add null checks for title
    const safeTitle = title || '';
    const safeDescription = description || '';
    const textToCheck = `${safeTitle.toLowerCase()} ${safeDescription.toLowerCase()}`;
    
    // Check for keywords in the text
    for (const [typeId, keywords] of Object.entries(eventTypeKeywords)) {
      for (const keyword of keywords) {
        if (textToCheck.includes(keyword)) {
          const eventType = eventTypes.find(type => type.id === typeId);
          if (eventType) {
            return { 
              type: typeId, 
              icon: typeId, // Using id as icon name for consistency
              color: eventType.color 
            };
          }
        }
      }
    }
    
    // Default to the first event type if no match
    return { 
      type: eventTypes[0].id, 
      icon: eventTypes[0].id, 
      color: eventTypes[0].color 
    };
  }, [eventTypes, eventTypeKeywords]);

  // Fetch Google Calendar events
  const fetchGoogleEvents = useCallback(async () => {
    if (!isGoogleConnected) return
    
    try {
      setIsLoadingGoogleEvents(true)
      
      // Get access token
      const accessToken = await getAccessToken()
      if (!accessToken) {
        setIsGoogleConnected(false)
        return
      }
      
      // Calculate time range based on current view
      let timeMin = new Date()
      let timeMax = new Date()
      
      if (currentView === 'dayGridMonth') {
        // For month view, get the entire month
        timeMin = startOfMonth(currentDate)
        timeMax = endOfMonth(currentDate)
      } else if (currentView === 'timeGridWeek') {
        // For week view, get the entire week
        timeMin = new Date(currentDate)
        timeMin.setDate(currentDate.getDate() - currentDate.getDay())
        timeMax = new Date(timeMin)
        timeMax.setDate(timeMin.getDate() + 7)
      } else if (currentView === 'timeGridDay') {
        // For day view, get the entire day
        timeMin = new Date(currentDate)
        timeMin.setHours(0, 0, 0, 0)
        timeMax = new Date(timeMin)
        timeMax.setDate(timeMin.getDate() + 1)
      } else if (currentView === 'dayGridYear') {
        // For year view, get the entire year
        timeMin = startOfYear(currentDate)
        timeMax = endOfYear(currentDate)
      }
      
      // Fetch events from Google Calendar
      const googleCalendarEvents = await fetchGoogleCalendarEvents(
        accessToken,
        timeMin.toISOString(),
        timeMax.toISOString()
      )
      
      console.log(`Fetched ${googleCalendarEvents.length} Google Calendar events`);
      
      // Check for any events with unusual formats
      const allDayEvents = googleCalendarEvents.filter(event => event.start && !event.start.dateTime && event.start.date);
      const regularEvents = googleCalendarEvents.filter(event => event.start && event.start.dateTime);
      const problematicEvents = googleCalendarEvents.filter(event => !event.start || (!event.start.dateTime && !event.start.date));
      
      console.log(`Event types breakdown: ${regularEvents.length} regular events, ${allDayEvents.length} all-day events, ${problematicEvents.length} problematic events`);
      
      if (problematicEvents.length > 0) {
        console.warn('Found events with problematic date formats:', problematicEvents);
      }
      
      // Convert Google Calendar events to our format
      const convertedEvents = googleCalendarEvents.map((event: GoogleCalendarEvent) => {
        try {
          // Skip events with missing start/end data
          if (!event.start || !event.end) {
            console.warn('Skipping event with missing start/end data:', event);
            return null;
          }
          
          // Detect event type based on title and description
          const { type, icon, color } = detectEventType(event.summary || '', event.description || '');
          
          // Handle different date formats (all-day events use 'date' instead of 'dateTime')
          const startDate = event.start.dateTime ? new Date(event.start.dateTime) : 
                          (event.start.date ? new Date(event.start.date) : new Date());
          const endDate = event.end.dateTime ? new Date(event.end.dateTime) : 
                        (event.end.date ? new Date(event.end.date) : new Date());
          
          return {
            id: `google-${event.id}`,
            title: event.summary || 'Untitled Event',
            start: startDate,
            end: endDate,
            description: event.description || '',
            backgroundColor: event.colorId ? `#${event.colorId}` : color,
            borderColor: event.colorId ? `#${event.colorId}` : color,
            textColor: '#ffffff',
            eventType: type,
            eventIcon: icon,
            source: 'google',
            allDay: event.start && !event.start.dateTime, // If dateTime is missing, it's an all-day event
            
            // Additional Google Calendar fields
            location: event.location,
            htmlLink: event.htmlLink,
            creator: event.creator,
            organizer: event.organizer,
            attendees: event.attendees,
            status: event.status,
            visibility: event.visibility,
            conferenceData: event.conferenceData,
            reminders: event.reminders,
            originalEvent: event // Store the original event for reference
          } as CalendarEvent;
        } catch (error) {
          console.error('Error processing Google Calendar event:', error, event);
          // Return a minimal valid event to prevent the entire map operation from failing
          return {
            id: `google-${event?.id || Date.now()}`,
            title: event?.summary || 'Untitled Event',
            start: new Date(),
            end: new Date(),
            description: '',
            backgroundColor: '#808080',
            borderColor: '#808080',
            textColor: '#ffffff',
            eventType: 'other',
            eventIcon: 'calendar',
            source: 'google',
            allDay: false
          } as CalendarEvent;
        }
      }).filter(event => event !== null); // Filter out any null events
      
      // Update Google events
      setGoogleEvents(convertedEvents)
    } catch (error) {
      console.error('Error fetching Google Calendar events:', error)
    } finally {
      setIsLoadingGoogleEvents(false)
    }
  }, [isGoogleConnected, currentView, currentDate, setGoogleEvents, setIsGoogleConnected, setIsLoadingGoogleEvents, detectEventType])
  
  // Fetch Google Calendar events when connected
  useEffect(() => {
    if (isGoogleConnected && mounted) {
      fetchGoogleEvents()
    }
  }, [isGoogleConnected, mounted, fetchGoogleEvents])
  
  // Combine local and Google events
  const allEvents = [...events, ...googleEvents]
  
  // Filter events by type
  const filteredEvents = selectedEventType 
    ? allEvents.filter(event => event.eventType === selectedEventType)
    : allEvents

  // Save events to localStorage when they change
  useEffect(() => {
    if (events.length > 0) {
      localStorage.setItem('calendar-events', JSON.stringify(events))
    }
  }, [events])

  // Ensure calendar is properly initialized with events
  useEffect(() => {
    if (mounted && calendarRef.current) {
      const api = calendarRef.current.getApi()
      
      // Force refresh of events when view changes or calendar mounts
      api.refetchEvents()
    }
  }, [mounted, currentView, events])

  // Update title when calendar is ready
  useEffect(() => {
    if (calendarRef.current) {
      const api = calendarRef.current.getApi()
      setCurrentTitle(api.view.title)
      
      // Add event listener for view changes to update title
      api.on('datesSet', () => {
        setCurrentTitle(api.view.title)
      })
    }
  }, [mounted])

  // Update CSS variables when color changes
  useEffect(() => {
    if (calendarWrapperRef.current) {
      calendarWrapperRef.current.style.setProperty('--event-bg-color', newEvent.backgroundColor || '#3788d8');
      calendarWrapperRef.current.style.setProperty('--event-border-color', newEvent.backgroundColor || '#3788d8');
    }
  }, [newEvent.backgroundColor]);

  const handleViewChange = (viewName: string) => {
    if (calendarRef.current) {
      const api = calendarRef.current.getApi()
      
      // Change the view
      if (viewName !== 'dayGridYear') {
        api.changeView(viewName)
      }
      setCurrentView(viewName)
      setCurrentTitle(viewName === 'dayGridYear' ? `${currentDate.getFullYear()}` : api.view.title)
      setCurrentDate(api.getDate())
      
      // Force refresh of events when changing views
      api.refetchEvents()
    }
  }

  const handlePrev = () => {
    if (calendarRef.current) {
      if (currentView === 'dayGridYear') {
        const newDate = new Date(currentDate);
        newDate.setFullYear(newDate.getFullYear() - 1);
        setCurrentDate(newDate);
        setCurrentTitle(`${newDate.getFullYear()}`);
      } else {
        calendarRef.current.getApi().prev()
        setCurrentTitle(calendarRef.current.getApi().view.title)
        setCurrentDate(calendarRef.current.getApi().getDate())
      }
    }
  }

  const handleNext = () => {
    if (calendarRef.current) {
      if (currentView === 'dayGridYear') {
        const newDate = new Date(currentDate);
        newDate.setFullYear(newDate.getFullYear() + 1);
        setCurrentDate(newDate);
        setCurrentTitle(`${newDate.getFullYear()}`);
      } else {
        calendarRef.current.getApi().next()
        setCurrentTitle(calendarRef.current.getApi().view.title)
        setCurrentDate(calendarRef.current.getApi().getDate())
      }
    }
  }

  const handleToday = () => {
    if (calendarRef.current) {
      const today = new Date();
      if (currentView === 'dayGridYear') {
        setCurrentDate(today);
        setCurrentTitle(`${today.getFullYear()}`);
      } else {
        calendarRef.current.getApi().today()
        setCurrentTitle(calendarRef.current.getApi().view.title)
        setCurrentDate(calendarRef.current.getApi().getDate())
      }
    }
  }

  // Handle date selection (for creating new events)
  const handleDateSelect = (selectInfo: DateSelectArg) => {
    setSelectedDates({
      start: selectInfo.start,
      end: selectInfo.end
    })
    
    // Default color or keep the previously selected color
    const eventColor = newEvent.backgroundColor || '#3788d8';
    
    setNewEvent({
      title: '',
      description: '',
      allDay: selectInfo.allDay,
      start: selectInfo.startStr,
      end: selectInfo.endStr,
      backgroundColor: eventColor,
      borderColor: eventColor,
      textColor: '#ffffff',
      eventType: 'general',
      eventIcon: 'calendar',
      recurrence: {
        frequency: 'none',
        interval: 1,
        endDate: null,
        count: null
      }
    })
    
    // Update CSS variables for the calendar
    if (calendarWrapperRef.current) {
      calendarWrapperRef.current.style.setProperty('--event-bg-color', eventColor);
      calendarWrapperRef.current.style.setProperty('--event-border-color', eventColor);
    }
    
    setIsEditing(false)
    setIsEventModalOpen(true)
  }

  // Handle event click (for viewing/editing events)
  const handleEventClick = (clickInfo: EventClickArg) => {
    console.log('Event clicked:', clickInfo.event);
    console.log('Event ID:', clickInfo.event.id);
    console.log('Event source:', clickInfo.event.extendedProps.source);
    
    const eventId = clickInfo.event.id;
    
    // Check if the event is in the local events array
    let event = events.find(e => e.id === eventId);
    console.log('Found in local events:', !!event);
    
    // If not found in local events, check in Google events
    if (!event) {
      // For Google events, the ID format is 'google-{originalId}'
      if (eventId.startsWith('google-')) {
        event = googleEvents.find(e => e.id === eventId);
      } else {
        // Try with the 'google-' prefix in case the ID format changed
        event = googleEvents.find(e => e.id === `google-${eventId}`);
      }
      console.log('Found in Google events:', !!event);
    }
    
    if (event) {
      console.log('Selected event:', event);
      setSelectedEvent(event);
      setIsViewEventModalOpen(true);
    } else {
      console.warn(`Event with ID ${eventId} not found in either local or Google events`);
      
      // As a fallback, create a minimal event from the FullCalendar event
      const fallbackEvent: CalendarEvent = {
        id: eventId,
        title: clickInfo.event.title,
        start: clickInfo.event.start || new Date(),
        end: clickInfo.event.end || clickInfo.event.start || new Date(),
        allDay: clickInfo.event.allDay,
        description: clickInfo.event.extendedProps.description,
        backgroundColor: clickInfo.event.backgroundColor || '#3788d8',
        borderColor: clickInfo.event.borderColor || '#3788d8',
        textColor: clickInfo.event.textColor || '#ffffff',
        eventType: clickInfo.event.extendedProps.eventType || 'general',
        eventIcon: clickInfo.event.extendedProps.eventIcon || 'calendar',
        source: clickInfo.event.extendedProps.source,
        location: clickInfo.event.extendedProps.location,
        htmlLink: clickInfo.event.extendedProps.htmlLink,
        attendees: clickInfo.event.extendedProps.attendees,
        organizer: clickInfo.event.extendedProps.organizer,
        conferenceData: clickInfo.event.extendedProps.conferenceData,
        status: clickInfo.event.extendedProps.status
      };
      
      console.log('Created fallback event:', fallbackEvent);
      setSelectedEvent(fallbackEvent);
      setIsViewEventModalOpen(true);
    }
  }

  // Handle event drop and drop
  const handleEventDrop = (dropInfo: EventDropArg) => {
    const updatedEvents = events.map(event => {
      if (event.id === dropInfo.event.id) {
        return {
          ...event,
          start: dropInfo.event.start || event.start,
          end: dropInfo.event.end || dropInfo.event.start || event.end
        }
      }
      return event
    })
    
    setEvents(updatedEvents as CalendarEvent[])
    
    // Force refresh of calendar events
    if (calendarRef.current) {
      setTimeout(() => {
        calendarRef.current?.getApi().refetchEvents();
      }, 0);
    }
  }

  // Define interface for resize info
  interface EventResizeInfo {
    event: {
      id: string;
      start: Date | null;
      end: Date | null;
    };
    oldEvent?: unknown;
    endDelta?: unknown;
    startDelta?: unknown;
    revert?: () => void;
    view?: unknown;
    el?: HTMLElement;
    jsEvent?: unknown;
  }

  // Handle event resize
  const handleEventResize = (resizeInfo: EventResizeInfo) => {
    const updatedEvents = events.map(event => {
      if (event.id === resizeInfo.event.id) {
        return {
          ...event,
          start: resizeInfo.event.start || event.start,
          end: resizeInfo.event.end || event.end
        }
      }
      return event
    })
    
    setEvents(updatedEvents as CalendarEvent[])
    
    // Force refresh of calendar events
    if (calendarRef.current) {
      setTimeout(() => {
        calendarRef.current?.getApi().refetchEvents();
      }, 0);
    }
  }

  // Available calendars
  const availableCalendars = [
    { id: 'default', name: 'Default Calendar', icon: <CalendarIcon className="h-4 w-4 mr-2" />, disabled: false },
    { id: 'google', name: 'tharunkmr3@gmail.com', icon: <CalendarIcon className="h-4 w-4 mr-2 text-red-500" />, disabled: false },
  ]

  // Handle event type filter selection
  const handleEventTypeFilter = (typeId: string) => {
    setSelectedEventType(selectedEventType === typeId ? null : typeId)
  }

  // Handle calendar selection
  const handleCalendarChange = (value: string) => {
    setSelectedCalendar(value)
  }

  // Handle add calendar button click
  const handleAddCalendar = () => {
    // Open Google Auth modal
    setIsGoogleAuthModalOpen(true)
    
    // In a real implementation, you would generate this URL from your backend
    // This is a placeholder URL structure
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '30139739219-1ugmoq0bl2qc4qrgq9fs3jet2ob3nimd.apps.googleusercontent.com'
    const redirectUri = encodeURIComponent(window.location.origin + '/google-auth-callback.html')
    const scope = encodeURIComponent('https://www.googleapis.com/auth/calendar')
    const responseType = 'code'
    const accessType = 'offline'
    const prompt = 'consent'
    
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=${responseType}&scope=${scope}&access_type=${accessType}&prompt=${prompt}`
    
    setGoogleAuthUrl(authUrl)
  }
  
  // Handle Google auth
  const handleGoogleAuth = useCallback(() => {
    if (!googleAuthUrl) {
      console.error('Google Auth URL is not set')
      return
    }
    
    console.log('Opening Google Auth URL:', googleAuthUrl)
    
    // Open Google auth URL in a new window
    const authWindow = window.open(googleAuthUrl, 'Google Calendar Authorization', 'width=600,height=600')
    
    if (!authWindow) {
      console.error('Failed to open popup window. Please check if popups are blocked.')
      return
    }
    
    // Function to handle messages from the popup window
    const handleAuthMessage = async (event: MessageEvent) => {
      // Verify origin for security
      if (event.origin !== window.location.origin) {
        console.log('Ignoring message from unknown origin:', event.origin);
        return;
      }
      
      console.log('Received message:', event.data)
      
      if (event.data.type === 'google-auth-success') {
        try {
          console.log('Auth success, exchanging code for tokens...');
          // Exchange code for tokens
          await exchangeCodeForTokens(event.data.code)
          
          // Update state
          setIsGoogleConnected(true)
          
          // Close the modal
          setIsGoogleAuthModalOpen(false)
          
          // Fetch Google Calendar events
          fetchGoogleEvents()
        } catch (error) {
          console.error('Error handling Google auth:', error)
        }
        
        // Remove the event listener
        window.removeEventListener('message', handleAuthMessage)
      } else if (event.data.type === 'google-auth-error') {
        console.error('Google auth error:', event.data.error);
        window.removeEventListener('message', handleAuthMessage);
      }
    }
    
    // Add event listener for messages from the popup window
    window.addEventListener('message', handleAuthMessage)
  }, [googleAuthUrl, setIsGoogleConnected, setIsGoogleAuthModalOpen, fetchGoogleEvents])
  
  // Handle Google auth disconnect
  const handleGoogleDisconnect = () => {
    // Clear tokens
    clearTokens()
    
    // Update state
    setIsGoogleConnected(false)
    setGoogleEvents([])
  }

  const getIconComponent = (iconName: string) => {
    switch (iconName) {
      case 'meeting':
        return <Users className="h-4 w-4" />;
      case 'work':
        return <Briefcase className="h-4 w-4" />;
      case 'personal':
        return <Heart className="h-4 w-4" />;
      case 'education':
        return <GraduationCap className="h-4 w-4" />;
      case 'travel':
        return <Plane className="h-4 w-4" />;
      case 'social':
        return <Users className="h-4 w-4" />;
      case 'celebration':
        return <Gift className="h-4 w-4" />;
      case 'entertainment':
        return <Music className="h-4 w-4" />;
      case 'appointment':
        return <Phone className="h-4 w-4" />;
      default:
        return <CalendarIcon className="h-4 w-4" />;
    }
  };

  // Create a new event with auto-detected type
  const handleCreateEvent = () => {
    if (!newEvent.title) return
    
    // Detect event type based on title and description
    const { type, icon, color } = detectEventType(newEvent.title, newEvent.description);
    
    // Use detected color if no color was manually selected
    const eventColor = newEvent.backgroundColor === '#3788d8' ? color : newEvent.backgroundColor;
    
    const eventToAdd: CalendarEvent = {
      id: Date.now().toString(),
      title: newEvent.title || 'Untitled Event',
      start: newEvent.start || new Date(),
      end: newEvent.end || new Date(),
      allDay: newEvent.allDay || false,
      description: newEvent.description || '',
      backgroundColor: eventColor,
      borderColor: eventColor,
      textColor: '#ffffff',
      eventType: type,
      eventIcon: icon,
      recurrence: newEvent.recurrence || {
        frequency: 'none',
        interval: 1,
        endDate: null,
        count: null
      },
      // Add additional fields for Google Calendar compatibility
      location: newEvent.location,
      attendees: newEvent.attendees,
      visibility: newEvent.visibility,
      reminders: newEvent.reminders,
      status: 'confirmed'
    }
    
    let newEvents: CalendarEvent[] = [];
    
    // If the event has recurrence, create recurring instances
    if (eventToAdd.recurrence && eventToAdd.recurrence.frequency !== 'none') {
      newEvents = [eventToAdd];
      
      // Create recurring events
      if (eventToAdd.recurrence.count) {
        // Create a specific number of occurrences
        for (let i = 1; i < eventToAdd.recurrence.count; i++) {
          newEvents.push(createRecurringEvent(eventToAdd, i));
        }
      } else if (eventToAdd.recurrence.endDate) {
        // Create occurrences until end date
        let occurrenceIndex = 1;
        let nextEvent = createRecurringEvent(eventToAdd, occurrenceIndex);
        
        const endDate = typeof eventToAdd.recurrence.endDate === 'string' 
          ? new Date(eventToAdd.recurrence.endDate)
          : eventToAdd.recurrence.endDate;
          
        while (new Date(nextEvent.start) <= endDate) {
          newEvents.push(nextEvent);
          occurrenceIndex++;
          nextEvent = createRecurringEvent(eventToAdd, occurrenceIndex);
        }
      } else {
        // Create a reasonable number of occurrences (e.g., 10)
        for (let i = 1; i < 10; i++) {
          newEvents.push(createRecurringEvent(eventToAdd, i));
        }
      }
    } else {
      newEvents = [eventToAdd];
    }
    
    // Update events state with new events
    const updatedEvents = [...events, ...newEvents];
    setEvents(updatedEvents);
    
    // Force refresh of calendar events
    if (calendarRef.current) {
      setTimeout(() => {
        calendarRef.current?.getApi().refetchEvents();
      }, 0);
    }
    
    setIsEventModalOpen(false);
    setNewEvent({
      title: '',
      description: '',
      allDay: false,
      backgroundColor: '#3788d8',
      recurrence: {
        frequency: 'none',
        interval: 1,
        endDate: null,
        count: null
      }
    });
  }
  
  // Create a recurring event instance
  const createRecurringEvent = (baseEvent: CalendarEvent, occurrenceIndex: number): CalendarEvent => {
    const interval = baseEvent.recurrence?.interval || 1;
    const multiplier = occurrenceIndex * interval;
    
    let startDate = typeof baseEvent.start === 'string' 
      ? new Date(baseEvent.start) 
      : new Date(baseEvent.start);
      
    let endDate = typeof baseEvent.end === 'string' 
      ? new Date(baseEvent.end) 
      : new Date(baseEvent.end);
    
    // Calculate new dates based on recurrence pattern
    switch (baseEvent.recurrence?.frequency) {
      case 'daily':
        startDate = addDays(startDate, multiplier);
        endDate = addDays(endDate, multiplier);
        break;
      case 'weekly':
        startDate = addWeeks(startDate, multiplier);
        endDate = addWeeks(endDate, multiplier);
        break;
      case 'monthly':
        startDate = addMonths(startDate, multiplier);
        endDate = addMonths(endDate, multiplier);
        break;
      case 'yearly':
        startDate = addYears(startDate, multiplier);
        endDate = addYears(endDate, multiplier);
        break;
    }
    
    return {
      ...baseEvent,
      id: `${baseEvent.id}-${occurrenceIndex}`,
      start: startDate,
      end: endDate
    };
  }

  // Edit an existing event
  const handleEditEvent = () => {
    if (selectedEvent && newEvent.title) {
      // Detect event type based on title and description
      const { type, icon, color } = detectEventType(
        newEvent.title, 
        newEvent.description || selectedEvent.description
      );
      
      // Use detected color if no color was manually selected
      const wasColorChanged = newEvent.backgroundColor !== selectedEvent.backgroundColor;
      const eventColor = wasColorChanged ? newEvent.backgroundColor : color;
      
      const updatedEvents = events.map(event => {
        if (event.id === selectedEvent.id) {
          return {
            ...event,
            title: newEvent.title || event.title,
            description: newEvent.description || event.description,
            start: newEvent.start || event.start,
            end: newEvent.end || event.end,
            allDay: newEvent.allDay !== undefined ? newEvent.allDay : event.allDay,
            backgroundColor: eventColor,
            borderColor: eventColor,
            textColor: '#ffffff',
            eventType: type,
            eventIcon: icon,
            // Add additional fields for Google Calendar compatibility
            location: newEvent.location !== undefined ? newEvent.location : event.location,
            attendees: newEvent.attendees !== undefined ? newEvent.attendees : event.attendees,
            visibility: newEvent.visibility !== undefined ? newEvent.visibility : event.visibility,
            reminders: newEvent.reminders !== undefined ? newEvent.reminders : event.reminders,
            recurrence: newEvent.recurrence,
            status: 'confirmed'
          }
        }
        return event
      })
      
      setEvents(updatedEvents)
      
      // Force refresh of calendar events
      if (calendarRef.current) {
        setTimeout(() => {
          calendarRef.current?.getApi().refetchEvents();
        }, 0);
      }
      
      setIsEventModalOpen(false)
      setIsViewEventModalOpen(false)
      setSelectedEvent(null)
    }
  }

  // Delete an event
  const handleDeleteEvent = () => {
    if (selectedEvent) {
      const updatedEvents = events.filter(event => event.id !== selectedEvent.id)
      setEvents(updatedEvents)
      
      // Force refresh of calendar events
      if (calendarRef.current) {
        setTimeout(() => {
          calendarRef.current?.getApi().refetchEvents();
        }, 0);
      }
      
      setIsViewEventModalOpen(false)
      setSelectedEvent(null)
    }
  }

  // Open edit modal for an existing event
  const openEditModal = () => {
    if (selectedEvent) {
      const eventColor = selectedEvent.backgroundColor || '#3788d8';
      
      setNewEvent({
        title: selectedEvent.title,
        description: selectedEvent.description || '',
        start: selectedEvent.start,
        end: selectedEvent.end,
        allDay: selectedEvent.allDay,
        backgroundColor: eventColor,
        borderColor: eventColor,
        eventType: selectedEvent.eventType || 'general',
        eventIcon: selectedEvent.eventIcon || 'calendar',
        recurrence: selectedEvent.recurrence || {
          frequency: 'none',
          interval: 1,
          endDate: null,
          count: null
        }
      })
      
      // Update CSS variables for the calendar
      if (calendarWrapperRef.current) {
        calendarWrapperRef.current.style.setProperty('--event-bg-color', eventColor);
        calendarWrapperRef.current.style.setProperty('--event-border-color', eventColor);
      }
      
      setIsEditing(true)
      setIsViewEventModalOpen(false)
      setIsEventModalOpen(true)
    }
  }

  // Format date for display
  const formatEventDate = (date: Date | string) => {
    if (typeof date === 'string') {
      date = new Date(date)
    }
    return format(date, 'EEEE, MMMM d • h:mm a')
  }

  // Handle event type selection
  const handleEventTypeChange = (type: string) => {
    // Find the event type in our predefined list
    const eventType = eventTypes.find(et => et.id === type) || 
                      { id: 'general', label: 'General', icon: <CalendarIcon className="h-4 w-4" />, color: '#3788d8' };
    
    // Update the new event with the selected type and its associated icon
    setNewEvent({
      ...newEvent,
      eventType: eventType.id,
      eventIcon: eventType.id, // Using id as icon name for consistency
      // Only update color if user hasn't manually selected one
      backgroundColor: newEvent.backgroundColor === '#3788d8' ? eventType.color : newEvent.backgroundColor,
      borderColor: newEvent.backgroundColor === '#3788d8' ? eventType.color : newEvent.backgroundColor
    });
    
    // Update CSS variables for the calendar
    if (calendarWrapperRef.current) {
      const color = newEvent.backgroundColor === '#3788d8' ? eventType.color : (newEvent.backgroundColor || '#3788d8');
      calendarWrapperRef.current.style.setProperty('--event-bg-color', color);
      calendarWrapperRef.current.style.setProperty('--event-border-color', color);
    }
  };

  // Handle recurrence frequency change
  const handleRecurrenceChange = (frequency: string) => {
    setNewEvent({
      ...newEvent,
      recurrence: {
        ...newEvent.recurrence!,
        frequency,
        // Reset other recurrence properties when changing frequency
        interval: 1,
        endDate: null,
        count: null
      }
    });
  };
  
  // Format date for display in the date picker
  const formatDateForPicker = (date: Date | string | null | undefined) => {
    if (!date) return '';
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return format(dateObj, 'yyyy-MM-dd');
  };
  
  // Parse date from the date picker
  const parseDateFromPicker = (dateString: string) => {
    if (!dateString) return null;
    return parseISO(dateString);
  };

  if (!mounted) {
    return null
  }

  const renderCustomButtons = () => {
    return (
      <div className="apple-calendar-controls">
        <div className="calendar-nav">
          <Button variant="ghost" size="icon" className="calendar-nav-button" onClick={handlePrev}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          
          <div className="calendar-title text-lg font-semibold">
            {currentTitle}
          </div>
          
          <Button variant="ghost" size="icon" className="calendar-nav-button" onClick={handleNext}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          
          <Button variant="ghost" className="today-button ml-2" onClick={handleToday}>
            Today
          </Button>
        </div>
        
        <div className="view-options">
          <div className="view-selector">
            <Button 
              variant="ghost"
              size="sm" 
              onClick={() => handleViewChange('dayGridMonth')}
              className={cn(
                "view-button",
                currentView === 'dayGridMonth' && "bg-neutral-700"
              )}
            >
              Month
            </Button>
            <Button 
              variant="ghost"
              size="sm" 
              onClick={() => handleViewChange('timeGridWeek')}
              className={cn(
                "view-button",
                currentView === 'timeGridWeek' && "bg-neutral-700"
              )}
            >
              Week
            </Button>
            <Button 
              variant="ghost"
              size="sm" 
              onClick={() => handleViewChange('timeGridDay')}
              className={cn(
                "view-button",
                currentView === 'timeGridDay' && "bg-neutral-700"
              )}
            >
              Day
            </Button>
            <Button 
              variant="ghost"
              size="sm" 
              onClick={() => handleViewChange('dayGridYear')}
              className={cn(
                "view-button",
                currentView === 'dayGridYear' && "bg-neutral-700"
              )}
            >
              Year
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Custom event rendering
  const renderEventContent = (eventInfo: EventContentArg) => {
    const event = events.find(e => e.id === eventInfo.event.id);
    const iconName = event?.eventIcon || 'calendar';
    
    return (
      <div className="flex items-center gap-1 w-full overflow-hidden">
        <span className="flex-shrink-0">
          {getIconComponent(iconName)}
        </span>
        <span className="truncate">{eventInfo.event.title}</span>
      </div>
    );
  };

  // Custom Year Calendar View Component
  const YearCalendarView = () => {
    const months = eachMonthOfInterval({
      start: startOfYear(currentDate),
      end: endOfYear(currentDate)
    });

    // Function to get events for a specific day
    const getEventsForDay = (day: Date) => {
      return events.filter(event => {
        const eventStart = typeof event.start === 'string' ? new Date(event.start) : event.start;
        return isSameDay(eventStart, day);
      });
    };

    // Function to render a single month
    const renderMonth = (month: Date) => {
      const monthStart = startOfMonth(month);
      const monthEnd = endOfMonth(month);
      const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
      
      // Get days from previous and next months to fill the calendar grid
      const dayOfWeek = monthStart.getDay();
      const daysInMonth = days.length;
      
      // Create a 7x6 grid (max 6 weeks in a month)
      const calendarDays: (Date | null)[] = Array(7 * 6).fill(null);
      
      // Fill in days from previous month
      for (let i = 0; i < dayOfWeek; i++) {
        const prevDay = new Date(monthStart);
        prevDay.setDate(prevDay.getDate() - (dayOfWeek - i));
        calendarDays[i] = prevDay;
      }
      
      // Fill in the actual days of the month
      days.forEach((day, index) => {
        calendarDays[dayOfWeek + index] = day;
      });
      
      // Fill in days from next month
      const remainingCells = calendarDays.length - (dayOfWeek + daysInMonth);
      for (let i = 0; i < remainingCells; i++) {
        const nextDay = new Date(monthEnd);
        nextDay.setDate(nextDay.getDate() + i + 1);
        calendarDays[dayOfWeek + daysInMonth + i] = nextDay;
      }
      
      return (
        <div key={month.toString()} className="month-container">
          <h3 className="text-red-500 font-semibold mb-2 text-center">{format(month, 'MMMM')}</h3>
          <div className="grid grid-cols-7 gap-1">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
              <div key={index} className="text-center text-xs text-gray-400 mb-1">
                {day}
              </div>
            ))}
            
            {calendarDays.map((day, index) => {
              if (!day) {
                return <div key={`empty-${index}`} className="text-center p-1 text-xs text-gray-600"></div>;
              }
              
              const isCurrentMonth = isSameMonth(day, month);
              const isCurrentDay = isToday(day);
              const dayEvents = getEventsForDay(day);
              const hasEvents = dayEvents.length > 0;
              
              return (
                <div 
                  key={day.toString()} 
                  className={cn(
                    "text-center py-1 text-xs cursor-pointer",
                    isCurrentMonth ? "text-white" : "text-gray-600",
                    isCurrentDay ? "bg-red-500 rounded-full" : "", "w-[24px] ml-1",
                    hasEvents && !isCurrentDay ? "text-red-500 font-bold" : ""
                  )}
                  onClick={() => {
                    if (calendarRef.current) {
                      const api = calendarRef.current.getApi();
                      api.changeView('dayGridMonth');
                      api.gotoDate(day);
                      setCurrentView('dayGridMonth');
                      setCurrentTitle(api.view.title);
                      setCurrentDate(day);
                    }
                  }}
                >
                  {format(day, 'd')}
                </div>
              );
            })}
          </div>
        </div>
      );
    };

    return (
      <div className="year-calendar-view bg-black text-white p-6 overflow-auto" style={{ minHeight: '600px' }}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {months.map(renderMonth)}
        </div>
      </div>
    );
  };

  // Handle RSVP response
  const handleRsvpResponse = async (response: 'accepted' | 'declined' | 'tentative') => {
    if (!selectedEvent || !selectedEvent.attendees) return;
    
    // Find the current user in attendees (assuming the first attendee with self=true is the current user)
    // In a real app, you would use the authenticated user's email
    const currentUserEmail = selectedEvent.organizer?.self ? selectedEvent.organizer.email : undefined;
    
    // Update the attendees list with the new response status
    const updatedAttendees = selectedEvent.attendees.map(attendee => {
      if (attendee.email === currentUserEmail || attendee.self) {
        return {
          ...attendee,
          responseStatus: response
        };
      }
      return attendee;
    });
    
    // If the current user is not in the attendees list, add them
    if (!updatedAttendees.some(a => a.email === currentUserEmail)) {
      updatedAttendees.push({
        email: currentUserEmail || 'current-user@example.com',
        responseStatus: response,
        self: true
      });
    }
    
    // Update the selected event
    const updatedEvent = {
      ...selectedEvent,
      attendees: updatedAttendees
    };
    
    setSelectedEvent(updatedEvent);
    
    // If it's a local event, update it in the events array
    if (!selectedEvent.source || selectedEvent.source !== 'google') {
      const updatedEvents = events.map(event => 
        event.id === selectedEvent.id ? updatedEvent : event
      );
      setEvents(updatedEvents);
    } else {
      // For Google events, make an API call to update the response
      try {
        // Show loading state
        console.log(`Updating RSVP response to "${response}" for Google event ${selectedEvent.id}...`);
        
        // Get access token
        const accessToken = await getAccessToken();
        if (!accessToken) {
          console.error('Failed to get access token');
          return;
        }
        
        // Extract the original Google event ID (remove the 'google-' prefix)
        const googleEventId = selectedEvent.id.startsWith('google-') 
          ? selectedEvent.id.substring(7) 
          : selectedEvent.id;
        
        // Try the direct respond method first (simpler and more reliable)
        const success = await respondToGoogleEvent(accessToken, googleEventId, response);
        
        if (success) {
          console.log('RSVP response updated successfully');
        } else {
          console.error('Failed to update RSVP response');
        }
        
        // Refresh Google events to get the updated data
        fetchGoogleEvents();
      } catch (error) {
        console.error('Error updating RSVP response:', error);
      }
    }
  };
  
  // Method to respond to Google Calendar events
  const respondToGoogleEvent = async (accessToken: string, eventId: string, responseStatus: 'accepted' | 'declined' | 'tentative') => {
    try {
      // This endpoint is specifically for responding to events
      const response_url = `https://www.googleapis.com/calendar/v3/events/${encodeURIComponent(eventId)}/respond`;
      
      // In a production app, you would typically use a server-side proxy to handle CORS
      // For this demo, we'll use the client-side approach with proper headers
      const responseData = await fetch(response_url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          responseStatus: responseStatus
        }),
        mode: 'cors', // Explicitly set CORS mode
        credentials: 'same-origin'
      });
      
      if (!responseData.ok) {
        console.error(`Failed to respond to event: ${responseData.statusText}`);
        
        // Try an alternative approach - updating the event directly
        return await updateGoogleEventAttendee(accessToken, eventId, responseStatus);
      }
      
      return true;
    } catch (error) {
      console.error('Error responding to Google event:', error);
      return false;
    }
  };
  
  // Alternative method to update an attendee's response status
  const updateGoogleEventAttendee = async (accessToken: string, eventId: string, responseStatus: 'accepted' | 'declined' | 'tentative') => {
    try {
      // Get the current user's email
      const userEmail = selectedEvent?.organizer?.email || 'current-user@example.com';
      
      // Get the calendar ID (default to primary)
      const calendarId = 'primary';
      
      // This endpoint is for updating an event
      const update_url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`;
      
      // First, get the current event to avoid overwriting other fields
      const getResponse = await fetch(update_url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Accept': 'application/json'
        },
        mode: 'cors',
        credentials: 'same-origin'
      });
      
      if (!getResponse.ok) {
        console.error(`Failed to get event: ${getResponse.statusText}`);
        return false;
      }
      
      const eventData = await getResponse.json();
      
      // Update the attendee's response status
      const updatedAttendees = eventData.attendees ? [...eventData.attendees] : [];
      const attendeeIndex = updatedAttendees.findIndex(a => a.email === userEmail);
      
      if (attendeeIndex >= 0) {
        updatedAttendees[attendeeIndex].responseStatus = responseStatus;
      } else {
        updatedAttendees.push({
          email: userEmail,
          responseStatus: responseStatus
        });
      }
      
      // Update the event
      const updateResponse = await fetch(update_url, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          attendees: updatedAttendees
        }),
        mode: 'cors',
        credentials: 'same-origin'
      });
      
      if (!updateResponse.ok) {
        console.error(`Failed to update event: ${updateResponse.statusText}`);
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('Error updating Google event attendee:', error);
      return false;
    }
  };

  return (
    <div 
      ref={calendarWrapperRef}
      className={cn(
        "flex-1 min-h-[500px] h-full w-full rounded-lg border bg-card text-card-foreground shadow-sm",
        "fullcalendar-custom apple-calendar", // Combined classes for styling
      )}>
      <style jsx global>{`
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
      {renderCustomButtons()}
      
      {/* Event Type Carousel Filters and Calendar Selector */}
      <div className="flex items-center px-4 py-2 border-b">
        {/* Event Type Carousel Filters */}
        <div className="flex-1 mr-4 overflow-hidden h-12 relative">
          <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-r from-transparent to-card z-10 pointer-events-none"></div>
          <div className="overflow-x-auto hide-scrollbar w-full h-full" style={{ WebkitOverflowScrolling: 'touch' }}>
            <div className="flex space-x-2 p-1 snap-x snap-mandatory scroll-smooth h-full items-center pr-16">
              {eventTypes.map((type) => (
                <Button key={type.id}
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-1 rounded-full flex-shrink-0 snap-start touch-manipulation"
                  style={{ 
                    backgroundColor: selectedEventType === type.id ? type.color : 'transparent',
                    color: selectedEventType === type.id ? 'white' : 'inherit'
                  }}
                  onClick={() => handleEventTypeFilter(type.id)}
                >
                  <span style={{ color: selectedEventType === type.id ? '#ffffff' : type.color }}>{type.icon}</span>
                  <span>{type.label}</span>
                </Button>
              ))}
            </div>
          </div>
        </div>
        
        {/* Calendar Selector and Add Button */}
        <div className="flex items-center gap-2">
          <Select
            value={selectedCalendar}
            onValueChange={handleCalendarChange}
          >
            <SelectTrigger className="w-[200px] h-9">
              <SelectValue placeholder="Select Calendar" />
            </SelectTrigger>
            <SelectContent>
              {availableCalendars.map((cal) => (
                <SelectItem 
                  key={cal.id} 
                  value={cal.id}
                  disabled={cal.disabled}
                  className="flex items-center"
                >
                  <div className="flex items-center">
                    {cal.icon}
                    <span>{cal.name}</span>
                    {cal.id === 'google' && isLoadingGoogleEvents && (
                      <span className="ml-2 h-3 w-3 rounded-full bg-blue-500 animate-pulse"></span>
                    )}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Button 
            variant="outline" 
            size="icon" 
            className="h-9 w-9"
            onClick={handleAddCalendar}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>
      
      <div className="relative">
        {currentView === 'dayGridYear' && (
          <div className="absolute inset-0 z-10">
            <YearCalendarView />
          </div>
        )}
        
        <div className={currentView === 'dayGridYear' ? 'opacity-0 pointer-events-none' : ''}>
          <FullCalendar
            ref={calendarRef}
            plugins={[
              dayGridPlugin,
              timeGridPlugin,
              interactionPlugin
            ]}
            initialView="dayGridMonth"
            headerToolbar={false} // We're using custom header
            editable={true}
            selectable={true}
            selectMirror={true}
            dayMaxEvents={true}
            weekends={true}
            nowIndicator={true}
            height="auto"
            aspectRatio={1.8}
            contentHeight={600}
            slotMinTime="06:00:00"
            slotMaxTime="22:00:00"
            expandRows={true}
            stickyHeaderDates={true}
            firstDay={0} // Start week on Sunday
            dayHeaderFormat={{ weekday: 'short' }} // Short day names
            eventTimeFormat={{
              hour: 'numeric',
              minute: '2-digit',
              meridiem: 'short'
            }}
            events={filteredEvents.map(event => ({
              ...event,
              extendedProps: {
                description: event.description,
                eventType: event.eventType,
                eventIcon: event.eventIcon,
                source: event.source,
                location: event.location,
                htmlLink: event.htmlLink,
                attendees: event.attendees,
                organizer: event.organizer,
                conferenceData: event.conferenceData,
                status: event.status,
                visibility: event.visibility,
                reminders: event.reminders,
                originalEvent: event.originalEvent
              }
            }))}
            select={handleDateSelect}
            eventClick={handleEventClick}
            eventDrop={handleEventDrop}
            eventResize={handleEventResize}
            eventContent={renderEventContent} // Custom event rendering
            eventBackgroundColor="var(--event-bg-color)"
            eventBorderColor="var(--event-border-color)"
            eventTextColor="#ffffff"
            views={{
              dayGridMonth: {
                dayHeaderFormat: { weekday: 'short' },
                dayMaxEventRows: 6,
                fixedWeekCount: false
              },
              timeGridWeek: {
                dayHeaderFormat: { weekday: 'short', month: 'numeric', day: 'numeric' },
                slotLabelFormat: {
                  hour: 'numeric',
                  minute: '2-digit',
                  hour12: true
                }
              },
              timeGridDay: {
                dayHeaderFormat: { weekday: 'long', month: 'long', day: 'numeric' },
                slotLabelFormat: {
                  hour: 'numeric',
                  minute: '2-digit',
                  hour12: true
                }
              }
            }}
            eventDisplay="block"
            eventClassNames="apple-calendar-event"
            dayCellClassNames="apple-calendar-day"
            dayHeaderClassNames="apple-calendar-dayheader"
            viewClassNames="apple-calendar-view"
          />
        </div>
      </div>

      {/* Create/Edit Event Modal */}
      <Dialog open={isEventModalOpen} onOpenChange={setIsEventModalOpen}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Edit Event' : 'Add New Event'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                placeholder="Event title"
                value={newEvent.title || ''}
                onChange={(e) => setNewEvent({...newEvent, title: e.target.value})}
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Event description"
                value={newEvent.description || ''}
                onChange={(e) => setNewEvent({...newEvent, description: e.target.value})}
              />
            </div>
            
            {/* Location Field */}
            <div className="grid gap-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                placeholder="Event location"
                value={newEvent.location || ''}
                onChange={(e) => setNewEvent({...newEvent, location: e.target.value})}
              />
            </div>
            
            {/* Date and Time Selection */}
            <div className="grid gap-2">
              <Label className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4" />
                <span>Date & Time</span>
              </Label>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="startDate">Start Date</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={formatDateForPicker(selectedDates?.start)}
                    onChange={(e) => {
                      if (selectedDates) {
                        const newDate = parseDateFromPicker(e.target.value);
                        if (newDate) {
                          const newStartDate = new Date(newDate);
                          newStartDate.setHours(selectedDates.start.getHours());
                          newStartDate.setMinutes(selectedDates.start.getMinutes());
                          
                          setSelectedDates({
                            ...selectedDates,
                            start: newStartDate
                          });
                          
                          setNewEvent({
                            ...newEvent,
                            start: newStartDate
                          });
                        }
                      }
                    }}
                  />
                </div>
                
                {!newEvent.allDay && (
                  <div className="grid gap-2">
                    <Label htmlFor="startTime">Start Time</Label>
                    <Input
                      id="startTime"
                      type="time"
                      value={selectedDates ? format(selectedDates.start, 'HH:mm') : ''}
                      onChange={(e) => {
                        if (selectedDates) {
                          const [hours, minutes] = e.target.value.split(':').map(Number);
                          const newStartDate = new Date(selectedDates.start);
                          newStartDate.setHours(hours);
                          newStartDate.setMinutes(minutes);
                          
                          setSelectedDates({
                            ...selectedDates,
                            start: newStartDate
                          });
                          
                          setNewEvent({
                            ...newEvent,
                            start: newStartDate
                          });
                        }
                      }}
                    />
                  </div>
                )}
                
                <div className="grid gap-2">
                  <Label htmlFor="endDate">End Date</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={formatDateForPicker(selectedDates?.end)}
                    onChange={(e) => {
                      if (selectedDates) {
                        const newDate = parseDateFromPicker(e.target.value);
                        if (newDate) {
                          const newEndDate = new Date(newDate);
                          newEndDate.setHours(selectedDates.end.getHours());
                          newEndDate.setMinutes(selectedDates.end.getMinutes());
                          
                          setSelectedDates({
                            ...selectedDates,
                            end: newEndDate
                          });
                          
                          setNewEvent({
                            ...newEvent,
                            end: newEndDate
                          });
                        }
                      }
                    }}
                  />
                </div>
                
                {!newEvent.allDay && (
                  <div className="grid gap-2">
                    <Label htmlFor="endTime">End Time</Label>
                    <Input
                      id="endTime"
                      type="time"
                      value={selectedDates ? format(selectedDates.end, 'HH:mm') : ''}
                      onChange={(e) => {
                        if (selectedDates) {
                          const [hours, minutes] = e.target.value.split(':').map(Number);
                          const newEndDate = new Date(selectedDates.end);
                          newEndDate.setHours(hours);
                          newEndDate.setMinutes(minutes);
                          
                          setSelectedDates({
                            ...selectedDates,
                            end: newEndDate
                          });
                          
                          setNewEvent({
                            ...newEvent,
                            end: newEndDate
                          });
                        }
                      }}
                    />
                  </div>
                )}
              </div>
              
              <div className="flex items-center space-x-2 mt-2">
                <input
                  type="checkbox"
                  id="allDay"
                  checked={newEvent.allDay || false}
                  onChange={(e) => setNewEvent({...newEvent, allDay: e.target.checked})}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="allDay">All Day</Label>
              </div>
            </div>
            
            {/* Attendees Section */}
            <div className="grid gap-2">
              <Label className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                <span>Attendees</span>
              </Label>
              
              {/* Display existing attendees */}
              {newEvent.attendees && newEvent.attendees.length > 0 && (
                <div className="mb-2">
                  {newEvent.attendees.map((attendee, index) => (
                    <div key={index} className="flex items-center gap-2 mb-1">
                      <span>{attendee.email}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const updatedAttendees = [...newEvent.attendees!];
                          updatedAttendees.splice(index, 1);
                          setNewEvent({...newEvent, attendees: updatedAttendees});
                        }}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              
              {/* Add new attendee */}
              <div className="flex gap-2">
                <Input
                  id="newAttendee"
                  placeholder="Add attendee email"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const input = e.currentTarget;
                      const email = input.value.trim();
                      
                      if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                        const existingAttendees = newEvent.attendees || [];
                        if (!existingAttendees.some(a => a.email === email)) {
                          setNewEvent({
                            ...newEvent, 
                            attendees: [...existingAttendees, { email }]
                          });
                          input.value = '';
                        }
                      }
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    const input = document.getElementById('newAttendee') as HTMLInputElement;
                    const email = input.value.trim();
                    
                    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                      const existingAttendees = newEvent.attendees || [];
                      if (!existingAttendees.some(a => a.email === email)) {
                        setNewEvent({
                          ...newEvent, 
                          attendees: [...existingAttendees, { email }]
                        });
                        input.value = '';
                      }
                    }
                  }}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
            
            {/* Visibility Options */}
            <div className="grid gap-2">
              <Label htmlFor="visibility">Visibility</Label>
              <Select 
                value={newEvent.visibility || 'default'} 
                onValueChange={(value) => setNewEvent({...newEvent, visibility: value})}
              >
                <SelectTrigger id="visibility">
                  <SelectValue placeholder="Select visibility" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">Default</SelectItem>
                  <SelectItem value="public">Public</SelectItem>
                  <SelectItem value="private">Private</SelectItem>
                  <SelectItem value="confidential">Confidential</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {/* Recurrence Options */}
            <div className="grid gap-2">
              <Label className="flex items-center gap-2">
                <Repeat className="h-4 w-4" />
                <span>Recurrence</span>
              </Label>
              
              <Select 
                value={newEvent.recurrence?.frequency || 'none'} 
                onValueChange={handleRecurrenceChange}
              >
                <SelectTrigger id="recurrence">
                  <SelectValue placeholder="Does not repeat" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Does not repeat</SelectItem>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
              
              {newEvent.recurrence?.frequency !== 'none' && (
                <div className="grid gap-4 mt-2">
                  <div className="grid grid-cols-2 gap-4 items-center">
                    <Label htmlFor="interval">Repeat every</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        id="interval"
                        type="number"
                        min="1"
                        max="99"
                        value={newEvent.recurrence?.interval || 1}
                        onChange={(e) => setNewEvent({
                          ...newEvent,
                          recurrence: {
                            ...newEvent.recurrence!,
                            interval: parseInt(e.target.value) || 1
                          }
                        })}
                        className="w-16"
                      />
                      <span>
                        {newEvent.recurrence?.frequency === 'daily' && 'day(s)'}
                        {newEvent.recurrence?.frequency === 'weekly' && 'week(s)'}
                        {newEvent.recurrence?.frequency === 'monthly' && 'month(s)'}
                        {newEvent.recurrence?.frequency === 'yearly' && 'year(s)'}
                      </span>
                    </div>
                  </div>
                  
                  <div className="grid gap-2">
                    <Label>Ends</Label>
                    <div className="grid gap-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          id="neverEnd"
                          name="recurrenceEnd"
                          checked={!newEvent.recurrence?.endDate && !newEvent.recurrence?.count}
                          onChange={() => setNewEvent({
                            ...newEvent,
                            recurrence: {
                              ...newEvent.recurrence!,
                              endDate: null,
                              count: null
                            }
                          })}
                        />
                        <Label htmlFor="neverEnd" className="font-normal">Never</Label>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          id="endAfterCount"
                          name="recurrenceEnd"
                          checked={!!newEvent.recurrence?.count}
                          onChange={() => setNewEvent({
                            ...newEvent,
                            recurrence: {
                              ...newEvent.recurrence!,
                              endDate: null,
                              count: 10
                            }
                          })}
                        />
                        <Label htmlFor="endAfterCount" className="font-normal">After</Label>
                        <Input
                          type="number"
                          min="1"
                          max="999"
                          value={newEvent.recurrence?.count || 10}
                          onChange={(e) => setNewEvent({
                            ...newEvent,
                            recurrence: {
                              ...newEvent.recurrence!,
                              count: parseInt(e.target.value) || 10,
                              endDate: null
                            }
                          })}
                          disabled={!newEvent.recurrence?.count}
                          className="w-16"
                        />
                        <span>occurrences</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          id="endOnDate"
                          name="recurrenceEnd"
                          checked={!!newEvent.recurrence?.endDate}
                          onChange={() => {
                            // Default to 1 month from start date
                            const startDate = typeof newEvent.start === 'string' 
                              ? new Date(newEvent.start) 
                              : newEvent.start as Date;
                              
                            const defaultEndDate = addMonths(startDate, 1);
                            
                            setNewEvent({
                              ...newEvent,
                              recurrence: {
                                ...newEvent.recurrence!,
                                endDate: defaultEndDate,
                                count: null
                              }
                            });
                          }}
                        />
                        <Label htmlFor="endOnDate" className="font-normal">On</Label>
                        <Input
                          type="date"
                          value={formatDateForPicker(newEvent.recurrence?.endDate)}
                          onChange={(e) => {
                            const newDate = parseDateFromPicker(e.target.value);
                            setNewEvent({
                              ...newEvent,
                              recurrence: {
                                ...newEvent.recurrence!,
                                endDate: newDate,
                                count: null
                              }
                            });
                          }}
                          disabled={!newEvent.recurrence?.endDate}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            {/* Reminders */}
            <div className="grid gap-2">
              <Label className="flex items-center gap-2">
                <CalendarIcon className="h-4 w-4" />
                <span>Reminders</span>
              </Label>
              
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="useDefaultReminders"
                  checked={newEvent.reminders?.useDefault || false}
                  onChange={(e) => setNewEvent({
                    ...newEvent, 
                    reminders: {
                      ...newEvent.reminders || {},
                      useDefault: e.target.checked
                    }
                  })}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="useDefaultReminders">Use default reminders</Label>
              </div>
              
              {!newEvent.reminders?.useDefault && (
                <div className="flex gap-2 mt-2">
                  <Input
                    type="number"
                    min="0"
                    max="40320" // 4 weeks in minutes
                    placeholder="Minutes before"
                    className="w-24"
                    id="reminderMinutes"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      const input = document.getElementById('reminderMinutes') as HTMLInputElement;
                      const minutes = parseInt(input.value);
                      
                      if (!isNaN(minutes) && minutes >= 0) {
                        const existingOverrides = newEvent.reminders?.overrides || [];
                        setNewEvent({
                          ...newEvent,
                          reminders: {
                            useDefault: false,
                            overrides: [...existingOverrides, { method: 'popup', minutes }]
                          }
                        });
                        input.value = '';
                      }
                    }}
                  >
                    Add Reminder
                  </Button>
                </div>
              )}
              
              {/* Display existing reminders */}
              {newEvent.reminders?.overrides && newEvent.reminders.overrides.length > 0 && (
                <div className="mt-2">
                  {newEvent.reminders.overrides.map((reminder, index) => (
                    <div key={index} className="flex items-center gap-2 mb-1">
                      <span>{reminder.minutes} minutes before</span>
                      <button
                        type="button"
                        onClick={() => {
                          const updatedOverrides = [...newEvent.reminders!.overrides!];
                          updatedOverrides.splice(index, 1);
                          setNewEvent({
                            ...newEvent, 
                            reminders: {
                              ...newEvent.reminders!,
                              overrides: updatedOverrides
                            }
                          });
                        }}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center space-x-2">
                <Label htmlFor="color">Color</Label>
                <input
                  type="color"
                  id="color"
                  value={newEvent.backgroundColor || '#3788d8'}
                  onChange={(e) => {
                    const selectedColor = e.target.value;
                    
                    // Update the newEvent state
                    setNewEvent({
                      ...newEvent, 
                      backgroundColor: selectedColor,
                      borderColor: selectedColor
                    });
                    
                    // Immediately update CSS variables for the calendar
                    if (calendarWrapperRef.current) {
                      calendarWrapperRef.current.style.setProperty('--event-bg-color', selectedColor);
                      calendarWrapperRef.current.style.setProperty('--event-border-color', selectedColor);
                    }
                  }}
                  className="h-8 w-8 rounded-full border-0"
                />
              </div>
            </div>
            
            {/* Event Type Selector */}
            <div className="grid gap-2">
              <Label htmlFor="eventType">Event Type</Label>
              <Select 
                value={newEvent.eventType || 'general'} 
                onValueChange={handleEventTypeChange}
              >
                <SelectTrigger id="eventType">
                  <SelectValue placeholder="Select event type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">
                    <div className="flex items-center gap-2">
                      <CalendarIcon className="h-4 w-4" />
                      <span>General</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="meeting">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      <span>Meeting</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="deadline">
                    <div className="flex items-center gap-2">
                      <Briefcase className="h-4 w-4" />
                      <span>Deadline</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="reminder">
                    <div className="flex items-center gap-2">
                      <CalendarIcon className="h-4 w-4" />
                      <span>Reminder</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="travel">
                    <div className="flex items-center gap-2">
                      <Plane className="h-4 w-4" />
                      <span>Travel</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="social">
                    <div className="flex items-center gap-2">
                      <Coffee className="h-4 w-4" />
                      <span>Social</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="education">
                    <div className="flex items-center gap-2">
                      <GraduationCap className="h-4 w-4" />
                      <span>Education</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="health">
                    <div className="flex items-center gap-2">
                      <Heart className="h-4 w-4" />
                      <span>Health</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="celebration">
                    <div className="flex items-center gap-2">
                      <Gift className="h-4 w-4" />
                      <span>Celebration</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="entertainment">
                    <div className="flex items-center gap-2">
                      <Music className="h-4 w-4" />
                      <span>Entertainment</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="call">
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4" />
                      <span>Call</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEventModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={isEditing ? handleEditEvent : handleCreateEvent}>
              {isEditing ? 'Save Changes' : 'Create Event'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Event Modal */}
      <Dialog open={isViewEventModalOpen} onOpenChange={setIsViewEventModalOpen}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto bg-black text-white p-0">
          <VisuallyHidden>
            <DialogTitle>{selectedEvent?.title || 'Event Details'}</DialogTitle>
          </VisuallyHidden>
          <div className="relative">
            {/* Header with close button */}
            <div className="absolute top-4 right-4 flex gap-2">
              {/* Only show delete button for local events */}
              {(!selectedEvent?.source || selectedEvent.source !== 'google') && (
                <button 
                  onClick={handleDeleteEvent}
                  className="text-white bg-transparent hover:bg-gray-800 rounded-full p-2"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              )}
              
            </div>
              
            {/* Main content */}
            <div className="p-6">
              {selectedEvent && (
                <>
                  {/* Title */}
                  <h2 className="text-2xl font-semibold mb-0">{selectedEvent.title}</h2>
                  
                  {/* Date and Time */}
                  <div className="mb-2">
                    <div className="flex items-center gap-2 text-sm text-neutral-400">
                      <CalendarDays className="size-4 text-blue-400" />
                      <p>
                        {selectedEvent.allDay ? (
                          <>
                            {formatEventDate(selectedEvent.start).split('•')[0]}
                            {!isSameDay(
                              typeof selectedEvent.start === 'string' ? new Date(selectedEvent.start) : selectedEvent.start,
                              typeof selectedEvent.end === 'string' ? new Date(selectedEvent.end) : selectedEvent.end
                            ) && (
                              <> - {formatEventDate(selectedEvent.end).split('•')[0]}</>
                            )}
                          </>
                        ) : (
                          <>
                            {formatEventDate(selectedEvent.start)} - {formatEventDate(selectedEvent.end).split('•')[1]}
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                  <Separator orientation='horizontal' className='my-4 bg-neutral-800 h-[1px] '/>
                  {/* Google Meet */}
                  {selectedEvent.conferenceData && selectedEvent.conferenceData.entryPoints && (
                    <div className="mb-6">
                      <div className="flex gap-2">
                      <div className=''><Video className='size-6'/></div>
                        {selectedEvent.conferenceData.entryPoints.map((entry, index) => (
                          entry.uri && entry.entryPointType === 'video' && (
                            
                            <div key={index} className="mb-2">
                              <a 
                                href={entry.uri} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="flex text-sm items-center gap-3 bg-blue-600 hover:bg-blue-500 text-white rounded-md py-1 px-3 w-fit"
                              >
                                <span>Join with Google Meet</span>
                              </a>
                              <p className="text-sm text-gray-400 mt-1">
                                {entry.uri.replace('https://', '')}
                              </p>
                            </div>
                          )
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* Attendees */}
                  {selectedEvent.attendees && selectedEvent.attendees.length > 0 && (
                    <div className="mb-6 flex gap-2">
                        <div className='flex gap-2'><User className='size-5'/></div>

                     
                      <div className="text-sm text-gray-300">
                      <h4 className="text-base font-medium mb-2">{selectedEvent.attendees.length} guests</h4>
                        <p>{selectedEvent.attendees.filter(a => a.responseStatus === 'accepted').length} yes</p>
                        {selectedEvent.attendees.map((attendee, index) => (
                          <div key={index} className="flex items-center gap-2 mb-2 mt-2">
                            <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-white">
                              {attendee.displayName ? attendee.displayName.charAt(0).toUpperCase() : attendee.email.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="text-white">{attendee.displayName || attendee.email}</p>
                              {attendee.responseStatus === 'accepted' && (
                                <p className="text-xs text-gray-400">Organiser</p>
                              )}
                            </div>
                            {attendee.responseStatus === 'accepted' && (
                              <div className="ml-auto">
                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                  <circle cx="8" cy="8" r="8" fill="#34A853"/>
                                  <path d="M5 8L7 10L11 6" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* Notification */}
                  <div className="mb-6">
                    <div className="flex items-center gap-2 text-base">
                      <Bell className='size-5'/>
                      <p>30 minutes before</p>
                    </div>
                  </div>
                  
                  {/* Organizer */}
                  {selectedEvent.organizer && (
                    <div className="mb-6">
                      <div className="flex items-center gap-2 text-base">
                      <CalendarCheck className='size-5'/>
                        <p>{selectedEvent.organizer.displayName || selectedEvent.organizer.email}</p>
                      </div>
                    </div>
                  )}
                  <Separator orientation='horizontal' className='my-2 bg-neutral-800 h-[1px] '/>
                  {/* Going? Buttons */}
                  <div className="mt-0 flex gap-2">
                    <h4 className="text-base mb-3">Going?</h4>
                    <div className="flex gap-2">
                      <button 
                        className={`${
                          selectedEvent?.attendees?.some(a => 
                            (a.email === selectedEvent.organizer?.email || a.self) && 
                            a.responseStatus === 'accepted'
                          ) 
                            ? 'bg-[#1a73e8]' 
                            : 'bg-[#1a73e8] bg-opacity-80'
                        } text-white rounded-md text-sm py-1 px-3 hover:bg-[#1a73e8]`}
                        onClick={() => handleRsvpResponse('accepted')}
                      >
                        Yes
                      </button>
                      <button 
                        className={`${
                          selectedEvent?.attendees?.some(a => 
                            (a.email === selectedEvent.organizer?.email || a.self) && 
                            a.responseStatus === 'declined'
                          ) 
                            ? 'bg-gray-700' 
                            : 'bg-gray-800'
                        } text-white rounded-md text-sm py-1 px-3 hover:bg-gray-700`}
                        onClick={() => handleRsvpResponse('declined')}
                      >
                        No
                      </button>
                      <button 
                        className={`${
                          selectedEvent?.attendees?.some(a => 
                            (a.email === selectedEvent.organizer?.email || a.self) && 
                            a.responseStatus === 'tentative'
                          ) 
                            ? 'bg-gray-700' 
                            : 'bg-gray-800'
                        } text-white rounded-md text-sm py-1 px-3 hover:bg-gray-700`}
                        onClick={() => handleRsvpResponse('tentative')}
                      >
                        Maybe
                      </button>
                      {/* Only show edit button for local events */}
                      {(!selectedEvent?.source || selectedEvent.source !== 'google') && (
                        <button 
                          onClick={openEditModal}
                          className="bg-gray-800 text-white rounded-full p-2 hover:bg-gray-700 ml-auto"
                        >
                          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M10 5V10M10 10V15M10 10H15M10 10H5" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Google Auth Modal */}
      <Dialog open={isGoogleAuthModalOpen} onOpenChange={setIsGoogleAuthModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Connect Google Calendar</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="flex flex-col items-center gap-4">
              <CalendarIcon className="h-12 w-12 text-red-500" />
              <p className="text-center">
                Connect your Google Calendar to sync events between your Google account and this calendar.
              </p>
              {isGoogleConnected ? (
                <Button variant="destructive" onClick={handleGoogleDisconnect}>
                  Disconnect Google Calendar
                </Button>
              ) : (
                <Button onClick={handleGoogleAuth} className="flex items-center gap-2">
                  <LogIn className="h-4 w-4" />
                  Link Google Account
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}