import { createClient } from '@supabase/supabase-js'

// IMPORTANT: Replace these with your actual Supabase URL and ANON KEY from the project settings
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://sujkocffggwxozplwblk.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN1amtvY2ZmZ2d3eG96cGx3YmxrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ2NjM2NzQsImV4cCI6MjA5MDIzOTY3NH0.RXVjUQvYniWzZdROjIj_aTNOPFkXlAeGgZ4NZve3Zmg'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
